require('dotenv').config();
const fs = require('fs');
const path = require('path');
const mysql = require('mysql2/promise');
const bcrypt = require('bcryptjs');

const DB_NAME = process.env.DB_NAME || 'trackademic_app_ellao';

async function main() {
  const rootConn = await mysql.createConnection({
    host: process.env.DB_HOST || '127.0.0.1',
    port: Number(process.env.DB_PORT) || 3306,
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    multipleStatements: true,
  });

  await rootConn.query(`CREATE DATABASE IF NOT EXISTS \`${DB_NAME}\``);
  await rootConn.end();

  const conn = await mysql.createConnection({
    host: process.env.DB_HOST || '127.0.0.1',
    port: Number(process.env.DB_PORT) || 3306,
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: DB_NAME,
    multipleStatements: true,
  });

  console.log(`Recreating tables in "${DB_NAME}"...`);
  await conn.query(`
    SET FOREIGN_KEY_CHECKS = 0;
    DROP TABLE IF EXISTS notifications;
    DROP TABLE IF EXISTS grades;
    DROP TABLE IF EXISTS classwork;
    DROP TABLE IF EXISTS attendance_records;
    DROP TABLE IF EXISTS attendance_sessions;
    DROP TABLE IF EXISTS materials;
    DROP TABLE IF EXISTS stream_posts;
    DROP TABLE IF EXISTS announcements;
    DROP TABLE IF EXISTS enrollments;
    DROP TABLE IF EXISTS class_schedules;
    DROP TABLE IF EXISTS classes;
    DROP TABLE IF EXISTS instructors;
    DROP TABLE IF EXISTS students;
    SET FOREIGN_KEY_CHECKS = 1;
  `);
  const schema = fs.readFileSync(path.join(__dirname, 'schema.sql'), 'utf8');
  await conn.query(schema);

  console.log('Seeding demo student...');
  const passwordHash = await bcrypt.hash('password123', 10);
  const [studentResult] = await conn.query(
    `INSERT INTO students (sr_code, username, password_hash, first_name, last_name, avatar_url)
     VALUES (?, ?, ?, ?, ?, ?)`,
    ['21-0001', 'student1', passwordHash, 'Maria', 'Santos', null]
  );
  const studentId = studentResult.insertId;

  console.log('Seeding instructors...');
  const instructors = [
    ['Ramon', 'Cruz', 'prof.cruz'],
    ['Liza', 'Fernandez', 'prof.fernandez'],
    ['Pablo', 'Reyes', 'prof.reyes'],
  ];
  const instructorIds = [];
  for (const [firstName, lastName, username] of instructors) {
    const instructorHash = await bcrypt.hash('password123', 10);
    const [res] = await conn.query(
      `INSERT INTO instructors (username, password_hash, first_name, last_name, avatar_url) VALUES (?, ?, ?, ?, ?)`,
      [username, instructorHash, firstName, lastName, null]
    );
    instructorIds.push(res.insertId);
  }

  console.log('Seeding classes...');
  const classesData = [
    {
      classCode: 'wst9k2m',
      courseName: 'Web Systems and Technologies',
      sectionLabel: 'Web Systems and Technologies - BSIT BA-3102',
      instructorId: instructorIds[0],
      schoolYear: '2025-2026',
      semester: 'First Semester',
      status: 'active',
      schedule: [
        ['Thursday', '01:00 PM', '03:00 PM'],
        ['Friday', '01:00 PM', '04:00 PM'],
      ],
      enrolled: true,
    },
    {
      classCode: 'apd7x4n',
      courseName: 'Application Development',
      sectionLabel: 'Application Development - BSIT BA-3302',
      instructorId: instructorIds[1],
      schoolYear: '2025-2026',
      semester: 'First Semester',
      status: 'active',
      schedule: [
        ['Monday', '09:00 AM', '11:00 AM'],
        ['Wednesday', '09:00 AM', '12:00 PM'],
      ],
      enrolled: true,
    },
    {
      classCode: 'dbm3q8p',
      courseName: 'Database Management',
      sectionLabel: 'Database Management - BSIT BA-3102',
      instructorId: instructorIds[2],
      schoolYear: '2025-2026',
      semester: 'First Semester',
      status: 'archived',
      schedule: [['Tuesday', '10:00 AM', '01:00 PM']],
      enrolled: true,
    },
    {
      classCode: 'cap5r9t',
      courseName: 'Capstone Project 1',
      sectionLabel: 'Capstone Project 1 - BSIT BA-4101',
      instructorId: instructorIds[1],
      schoolYear: '2026-2027',
      semester: 'Second Semester',
      status: 'active',
      schedule: [['Friday', '08:00 AM', '11:00 AM']],
      enrolled: false, // left unjoined so the Join Class flow can be tested with this code
    },
  ];

  const classIds = {};
  for (const c of classesData) {
    const [res] = await conn.query(
      `INSERT INTO classes (class_code, course_name, section_label, instructor_id, school_year, semester, status)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [c.classCode, c.courseName, c.sectionLabel, c.instructorId, c.schoolYear, c.semester, c.status]
    );
    classIds[c.classCode] = res.insertId;

    for (const [day, start, end] of c.schedule) {
      await conn.query(
        `INSERT INTO class_schedules (class_id, day_of_week, start_time, end_time) VALUES (?, ?, ?, ?)`,
        [res.insertId, day, start, end]
      );
    }

    if (c.enrolled) {
      await conn.query(
        `INSERT INTO enrollments (student_id, class_id) VALUES (?, ?)`,
        [studentId, res.insertId]
      );
    }
  }

  console.log('Seeding announcements...');
  await conn.query(
    `INSERT INTO announcements (title, body, posted_at) VALUES ?`,
    [
      [
        [
          'Greetings: Welcome To Trackademic System',
          'Welcome back, future IT professionals! A new semester means a fresh start, new challenges, and new learnings. Check your classes and stay on top of your deadlines.',
          '2026-06-17 23:45:00',
        ],
        [
          'Reminder: Midterm Schedule Posted',
          'Midterm examination schedules have been posted under each class stream. Please review the dates and prepare accordingly.',
          '2026-06-25 09:00:00',
        ],
        [
          'System Maintenance Notice',
          'Trackademic will undergo scheduled maintenance this weekend. Some features may be temporarily unavailable.',
          '2026-07-01 18:30:00',
        ],
      ],
    ]
  );

  const wstId = classIds['wst9k2m'];
  const apdId = classIds['apd7x4n'];
  const dbmId = classIds['dbm3q8p'];

  console.log('Seeding stream posts...');
  await conn.query(
    `INSERT INTO stream_posts (class_id, author_name, content, posted_at) VALUES ?`,
    [
      [
        [wstId, 'Ramon Cruz', 'Good day, class! Our activity on HTML forms is now posted under Learning Materials.', '2026-06-20 10:15:00'],
        [wstId, 'Ramon Cruz', 'Reminder: Bootstrap activity is due this Friday before class.', '2026-06-27 08:00:00'],
        [apdId, 'Liza Fernandez', 'Please bring your laptops fully charged for tomorrow’s lab exercise.', '2026-06-22 14:00:00'],
      ],
    ]
  );

  console.log('Seeding materials...');
  await conn.query(
    `INSERT INTO materials (class_id, title, file_url, uploaded_at) VALUES ?`,
    [
      [
        [wstId, 'HTML Basics Lecture Notes', 'https://example.com/materials/html-basics.pdf', '2026-06-18 09:00:00'],
        [wstId, 'CSS Flexbox Guide', 'https://example.com/materials/css-flexbox.pdf', '2026-06-21 09:00:00'],
        [wstId, 'Bootstrap Cheat Sheet', 'https://example.com/materials/bootstrap-cheatsheet.pdf', '2026-06-26 09:00:00'],
        [apdId, 'Intro to React Native Slides', 'https://example.com/materials/react-native-intro.pdf', '2026-06-19 09:00:00'],
      ],
    ]
  );

  console.log('Seeding classmates (extra students enrolled in the same classes)...');
  const classmateNames = [
    ['Josh', 'Villanueva'],
    ['Anna', 'Dizon'],
    ['Carlo', 'Mendoza'],
    ['Bea', 'Aquino'],
  ];
  const classmateIds = [];
  for (const [firstName, lastName] of classmateNames) {
    const username = `${firstName}.${lastName}`.toLowerCase();
    const hash = await bcrypt.hash('password123', 10);
    const [res] = await conn.query(
      `INSERT INTO students (sr_code, username, password_hash, first_name, last_name, avatar_url) VALUES (?, ?, ?, ?, ?, ?)`,
      [`21-0${100 + classmateIds.length}`, username, hash, firstName, lastName, null]
    );
    classmateIds.push(res.insertId);
  }
  for (const cmId of classmateIds) {
    await conn.query(`INSERT INTO enrollments (student_id, class_id) VALUES (?, ?)`, [cmId, wstId]);
  }
  for (const cmId of classmateIds.slice(0, 2)) {
    await conn.query(`INSERT INTO enrollments (student_id, class_id) VALUES (?, ?)`, [cmId, apdId]);
  }

  console.log('Seeding attendance...');
  const attendanceDates = ['2026-06-18', '2026-06-19', '2026-06-25', '2026-06-26', '2026-07-02', '2026-07-03'];
  const statuses = ['present', 'present', 'present', 'late', 'present', 'absent'];
  for (let i = 0; i < attendanceDates.length; i++) {
    const [sessionRes] = await conn.query(
      `INSERT INTO attendance_sessions (class_id, session_date) VALUES (?, ?)`,
      [wstId, attendanceDates[i]]
    );
    await conn.query(
      `INSERT INTO attendance_records (session_id, student_id, status) VALUES (?, ?, ?)`,
      [sessionRes.insertId, studentId, statuses[i]]
    );
    for (const cmId of classmateIds) {
      await conn.query(
        `INSERT INTO attendance_records (session_id, student_id, status) VALUES (?, ?, ?)`,
        [sessionRes.insertId, cmId, 'present']
      );
    }
  }

  console.log('Seeding classwork and grades...');
  const classworkData = [
    [wstId, 'HTML Activity 1', 'Activity', 20, 18],
    [wstId, 'HTML Activity 2 & 3', 'Activity', 30, 27],
    [wstId, 'HTML & CSS Quiz 1', 'Quiz', 20, 16],
    [wstId, 'CSS Activity', 'Activity', 20, 19],
    [wstId, 'Bootstrap Activity', 'Activity', 25, null],
    [wstId, 'Midterm Examination', 'Exam', 50, 44],
    [apdId, 'React Native Setup Activity', 'Activity', 20, 20],
    [apdId, 'Navigation Lab Exercise', 'Activity', 30, 25],
    [dbmId, 'ERD Design Activity', 'Activity', 25, 23],
  ];
  for (const [classId, title, type, maxScore, score] of classworkData) {
    const [cwRes] = await conn.query(
      `INSERT INTO classwork (class_id, title, type, max_score) VALUES (?, ?, ?, ?)`,
      [classId, title, type, maxScore]
    );
    await conn.query(
      `INSERT INTO grades (classwork_id, student_id, score) VALUES (?, ?, ?)`,
      [cwRes.insertId, studentId, score]
    );
  }

  console.log('Seeding notifications...');
  await conn.query(
    `INSERT INTO notifications (student_id, type, title, body, class_id, created_at, read_at) VALUES ?`,
    [
      [
        [studentId, 'material', 'New learning material', 'Bootstrap Cheat Sheet was uploaded in Web Systems and Technologies.', wstId, '2026-06-26 09:05:00', null],
        [studentId, 'stream', 'New post in Web Systems and Technologies', 'Reminder: Bootstrap activity is due this Friday before class.', wstId, '2026-06-27 08:01:00', null],
        [studentId, 'grade', 'Grade posted', 'Your score for Midterm Examination is now available.', wstId, '2026-07-01 15:00:00', null],
      ],
    ]
  );

  await conn.end();

  console.log('\nSeed complete.');
  console.log('Student demo login -> username: student1  password: password123');
  console.log('Teacher demo logins -> prof.cruz / prof.fernandez / prof.reyes  password: password123');
  console.log(`Unjoined class code for testing "Join Class": ${classesData.find((c) => !c.enrolled).classCode}`);
}

main().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
