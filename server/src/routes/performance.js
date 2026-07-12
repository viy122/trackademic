const express = require('express');
const pool = require('../db');
const { requireAuth, requireRole } = require('../middleware/auth');

const router = express.Router();

router.get('/', requireAuth, requireRole('student'), async (req, res) => {
  const { schoolYear, semester, classId } = req.query;

  const params = [req.userId];
  let query = `
    SELECT c.id AS class_id, c.class_code, c.course_name, c.school_year, c.semester,
           cw.id AS classwork_id, cw.title, cw.type, cw.max_score, g.score
    FROM grades g
    JOIN classwork cw ON cw.id = g.classwork_id
    JOIN classes c ON c.id = cw.class_id
    JOIN enrollments e ON e.class_id = c.id AND e.student_id = g.student_id
    WHERE g.student_id = ?
  `;
  if (schoolYear) {
    query += ' AND c.school_year = ?';
    params.push(schoolYear);
  }
  if (semester) {
    query += ' AND c.semester = ?';
    params.push(semester);
  }
  if (classId) {
    query += ' AND c.id = ?';
    params.push(Number(classId));
  }
  query += ' ORDER BY c.course_name ASC, cw.id ASC';

  const [rows] = await pool.query(query, params);

  res.json({
    records: rows.map((r) => ({
      classId: r.class_id,
      classCode: r.class_code,
      courseName: r.course_name,
      schoolYear: r.school_year,
      semester: r.semester,
      classworkTitle: r.title,
      type: r.type,
      score: r.score,
      maxScore: r.max_score,
    })),
  });
});

module.exports = router;
