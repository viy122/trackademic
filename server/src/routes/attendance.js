const express = require('express');
const pool = require('../db');
const { requireAuth, requireRole } = require('../middleware/auth');

const router = express.Router();
router.use(requireAuth, requireRole('student'));

// Accepts either the full QR token or the short 6-char manual code shown under the QR.
router.post('/checkin', async (req, res) => {
  const { token } = req.body || {};
  if (!token?.trim()) {
    return res.status(400).json({ error: 'Attendance code is required' });
  }
  const input = token.trim();

  let sessions;
  if (input.length <= 8) {
    // Manual code: first 6 chars of the token, case-insensitive.
    [sessions] = await pool.query(
      `SELECT s.*, c.course_name FROM attendance_sessions s
       JOIN classes c ON c.id = s.class_id
       WHERE s.is_open = 1 AND s.qr_token IS NOT NULL AND UPPER(LEFT(s.qr_token, 6)) = UPPER(?)`,
      [input.slice(0, 6)]
    );
  } else {
    [sessions] = await pool.query(
      `SELECT s.*, c.course_name FROM attendance_sessions s
       JOIN classes c ON c.id = s.class_id
       WHERE s.qr_token = ?`,
      [input]
    );
  }

  const session = sessions[0];
  if (!session || !session.is_open) {
    return res.status(404).json({ error: 'Invalid or closed attendance session. Ask your instructor for a fresh QR code.' });
  }
  if (session.token_expires_at && new Date(session.token_expires_at) < new Date()) {
    return res.status(410).json({ error: 'This QR code has expired. Ask your instructor to refresh it.' });
  }

  const [enrolled] = await pool.query(
    'SELECT id FROM enrollments WHERE class_id = ? AND student_id = ?',
    [session.class_id, req.userId]
  );
  if (enrolled.length === 0) {
    return res.status(403).json({ error: 'You are not enrolled in this class.' });
  }

  const [existing] = await pool.query(
    'SELECT id, status FROM attendance_records WHERE session_id = ? AND student_id = ?',
    [session.id, req.userId]
  );
  if (existing.length > 0) {
    return res.status(409).json({ error: 'You are already checked in for this session.' });
  }

  await pool.query(
    "INSERT INTO attendance_records (session_id, student_id, status) VALUES (?, ?, 'present')",
    [session.id, req.userId]
  );

  res.status(201).json({
    ok: true,
    courseName: session.course_name,
    date: session.session_date,
    status: 'present',
  });
});

module.exports = router;
