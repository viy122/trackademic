const pool = require('../db');

// Inserts one notification row per enrolled student of the class.
async function notifyClass(classId, type, title, body, excludeStudentIds = []) {
  const [students] = await pool.query(
    'SELECT student_id FROM enrollments WHERE class_id = ?',
    [classId]
  );
  const targets = students
    .map((s) => s.student_id)
    .filter((id) => !excludeStudentIds.includes(id));
  if (targets.length === 0) return;

  await pool.query(
    'INSERT INTO notifications (student_id, type, title, body, class_id) VALUES ?',
    [targets.map((studentId) => [studentId, type, title, body, classId])]
  );
}

async function notifyStudent(studentId, classId, type, title, body) {
  await pool.query(
    'INSERT INTO notifications (student_id, type, title, body, class_id) VALUES (?, ?, ?, ?, ?)',
    [studentId, type, title, body, classId]
  );
}

module.exports = { notifyClass, notifyStudent };
