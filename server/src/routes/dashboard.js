const express = require('express');
const pool = require('../db');
const { requireAuth, requireRole } = require('../middleware/auth');

const router = express.Router();

router.get('/', requireAuth, requireRole('student'), async (req, res) => {
  const [studentRows] = await pool.query('SELECT * FROM students WHERE id = ?', [req.userId]);
  const student = studentRows[0];
  if (!student) {
    return res.status(404).json({ error: 'Student not found' });
  }

  const [announcementRows] = await pool.query(
    'SELECT id, title, body, posted_at FROM announcements ORDER BY posted_at DESC'
  );

  res.json({
    student: {
      id: student.id,
      srCode: student.sr_code,
      firstName: student.first_name,
      lastName: student.last_name,
      avatarUrl: student.avatar_url,
    },
    announcements: announcementRows.map((a) => ({
      id: a.id,
      title: a.title,
      body: a.body,
      postedAt: a.posted_at,
    })),
  });
});

module.exports = router;
