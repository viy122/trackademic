# Trackademic — Mobile App (Student + Teacher)

A mobile client for the Trackademic system, built with **Expo (React Native)** and an **Express + MySQL** API. One login screen serves both roles — students get the dashboard/classes/performance experience, teachers get class management with **QR-code attendance**, **file uploads**, stream posting, and grade entry. Every screen is backed by real data from the database — nothing is hardcoded in the app.

- `app/` — the Expo Router mobile app (this folder)
- `server/` — the Express.js + MySQL API

## 1. Backend setup (`server/`)

1. Make sure a MySQL server is running (e.g. via XAMPP, MySQL Workbench, or a standalone install). No database needs to exist beforehand — the seed script creates it.
2. Configure environment variables:
   ```bash
   cd server
   cp .env.example .env
   ```
   Edit `server/.env` and fill in your MySQL credentials (`DB_HOST`, `DB_USER`, `DB_PASSWORD`, `DB_NAME`) and set `JWT_SECRET` to any long random string.
3. Install dependencies and seed the database (creates all tables + fictional demo data):
   ```bash
   npm install
   npm run seed
   ```
4. Start the API:
   ```bash
   npm run dev
   ```
   The API listens on `http://localhost:4000` by default (see `PORT` in `.env`).

**Student demo login:** `student1` / `password123`
**Teacher demo logins:** `prof.cruz`, `prof.fernandez`, `prof.reyes` — all `password123`
**Unjoined class code** (to test the "Join Class" flow): `cap5r9t`.

### QR-code attendance flow

1. The teacher opens a class → **Attendance** tab → **Start Attendance (QR)**. A QR code appears on their screen with a short manual code under it. The QR token expires after 5 minutes (tap **Refresh QR** to reissue) so screenshots can't be reused later.
2. Students open **Scan QR** from the drawer (or the class Attendance tab) and point their camera at the QR — they're instantly marked **present**. On web (no camera) they can type the manual code instead.
3. The teacher's screen live-updates as students check in. **Close Session** marks everyone who didn't check in as absent; tapping a student cycles present → late → absent → excused for manual overrides.

Note: camera scanning needs a real device (Expo Go or a build) — the web version uses the manual code path.

### Teacher uploads

Files picked via the system document picker upload to the API (`multer`) and are stored in `server/uploads/`, served back at `/uploads/...`. Students see and open them from the class **Learning Materials** tab.

## 2. Frontend setup (Expo app, root folder)

1. Install dependencies:
   ```bash
   npm install
   ```
2. Point the app at your API:
   ```bash
   cp .env.example .env
   ```
   Edit `.env` and set `EXPO_PUBLIC_API_URL` to your machine's **LAN IP** (not `localhost`) and the backend port, e.g.:
   ```
   EXPO_PUBLIC_API_URL=http://192.168.1.46:4000
   ```
   This is required because a physical device or Android emulator can't reach your computer via `localhost`. Find your LAN IP with `ipconfig` (Windows) — look for the `IPv4 Address` under your active network adapter.
3. Start the app:
   ```bash
   npx expo start
   ```
   Then press `a` for Android, `i` for iOS, or scan the QR code with Expo Go.

## Project structure

```
app/
  login.tsx                 Sign-in screen (students and teachers)
  (drawer)/                 STUDENT side
    _layout.tsx              Drawer (Home, Class, My Performance, Scan QR, Logout)
    index.tsx                 Home dashboard (welcome card + announcements + notification bell)
    notifications.tsx          Notification feed (marks read on open)
    scan.tsx                    QR scanner + manual code check-in
    classes/
      index.tsx                My Classes (filters + Join Class)
      [id].tsx                  Class Details (Stream / Materials / Classmates / Attendance + summary)
    performance.tsx            My Performance (per-class summaries + classwork grades)
  (teacher)/                TEACHER side
    classes/
      index.tsx                My Classes + Create Class (auto-generated class code)
      [id].tsx                  Manage class (Stream / Materials upload / Students / Attendance / Classwork)
      session/[sessionId].tsx    Live QR attendance session (poll + refresh + close + overrides)
      classwork/[classworkId].tsx Grade entry per student

contexts/auth-context.tsx   Role-aware session state, persisted via expo-secure-store
lib/api.ts                   Fetch wrapper (JWT, uploads, file URL resolution)
lib/types.ts                  Shared TypeScript types matching the API responses

server/
  src/schema.sql              MySQL table definitions
  src/seed.js                   Creates the database, tables, and fictional demo data
  src/routes/                    auth, dashboard, classes, performance, teacher, attendance, notifications
  uploads/                       Files uploaded by teachers (gitignored)
```

## Notes

- Seed data (student, instructors, classes, announcements, grades, attendance) is fictional and structured to mirror the real system — no real student or staff records are included.
- The web app's wide grade/attendance tables are rendered as scrollable card/row lists on mobile, which is the standard mobile-ergonomic pattern for this kind of data.

## Get started (original Expo template info)

This is an [Expo](https://expo.dev) project. You can start developing by editing the files inside the **app** directory — this project uses [file-based routing](https://docs.expo.dev/router/introduction).

- [Expo documentation](https://docs.expo.dev/)
- [Expo Router documentation](https://docs.expo.dev/router/introduction)
