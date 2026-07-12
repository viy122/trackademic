export type Role = 'student' | 'teacher';

export type Student = {
  id: number;
  srCode: string;
  username?: string;
  firstName: string;
  lastName: string;
  avatarUrl: string | null;
};

export type User = {
  id: number;
  srCode?: string;
  username?: string;
  firstName: string;
  lastName: string;
  avatarUrl: string | null;
};

export type AppNotification = {
  id: number;
  type: 'material' | 'stream' | 'grade' | 'attendance';
  title: string;
  body: string | null;
  classId: number | null;
  courseName: string | null;
  createdAt: string;
  isRead: boolean;
};

export type TeacherClass = {
  id: number;
  /** null until the teacher generates it */
  classCode: string | null;
  courseName: string;
  sectionLabel: string;
  schoolYear: string;
  semester: string;
  status: 'active' | 'archived';
  studentCount: number;
  schedule: ScheduleLine[];
};

export type RosterStudent = {
  id: number;
  srCode: string;
  firstName: string;
  lastName: string;
  avatarUrl?: string | null;
  status?: 'present' | 'late' | 'absent' | 'excused' | null;
  score?: number | null;
};

export type Classwork = {
  id: number;
  title: string;
  type: string;
  maxScore: number;
};

export type TeacherAttendanceSession = {
  id: number;
  date: string;
  isOpen: boolean;
  qrToken: string | null;
  manualCode: string | null;
  tokenExpiresAt: string | null;
  records?: { studentId: number; firstName: string; lastName: string; status: string }[];
};

export type Announcement = {
  id: number;
  title: string;
  body: string;
  postedAt: string;
};

export type ScheduleLine = {
  day: string;
  start: string;
  end: string;
};

export type ClassSummary = {
  id: number;
  classCode: string;
  courseName: string;
  sectionLabel: string;
  schoolYear: string;
  semester: string;
  status: 'active' | 'archived';
  instructor: {
    firstName: string;
    lastName: string;
    avatarUrl: string | null;
  };
  schedule: ScheduleLine[];
};

export type StreamPost = {
  id: number;
  authorName: string;
  content: string;
  postedAt: string;
};

export type Material = {
  id: number;
  title: string;
  fileUrl: string;
  uploadedAt: string;
};

export type Classmate = {
  id: number;
  srCode: string;
  firstName: string;
  lastName: string;
  avatarUrl: string | null;
  isYou: boolean;
};

export type AttendanceRecord = {
  date: string;
  status: 'present' | 'absent' | 'late' | 'excused';
};

export type PerformanceRecord = {
  classId: number;
  classCode: string;
  courseName: string;
  schoolYear: string;
  semester: string;
  classworkTitle: string;
  type: string;
  score: number | null;
  maxScore: number;
};
