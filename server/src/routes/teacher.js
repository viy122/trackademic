const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
const express = require('express');
const multer = require('multer');
const pool = require('../db');
const { requireAuth, requireRole } = require('../middleware/auth');
const { notifyClass, notifyStudent } = require('../lib/notify');

const router = express.Router();
router.use(requireAuth, requireRole('teacher'));

const UPLOADS_DIR = path.join(__dirname, '..', '..', 'uploads');
fs.mkdirSync(UPLOADS_DIR, { recursive: true });

const upload = multer({
  storage: multer.diskStorage({
    destination: UPLOADS_DIR,
    filename: (req, file, cb) => {
      const safeName = file.originalname.replace(/[^a-zA-Z0-9._-]/g, '_');
      cb(null, `${Date.now()}-${crypto.randomBytes(4).toString('hex')}-${safeName}`);
    },
  }),
  limits: { fileSize: 25 * 1024 * 1024 },
});

const QR_TOKEN_TTL_MS = 5 * 60 * 1000;

async function getOwnedClass(teacherId, classId) {
  const [rows] = await pool.query(
    'SELECT * FROM classes WHERE id = ? AND instructor_id = ?',
    [classId, teacherId]
  );
  return rows[0] ?? null;
}

async function getTeacherName(teacherId) {
  const [rows] = await pool.query(
    'SELECT first_name, last_name FROM instructors WHERE id = ?',
    [teacherId]
  );
  return rows[0] ? `${rows[0].first_name} ${rows[0].last_name}` : 'Instructor';
}

async function generateUniqueClassCode() {
  for (let attempt = 0; attempt < 10; attempt++) {
    const code = crypto.randomBytes(8).toString('base64url').toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 7);
    if (code.length < 7) continue;
    const [rows] = await pool.query('SELECT id FROM classes WHERE class_code = ?', [code]);
    if (rows.length === 0) return code;
  }
  throw new Error('Could not generate a unique class code');
}

function newQrToken() {
  return crypto.randomBytes(24).toString('base64url');
}

// Short human-typable fallback code derived from the token (students without a camera).
function manualCode(token) {
  return token.slice(0, 6).toUpperCase();
}

function sessionDto(row) {
  return {
    id: row.id,
    date: row.session_date,
    isOpen: !!row.is_open,
    qrToken: row.is_open ? row.qr_token : null,
    manualCode: row.is_open && row.qr_token ? manualCode(row.qr_token) : null,
    tokenExpiresAt: row.is_open ? row.token_expires_at : null,
  };
}

// --- Classes ---

router.get('/classes', async (req, res) => {
  const [rows] = await pool.query(
    `SELECT c.*, COUNT(e.id) AS student_count
     FROM classes c
     LEFT JOIN enrollments e ON e.class_id = c.id
     WHERE c.instructor_id = ?
     GROUP BY c.id
     ORDER BY c.status ASC, c.course_name ASC`,
    [req.userId]
  );

  const classes = await Promise.all(
    rows.map(async (row) => {
      const [schedule] = await pool.query(
        'SELECT day_of_week, start_time, end_time FROM class_schedules WHERE class_id = ?',
        [row.id]
      );
      return {
        id: row.id,
        classCode: row.class_code,
        courseName: row.course_name,
        sectionLabel: row.section_label,
        schoolYear: row.school_year,
        semester: row.semester,
        status: row.status,
        studentCount: row.student_count,
        schedule: schedule.map((s) => ({ day: s.day_of_week, start: s.start_time, end: s.end_time })),
      };
    })
  );
  res.json({ classes });
});

router.post('/classes', async (req, res) => {
  const { courseName, sectionLabel, schoolYear, semester, schedule } = req.body || {};
  if (!courseName || !sectionLabel || !schoolYear || !semester) {
    return res.status(400).json({ error: 'Course name, section, school year, and semester are required' });
  }

  // Created without a join code — the teacher generates it explicitly afterwards.
  const [result] = await pool.query(
    `INSERT INTO classes (class_code, course_name, section_label, instructor_id, school_year, semester, status)
     VALUES (NULL, ?, ?, ?, ?, ?, 'active')`,
    [courseName.trim(), sectionLabel.trim(), req.userId, schoolYear.trim(), semester.trim()]
  );

  if (Array.isArray(schedule)) {
    for (const line of schedule) {
      if (line?.day && line?.start && line?.end) {
        await pool.query(
          'INSERT INTO class_schedules (class_id, day_of_week, start_time, end_time) VALUES (?, ?, ?, ?)',
          [result.insertId, line.day, line.start, line.end]
        );
      }
    }
  }

  res.status(201).json({ classId: result.insertId });
});

