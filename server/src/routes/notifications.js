const express = require('express');
const pool = require('../db');
const { requireAuth, requireRole } = require('../middleware/auth');

const router = express.Router();
router.use(requireAuth, requireRole('student'));

router.get('/', async (req, res) => {
  const [rows] = await pool.query(
    `SELECT n.id, n.type, n.title, n.body, n.class_id, n.created_at, n.read_at, c.course_name
     FROM notifications n
     LEFT JOIN classes c ON c.id = n.class_id
     WHERE n.student_id = ?
     ORDER BY n.created_at DESC
     LIMIT 100`,
    [req.userId]
  );

  const unreadCount = rows.filter((r) => !r.read_at).length;

  res.json({
    unreadCount,
    notifications: rows.map((r) => ({
      id: r.id,
      type: r.type,
      title: r.title,
      body: r.body,
      classId: r.class_id,
      courseName: r.course_name,
      createdAt: r.created_at,
      isRead: !!r.read_at,
    })),
  });
});

router.post('/read', async (req, res) => {
  await pool.query(
    'UPDATE notifications SET read_at = NOW() WHERE student_id = ? AND read_at IS NULL',
    [req.userId]
  );
  res.json({ ok: true });
});

module.exports = router;
