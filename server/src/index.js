require('dotenv').config();
const path = require('path');
const express = require('express');
const cors = require('cors');
require('express-async-errors');

const authRoutes = require('./routes/auth');
const dashboardRoutes = require('./routes/dashboard');
const classesRoutes = require('./routes/classes');
const performanceRoutes = require('./routes/performance');
const teacherRoutes = require('./routes/teacher');
const attendanceRoutes = require('./routes/attendance');
const notificationsRoutes = require('./routes/notifications');

const app = express();
app.use(cors());
app.use(express.json());

app.get('/api/health', (req, res) => res.json({ ok: true }));

app.use('/uploads', express.static(path.join(__dirname, '..', 'uploads')));

app.use('/api/auth', authRoutes);
app.use('/api/dashboard', dashboardRoutes);
app.use('/api/classes', classesRoutes);
app.use('/api/performance', performanceRoutes);
app.use('/api/teacher', teacherRoutes);
app.use('/api/attendance', attendanceRoutes);
app.use('/api/notifications', notificationsRoutes);

app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({ error: 'Internal server error' });
});

const port = process.env.PORT || 4000;
app.listen(port, () => {
  console.log(`Trackademic API listening on port ${port}`);
});