router.post('/classes/:id/generate-code', async (req, res) => {
  const classId = Number(req.params.id);
  const classRow = await getOwnedClass(req.userId, classId);
  if (!classRow) {
    return res.status(403).json({ error: 'You do not own this class' });
  }
  if (classRow.class_code) {
    return res.json({ classCode: classRow.class_code, alreadyGenerated: true });
  }

  const classCode = await generateUniqueClassCode();
  await pool.query('UPDATE classes SET class_code = ? WHERE id = ?', [classCode, classId]);
  res.status(201).json({ classCode, alreadyGenerated: false });
});

// --- Stream ---

router.post('/classes/:id/stream', async (req, res) => {
  const classId = Number(req.params.id);
  const classRow = await getOwnedClass(req.userId, classId);
  if (!classRow) {
    return res.status(403).json({ error: 'You do not own this class' });
  }

  const { content } = req.body || {};
  if (!content?.trim()) {
    return res.status(400).json({ error: 'Post content is required' });
  }

  const authorName = await getTeacherName(req.userId);
  const [result] = await pool.query(
    'INSERT INTO stream_posts (class_id, author_name, content) VALUES (?, ?, ?)',
    [classId, authorName, content.trim()]
  );

  await notifyClass(
    classId,
    'stream',
    `New post in ${classRow.course_name}`,
    content.trim().slice(0, 200)
  );

  res.status(201).json({ postId: result.insertId });
});

// --- Materials (file upload) ---

router.post('/classes/:id/materials', upload.single('file'), async (req, res) => {
  const classId = Number(req.params.id);
  const classRow = await getOwnedClass(req.userId, classId);
  if (!classRow) {
    if (req.file) fs.unlink(req.file.path, () => {});
    return res.status(403).json({ error: 'You do not own this class' });
  }

  if (!req.file) {
    return res.status(400).json({ error: 'A file is required' });
  }

  const title = (req.body?.title || req.file.originalname).trim();
  const fileUrl = `/uploads/${req.file.filename}`;

  const [result] = await pool.query(
    'INSERT INTO materials (class_id, title, file_url) VALUES (?, ?, ?)',
    [classId, title, fileUrl]
  );

  await notifyClass(
    classId,
    'material',
    'New learning material',
    `${title} was uploaded in ${classRow.course_name}.`
  );

  res.status(201).json({ materialId: result.insertId, fileUrl });
});

router.get('/classes/:id/materials', async (req, res) => {
  const classId = Number(req.params.id);
  if (!(await getOwnedClass(req.userId, classId))) {
    return res.status(403).json({ error: 'You do not own this class' });
  }
  const [rows] = await pool.query(
    'SELECT id, title, file_url, uploaded_at FROM materials WHERE class_id = ? ORDER BY uploaded_at DESC',
    [classId]
  );
  res.json({
    materials: rows.map((r) => ({ id: r.id, title: r.title, fileUrl: r.file_url, uploadedAt: r.uploaded_at })),
  });
});

router.get('/classes/:id/stream', async (req, res) => {
  const classId = Number(req.params.id);
  if (!(await getOwnedClass(req.userId, classId))) {
    return res.status(403).json({ error: 'You do not own this class' });
  }
  const [rows] = await pool.query(
    'SELECT id, author_name, content, posted_at FROM stream_posts WHERE class_id = ? ORDER BY posted_at DESC',
    [classId]
  );
  res.json({
    posts: rows.map((r) => ({ id: r.id, authorName: r.author_name, content: r.content, postedAt: r.posted_at })),
  });
});

// --- Roster ---

router.get('/classes/:id/students', async (req, res) => {
  const classId = Number(req.params.id);
  if (!(await getOwnedClass(req.userId, classId))) {
    return res.status(403).json({ error: 'You do not own this class' });
  }
  const [rows] = await pool.query(
    `SELECT s.id, s.sr_code, s.first_name, s.last_name, s.avatar_url
     FROM students s
     JOIN enrollments e ON e.student_id = s.id
     WHERE e.class_id = ?
     ORDER BY s.last_name ASC`,
    [classId]
  );
  res.json({
    students: rows.map((r) => ({
      id: r.id,
      srCode: r.sr_code,
      firstName: r.first_name,
      lastName: r.last_name,
      avatarUrl: r.avatar_url,
    })),
  });
});

// --- Attendance ---

router.post('/classes/:id/attendance/start', async (req, res) => {
  const classId = Number(req.params.id);
  if (!(await getOwnedClass(req.userId, classId))) {
    return res.status(403).json({ error: 'You do not own this class' });
  }

  const token = newQrToken();
  const expiresAt = new Date(Date.now() + QR_TOKEN_TTL_MS);
  const [result] = await pool.query(
    `INSERT INTO attendance_sessions (class_id, session_date, qr_token, token_expires_at, is_open)
     VALUES (?, CURDATE(), ?, ?, 1)`,
    [classId, token, expiresAt]
  );

  res.status(201).json({
    sessionId: result.insertId,
    qrToken: token,
    manualCode: manualCode(token),
    tokenExpiresAt: expiresAt.toISOString(),
  });
});

