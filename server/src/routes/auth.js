const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const pool = require('../db');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();

function toStudentDto(row) {
  return {
    id: row.id,
    srCode: row.sr_code,
    username: row.username,
    firstName: row.first_name,
    lastName: row.last_name,
    avatarUrl: row.avatar_url,
  };
}

function toTeacherDto(row) {
  return {
    id: row.id,
    username: row.username,
    firstName: row.first_name,
    lastName: row.last_name,
    avatarUrl: row.avatar_url,
  };
}

function signToken(userId, role) {
  return jwt.sign({ userId, role }, process.env.JWT_SECRET, { expiresIn: '7d' });
}

router.post('/login', async (req, res) => {
  const { username, password } = req.body || {};
  if (!username || !password) {
    return res.status(400).json({ error: 'Username and password are required' });
  }

  const [studentRows] = await pool.query('SELECT * FROM students WHERE username = ?', [username]);
  if (studentRows[0]) {
    const student = studentRows[0];
    const valid = await bcrypt.compare(password, student.password_hash);
    if (!valid) {
      return res.status(401).json({ error: 'Invalid username or password' });
    }
    return res.json({
      token: signToken(student.id, 'student'),
      role: 'student',
      user: toStudentDto(student),
    });
  }

  const [teacherRows] = await pool.query(
    'SELECT * FROM instructors WHERE username = ?',
    [username]
  );
  const teacher = teacherRows[0];
  if (!teacher || !teacher.password_hash) {
    return res.status(401).json({ error: 'Invalid username or password' });
  }
  const valid = await bcrypt.compare(password, teacher.password_hash);
  if (!valid) {
    return res.status(401).json({ error: 'Invalid username or password' });
  }
  res.json({
    token: signToken(teacher.id, 'teacher'),
    role: 'teacher',
    user: toTeacherDto(teacher),
  });
});

router.get('/me', requireAuth, async (req, res) => {
  if (req.role === 'teacher') {
    const [rows] = await pool.query('SELECT * FROM instructors WHERE id = ?', [req.userId]);
    if (!rows[0]) {
      return res.status(404).json({ error: 'Account not found' });
    }
    return res.json({ role: 'teacher', user: toTeacherDto(rows[0]) });
  }

  const [rows] = await pool.query('SELECT * FROM students WHERE id = ?', [req.userId]);
  if (!rows[0]) {
    return res.status(404).json({ error: 'Account not found' });
  }
  res.json({ role: 'student', user: toStudentDto(rows[0]) });
});

module.exports = router;
