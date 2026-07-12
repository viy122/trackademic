const express = require('express');
const pool = require('../db');
const { requireAuth, requireRole } = require('../middleware/auth');

const router = express.Router();
router.use(requireAuth, requireRole('student'));

async function isEnrolled(studentId, classId) {
  const [rows] = await pool.query(
    'SELECT id FROM enrollments WHERE student_id = ? AND class_id = ?',
    [studentId, classId]
  );
  return rows.length > 0;
}

async function getScheduleLines(classId) {
  const [rows] = await pool.query(
    'SELECT day_of_week, start_time, end_time FROM class_schedules WHERE class_id = ?',
    [classId]
  );
  return rows.map((r) => ({ day: r.day_of_week, start: r.start_time, end: r.end_time }));
}

function classDto(row) {
  return {
    id: row.id,
    classCode: row.class_code,
    courseName: row.course_name,
    sectionLabel: row.section_label,
    schoolYear: row.school_year,
    semester: row.semester,
    status: row.status,
    instructor: {
      firstName: row.instructor_first_name,
      lastName: row.instructor_last_name,
      avatarUrl: row.instructor_avatar_url,
    },
  };
}

const CLASS_SELECT = `
  SELECT c.*, i.first_name AS instructor_first_name, i.last_name AS instructor_last_name,
         i.avatar_url AS instructor_avatar_url
  FROM classes c
  JOIN instructors i ON i.id = c.instructor_id
`;

router.get('/', async (req, res) => {
  const { schoolYear, semester } = req.query;
  const params = [req.userId];
  let query = `
    ${CLASS_SELECT}
    JOIN enrollments e ON e.class_id = c.id
    WHERE e.student_id = ?
  `;
  if (schoolYear) {
    query += ' AND c.school_year = ?';
    params.push(schoolYear);
  }
  if (semester) {
    query += ' AND c.semester = ?';
    params.push(semester);
  }
  query += ' ORDER BY c.status ASC, c.course_name ASC';

  const [rows] = await pool.query(query, params);
  const classes = await Promise.all(
    rows.map(async (row) => ({
      ...classDto(row),
      schedule: await getScheduleLines(row.id),
    }))
  );
  res.json({ classes });
});

router.post('/join', async (req, res) => {
  const { classCode } = req.body || {};
  if (!classCode) {
    return res.status(400).json({ error: 'Class code is required' });
  }

  const [rows] = await pool.query('SELECT * FROM classes WHERE class_code = ?', [classCode.trim()]);
  const classRow = rows[0];
  if (!classRow) {
    return res.status(404).json({ error: 'No class found with that code' });
  }

  const alreadyEnrolled = await isEnrolled(req.userId, classRow.id);
  if (alreadyEnrolled) {
    return res.status(409).json({ error: 'You are already enrolled in this class' });
  }

  await pool.query('INSERT INTO enrollments (student_id, class_id) VALUES (?, ?)', [
    req.userId,
    classRow.id,
  ]);

  res.status(201).json({ classId: classRow.id });
});

router.get('/:id', async (req, res) => {
  const classId = Number(req.params.id);
  const enrolled = await isEnrolled(req.userId, classId);
  if (!enrolled) {
    return res.status(403).json({ error: 'You are not enrolled in this class' });
  }

  const [rows] = await pool.query(`${CLASS_SELECT} WHERE c.id = ?`, [classId]);
  const row = rows[0];
  if (!row) {
    return res.status(404).json({ error: 'Class not found' });
  }

  res.json({
    class: {
      ...classDto(row),
      schedule: await getScheduleLines(classId),
    },
  });
});

router.get('/:id/stream', async (req, res) => {
  const classId = Number(req.params.id);
  if (!(await isEnrolled(req.userId, classId))) {
    return res.status(403).json({ error: 'You are not enrolled in this class' });
  }

  const [rows] = await pool.query(
    'SELECT id, author_name, content, posted_at FROM stream_posts WHERE class_id = ? ORDER BY posted_at DESC',
    [classId]
  );
  res.json({
    posts: rows.map((r) => ({
      id: r.id,
      authorName: r.author_name,
      content: r.content,
      postedAt: r.posted_at,
    })),
  });
});

router.get('/:id/materials', async (req, res) => {
  const classId = Number(req.params.id);
  if (!(await isEnrolled(req.userId, classId))) {
    return res.status(403).json({ error: 'You are not enrolled in this class' });
  }

  const [rows] = await pool.query(
    'SELECT id, title, file_url, uploaded_at FROM materials WHERE class_id = ? ORDER BY uploaded_at DESC',
    [classId]
  );
  res.json({
    materials: rows.map((r) => ({
      id: r.id,
      title: r.title,
      fileUrl: r.file_url,
      uploadedAt: r.uploaded_at,
    })),
  });
});

router.get('/:id/classmates', async (req, res) => {
  const classId = Number(req.params.id);
  if (!(await isEnrolled(req.userId, classId))) {
    return res.status(403).json({ error: 'You are not enrolled in this class' });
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
    classmates: rows.map((r) => ({
      id: r.id,
      srCode: r.sr_code,
      firstName: r.first_name,
      lastName: r.last_name,
      avatarUrl: r.avatar_url,
      isYou: r.id === req.userId,
    })),
  });
});

router.get('/:id/attendance', async (req, res) => {
  const classId = Number(req.params.id);
  if (!(await isEnrolled(req.userId, classId))) {
    return res.status(403).json({ error: 'You are not enrolled in this class' });
  }

  const [rows] = await pool.query(
    `SELECT s.session_date, r.status
     FROM attendance_sessions s
     JOIN attendance_records r ON r.session_id = s.id
     WHERE s.class_id = ? AND r.student_id = ?
     ORDER BY s.session_date ASC`,
    [classId, req.userId]
  );
  res.json({
    attendance: rows.map((r) => ({ date: r.session_date, status: r.status })),
  });
});

module.exports = router;