async function getOwnedSession(teacherId, sessionId) {
  const [rows] = await pool.query(
    `SELECT s.*, c.instructor_id, c.course_name
     FROM attendance_sessions s
     JOIN classes c ON c.id = s.class_id
     WHERE s.id = ?`,
    [sessionId]
  );
  const session = rows[0];
  if (!session || session.instructor_id !== teacherId) return null;
  return session;
}

router.post('/attendance/:sessionId/refresh', async (req, res) => {
  const session = await getOwnedSession(req.userId, Number(req.params.sessionId));
  if (!session) return res.status(403).json({ error: 'Session not found' });
  if (!session.is_open) return res.status(409).json({ error: 'Session is closed' });

  const token = newQrToken();
  const expiresAt = new Date(Date.now() + QR_TOKEN_TTL_MS);
  await pool.query(
    'UPDATE attendance_sessions SET qr_token = ?, token_expires_at = ? WHERE id = ?',
    [token, expiresAt, session.id]
  );
  res.json({ qrToken: token, manualCode: manualCode(token), tokenExpiresAt: expiresAt.toISOString() });
});

router.post('/attendance/:sessionId/close', async (req, res) => {
  const session = await getOwnedSession(req.userId, Number(req.params.sessionId));
  if (!session) return res.status(403).json({ error: 'Session not found' });

  await pool.query(
    'UPDATE attendance_sessions SET is_open = 0, qr_token = NULL, token_expires_at = NULL WHERE id = ?',
    [session.id]
  );

  // Everyone enrolled who didn't check in gets marked absent.
  await pool.query(
    `INSERT INTO attendance_records (session_id, student_id, status)
     SELECT ?, e.student_id, 'absent'
     FROM enrollments e
     WHERE e.class_id = ?
       AND e.student_id NOT IN (SELECT student_id FROM attendance_records WHERE session_id = ?)`,
    [session.id, session.class_id, session.id]
  );

  res.json({ ok: true });
});

router.get('/attendance/:sessionId', async (req, res) => {
  const session = await getOwnedSession(req.userId, Number(req.params.sessionId));
  if (!session) return res.status(403).json({ error: 'Session not found' });

  const [rows] = await pool.query(
    `SELECT s.id, s.sr_code, s.first_name, s.last_name, r.status
     FROM enrollments e
     JOIN students s ON s.id = e.student_id
     LEFT JOIN attendance_records r ON r.session_id = ? AND r.student_id = s.id
     WHERE e.class_id = ?
     ORDER BY s.last_name ASC`,
    [session.id, session.class_id]
  );

  res.json({
    session: sessionDto(session),
    students: rows.map((r) => ({
      id: r.id,
      srCode: r.sr_code,
      firstName: r.first_name,
      lastName: r.last_name,
      status: r.status ?? null,
    })),
  });
});

router.patch('/attendance/:sessionId/records/:studentId', async (req, res) => {
  const session = await getOwnedSession(req.userId, Number(req.params.sessionId));
  if (!session) return res.status(403).json({ error: 'Session not found' });

  const { status } = req.body || {};
  if (!['present', 'late', 'absent', 'excused'].includes(status)) {
    return res.status(400).json({ error: 'Status must be present, late, absent, or excused' });
  }

  const studentId = Number(req.params.studentId);
  const [enrolled] = await pool.query(
    'SELECT id FROM enrollments WHERE class_id = ? AND student_id = ?',
    [session.class_id, studentId]
  );
  if (enrolled.length === 0) {
    return res.status(404).json({ error: 'Student is not enrolled in this class' });
  }

  const [existing] = await pool.query(
    'SELECT id FROM attendance_records WHERE session_id = ? AND student_id = ?',
    [session.id, studentId]
  );
  if (existing.length > 0) {
    await pool.query('UPDATE attendance_records SET status = ? WHERE id = ?', [status, existing[0].id]);
  } else {
    await pool.query(
      'INSERT INTO attendance_records (session_id, student_id, status) VALUES (?, ?, ?)',
      [session.id, studentId, status]
    );
  }

  res.json({ ok: true });
});

router.get('/classes/:id/attendance', async (req, res) => {
  const classId = Number(req.params.id);
  if (!(await getOwnedClass(req.userId, classId))) {
    return res.status(403).json({ error: 'You do not own this class' });
  }

  const [sessions] = await pool.query(
    'SELECT * FROM attendance_sessions WHERE class_id = ? ORDER BY session_date DESC, id DESC',
    [classId]
  );
  const [records] = await pool.query(
    `SELECT r.session_id, r.status, s.id AS student_id, s.first_name, s.last_name
     FROM attendance_records r
     JOIN students s ON s.id = r.student_id
     WHERE r.session_id IN (SELECT id FROM attendance_sessions WHERE class_id = ?)`,
    [classId]
  );

  res.json({
    sessions: sessions.map((row) => ({
      ...sessionDto(row),
      records: records
        .filter((r) => r.session_id === row.id)
        .map((r) => ({
          studentId: r.student_id,
          firstName: r.first_name,
          lastName: r.last_name,
          status: r.status,
        })),
    })),
  });
});

// --- Classwork & grades ---

router.get('/classes/:id/classwork', async (req, res) => {
  const classId = Number(req.params.id);
  if (!(await getOwnedClass(req.userId, classId))) {
    return res.status(403).json({ error: 'You do not own this class' });
  }
  const [rows] = await pool.query(
    'SELECT id, title, type, max_score FROM classwork WHERE class_id = ? ORDER BY id ASC',
    [classId]
  );
  res.json({
    classwork: rows.map((r) => ({ id: r.id, title: r.title, type: r.type, maxScore: r.max_score })),
  });
});

router.post('/classes/:id/classwork', async (req, res) => {
  const classId = Number(req.params.id);
  if (!(await getOwnedClass(req.userId, classId))) {
    return res.status(403).json({ error: 'You do not own this class' });
  }

  const { title, type, maxScore } = req.body || {};
  if (!title?.trim() || !type?.trim() || !Number.isFinite(Number(maxScore)) || Number(maxScore) <= 0) {
    return res.status(400).json({ error: 'Title, type, and a positive max score are required' });
  }

  const [result] = await pool.query(
    'INSERT INTO classwork (class_id, title, type, max_score) VALUES (?, ?, ?, ?)',
    [classId, title.trim(), type.trim(), Number(maxScore)]
  );
  res.status(201).json({ classworkId: result.insertId });
});

async function getOwnedClasswork(teacherId, classworkId) {
  const [rows] = await pool.query(
    `SELECT cw.*, c.instructor_id, c.course_name, c.id AS class_id
     FROM classwork cw
     JOIN classes c ON c.id = cw.class_id
     WHERE cw.id = ?`,
    [classworkId]
  );
  const cw = rows[0];
  if (!cw || cw.instructor_id !== teacherId) return null;
  return cw;
}

router.get('/classwork/:id/grades', async (req, res) => {
  const cw = await getOwnedClasswork(req.userId, Number(req.params.id));
  if (!cw) return res.status(403).json({ error: 'Classwork not found' });

  const [rows] = await pool.query(
    `SELECT s.id, s.sr_code, s.first_name, s.last_name, g.score
     FROM enrollments e
     JOIN students s ON s.id = e.student_id
     LEFT JOIN grades g ON g.classwork_id = ? AND g.student_id = s.id
     WHERE e.class_id = ?
     ORDER BY s.last_name ASC`,
    [cw.id, cw.class_id]
  );

  res.json({
    classwork: { id: cw.id, title: cw.title, type: cw.type, maxScore: cw.max_score },
    grades: rows.map((r) => ({
      studentId: r.id,
      srCode: r.sr_code,
      firstName: r.first_name,
      lastName: r.last_name,
      score: r.score,
    })),
  });
});

router.put('/classwork/:id/grades', async (req, res) => {
  const cw = await getOwnedClasswork(req.userId, Number(req.params.id));
  if (!cw) return res.status(403).json({ error: 'Classwork not found' });

  const { grades } = req.body || {};
  if (!Array.isArray(grades)) {
    return res.status(400).json({ error: 'grades must be an array of { studentId, score }' });
  }

  const newlyGraded = [];
  for (const entry of grades) {
    const studentId = Number(entry?.studentId);
    const score = entry?.score === null || entry?.score === '' ? null : Number(entry?.score);
    if (!Number.isFinite(studentId)) continue;
    if (score !== null && (!Number.isFinite(score) || score < 0 || score > cw.max_score)) {
      return res.status(400).json({ error: `Score for student ${studentId} must be between 0 and ${cw.max_score}` });
    }

    const [result] = await pool.query(
      `INSERT INTO grades (classwork_id, student_id, score) VALUES (?, ?, ?)
       ON DUPLICATE KEY UPDATE score = VALUES(score)`,
      [cw.id, studentId, score]
    );
    // affectedRows: 1 = inserted, 2 = value changed, 0 = unchanged
    if (score !== null && result.affectedRows > 0) {
      newlyGraded.push(studentId);
    }
  }

  for (const studentId of newlyGraded) {
    await notifyStudent(
      studentId,
      cw.class_id,
      'grade',
      'Grade posted',
      `Your score for ${cw.title} is now available.`
    );
  }

  res.json({ ok: true });
});

module.exports = router;
