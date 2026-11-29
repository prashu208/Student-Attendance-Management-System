# Student Attendance Management System (AttendPro)

A complete, production-structured full-stack web application for managing university students, subjects, daily attendance marking, historical records, real-time analytics dashboards, and CSV attendance reports. Built with the **MERN stack (MongoDB, Express.js, React.js, Node.js)** following strict **MVC architecture** and containerized with **Docker & Docker Compose**.

---

## Table of Contents

1. [Project Introduction](#1-project-introduction)
2. [Project Objectives](#2-project-objectives)
3. [Key Features](#3-key-features)
4. [Technology Stack](#4-technology-stack)
5. [MVC Architecture Explanation](#5-mvc-architecture-explanation)
6. [Folder Structure](#6-folder-structure)
7. [Database Schema & Relationships](#7-database-schema--relationships)
8. [REST API Endpoints](#8-rest-api-endpoints)
9. [Environment Configuration (Docker)](#9-environment-configuration-docker)
10. [Docker & Docker Compose Commands](#10-docker--docker-compose-commands)
11. [Testing Guide & Verification](#11-testing-guide--verification)

---

## 1. Project Introduction

Tracking student attendance manually using paper registers or scattered spreadsheets is error-prone, difficult to audit, and slow when calculating semester-wise attendance percentages. **AttendPro — Student Attendance Management System** solves this by providing faculty and university administrators with a centralized, authenticated web portal backed by MongoDB.

Every attendance submission is validated at both the application and database levels to eliminate duplicate entries for the same student, subject, and date, while dashboard metrics and CSV reports are dynamically computed from live database records.

---

## 2. Project Objectives

- Replace manual attendance sheets with an intuitive, responsive digital administration dashboard.
- Enforce secure authentication and route protection using **bcrypt** password hashing and **JSON Web Tokens (JWT)**.
- Maintain clean separation of concerns in the backend using **Model–View–Controller (MVC)** architecture.
- Prevent data inconsistencies via MongoDB unique indexes (unique roll numbers, student emails, subject codes, and `(student, subject, date)` attendance entries).
- Provide real-time attendance analytics (weekly trends, Present vs Absent distribution, subject-wise attendance) and downloadable CSV reports.
- Package the entire multi-tier stack (React + Nginx, Express API, MongoDB with persistent storage) using **Docker Compose**.

---

## 3. Key Features

### Authentication & Security
- User registration and login with password hashing (`bcrypt`, 10 salt rounds).
- Stateless authentication using signed JWT Bearer tokens.
- Protected backend routes (`protect` middleware) and protected frontend routes (`ProtectedRoute`).
- Automatic `401 Unauthorized` handling on the frontend via Axios interceptors, redirecting unauthenticated users to `/login`.

### Student Management
- Full CRUD operations: Add, View All, View Individual Profile (with live attendance summary), Edit, and Delete.
- Search by student name, roll number, email, or course.
- Filter students by semester (`1–8`).
- Duplicate prevention on `rollNumber` and `email`.

### Subject Management
- Full CRUD operations for subjects (`subjectName`, `subjectCode`, `teacherName`).
- Search subjects by name, code, or instructor.
- Duplicate prevention on `subjectCode`.

### Daily Attendance & Records
- Intuitive marking workflow: select **Subject** and **Date**, filter/search students, toggle **Present** or **Absent** (with *Mark All Present / Absent* helpers), and submit.
- Automatic detection of already-marked records for a subject + date, plus backend `409 Conflict` enforcement to block duplicate entries.
- Browse attendance history filtered by date, subject, student, or status.

### Dashboard & Reports
- Real-time KPI summary cards: Total Students, Total Subjects, Total Attendance Records, Average Attendance Percentage.
- Interactive **Recharts** visualizations: Weekly Attendance Overview, Present vs Absent Donut Chart, Subject-wise Attendance Bar Chart.
- Recent Attendance Activity feed.
- Student-wise and Subject-wise attendance percentage reports with **CSV export**.

---

## 4. Technology Stack

| Layer | Technologies |
| :--- | :--- |
| **Frontend (View)** | React 18, Vite, JavaScript (ES6+), Tailwind CSS, React Router DOM v6, Axios, Recharts, Lucide React |
| **Backend (Controller/API)** | Node.js, Express.js, JSON Web Tokens (`jsonwebtoken`), `bcrypt`, `cors`, `dotenv` |
| **Database (Model)** | MongoDB 7, Mongoose ODM |
| **DevOps & Deployment** | Docker, Docker Compose, Nginx (`nginx:1.27-alpine`) |

---

## 5. MVC Architecture Explanation

The project follows the **Model–View–Controller (MVC)** architectural pattern:

1. **Model (`backend/models/`)**:
   - Defines Mongoose schemas (`User`, `Student`, `Subject`, `Attendance`), validation rules, password hashing hooks, relationships (`ObjectId` references), and database indexes.
2. **View (`frontend/src/`)**:
   - Built as a modular React Single-Page Application (SPA) with reusable UI components, pages, React Context (`AuthContext`, `ToastContext`), and a centralized Axios API layer.
3. **Controller (`backend/controllers/`)**:
   - Contains request handling and business logic (`authController`, `studentController`, `subjectController`, `attendanceController`, `dashboardController`), communicating between Routes and Models.
4. **Routes & Middleware (`backend/routes/`, `backend/middleware/`)**:
   - Routes map RESTful endpoints to controllers; Middleware handles JWT verification (`authMiddleware`), payload/ObjectId validation (`validateMiddleware`), and centralized error responses (`errorMiddleware`).

---

## 6. Folder Structure

```text
Student-Attendance-Management-System/
├── frontend/
│   ├── public/
│   │   └── favicon.svg
│   ├── src/
│   │   ├── assets/
│   │   ├── components/
│   │   │   ├── ConfirmDialog.jsx
│   │   │   ├── EmptyState.jsx
│   │   │   ├── LoadingSpinner.jsx
│   │   │   ├── Logo.jsx
│   │   │   ├── Modal.jsx
│   │   │   ├── ProtectedRoute.jsx
│   │   │   └── StatCard.jsx
│   │   ├── context/
│   │   │   ├── AuthContext.jsx
│   │   │   └── ToastContext.jsx
│   │   ├── hooks/
│   │   │   ├── useAuth.js
│   │   │   └── useToast.js
│   │   ├── layouts/
│   │   │   └── DashboardLayout.jsx
│   │   ├── pages/
│   │   │   ├── AttendanceRecordsPage.jsx
│   │   │   ├── DashboardPage.jsx
│   │   │   ├── LoginPage.jsx
│   │   │   ├── MarkAttendancePage.jsx
│   │   │   ├── RegisterPage.jsx
│   │   │   ├── ReportsPage.jsx
│   │   │   ├── StudentsPage.jsx
│   │   │   └── SubjectsPage.jsx
│   │   ├── services/
│   │   │   ├── api.js
│   │   │   ├── attendanceService.js
│   │   │   ├── authService.js
│   │   │   ├── dashboardService.js
│   │   │   ├── studentService.js
│   │   │   └── subjectService.js
│   │   ├── utils/
│   │   │   ├── csvExport.js
│   │   │   └── formatters.js
│   │   ├── App.jsx
│   │   ├── index.css
│   │   └── main.jsx
│   ├── Dockerfile
│   ├── index.html
│   ├── nginx.conf
│   ├── package.json
│   ├── postcss.config.js
│   ├── tailwind.config.js
│   └── vite.config.js
├── backend/
│   ├── config/
│   │   ├── db.js
│   │   └── env.js
│   ├── controllers/
│   │   ├── attendanceController.js
│   │   ├── authController.js
│   │   ├── dashboardController.js
│   │   ├── studentController.js
│   │   └── subjectController.js
│   ├── middleware/
│   │   ├── authMiddleware.js
│   │   ├── errorMiddleware.js
│   │   └── validateMiddleware.js
│   ├── models/
│   │   ├── Attendance.js
│   │   ├── Student.js
│   │   ├── Subject.js
│   │   └── User.js
│   ├── routes/
│   │   ├── attendanceRoutes.js
│   │   ├── authRoutes.js
│   │   ├── dashboardRoutes.js
│   │   ├── studentRoutes.js
│   │   └── subjectRoutes.js
│   ├── utils/
│   │   ├── ApiError.js
│   │   ├── asyncHandler.js
│   │   └── dateUtils.js
│   ├── app.js
│   ├── Dockerfile
│   ├── package.json
│   └── server.js
├── docker-compose.yml
├── .env.example
├── .gitignore
└── README.md
```

---

## 7. Database Schema & Relationships

### 1. `User` Collection
| Field | Type | Constraints |
| :--- | :--- | :--- |
| `name` | String | Required, trimmed, 2–100 chars |
| `email` | String | Required, unique, lowercase, valid email |
| `password` | String | Required, min 6 chars, hashed via `bcrypt`, `select: false` |
| `createdAt` / `updatedAt` | Date | Auto-managed timestamps |

### 2. `Student` Collection
| Field | Type | Constraints |
| :--- | :--- | :--- |
| `name` | String | Required, trimmed, 2–120 chars |
| `rollNumber` | String | Required, unique, uppercase, trimmed |
| `email` | String | Required, unique, lowercase, valid email |
| `course` | String | Required, trimmed |
| `semester` | Number | Required, integer between 1 and 12 (indexed) |

### 3. `Subject` Collection
| Field | Type | Constraints |
| :--- | :--- | :--- |
| `subjectName` | String | Required, trimmed |
| `subjectCode` | String | Required, unique, uppercase, trimmed |
| `teacherName` | String | Required, trimmed |

### 4. `Attendance` Collection
| Field | Type | Constraints |
| :--- | :--- | :--- |
| `student` | ObjectId (`ref: 'Student'`) | Required |
| `subject` | ObjectId (`ref: 'Subject'`) | Required |
| `date` | Date | Required (normalized to UTC midnight) |
| `status` | String | Required, enum `['Present', 'Absent']` |
| `markedBy` | ObjectId (`ref: 'User'`) | Optional |

**Unique Compound Index:** `{ student: 1, subject: 1, date: 1 }` (`unique: true`) ensures a student cannot be marked twice for the same subject on the same calendar date.

---

## 8. REST API Endpoints

Base URL: `http://localhost:5000/api`

### Health Check
- `GET /health` — Check API status (Public)

### Authentication (`/api/auth`)
- `POST /auth/register` — Register user, returns JWT + user profile (Public)
- `POST /auth/login` — Authenticate user, returns JWT + user profile (Public)
- `GET /auth/me` — Get current logged-in user profile (Protected)

### Students (`/api/students` — All Protected)
- `POST /students` — Create a new student
- `GET /students?search=&semester=` — List students with search & semester filter
- `GET /students/:id` — Get individual student + attendance summary
- `PUT /students/:id` — Update student details
- `DELETE /students/:id` — Delete student and associated attendance records

### Subjects (`/api/subjects` — All Protected)
- `POST /subjects` — Create a new subject
- `GET /subjects?search=` — List subjects with optional search
- `GET /subjects/:id` — Get individual subject + attendance stats
- `PUT /subjects/:id` — Update subject details
- `DELETE /subjects/:id` — Delete subject and associated attendance records

### Attendance (`/api/attendance` — All Protected)
- `POST /attendance` — Mark attendance (supports single `{ studentId, subjectId, date, status }` or bulk `{ subjectId, date, records: [{ studentId, status }] }`)
- `GET /attendance?date=&subject=&student=&status=` — View filtered attendance records & summary
- `GET /attendance/student/:studentId` — Attendance history & subject-wise breakdown for a student
- `GET /attendance/subject/:subjectId` — Attendance history & summary for a subject
- `GET /attendance/summary?semester=&subject=&search=&startDate=&endDate=` — Aggregated student-wise and subject-wise reports
- `DELETE /attendance/:id` — Delete an attendance record

### Dashboard (`/api/dashboard` — Protected)
- `GET /dashboard` — Returns total students, total subjects, total records, overall percentage, Present vs Absent counts, 7-day weekly overview, subject-wise stats, and recent activity.

---

## 9. Running via `npm` + Docker MongoDB

If you want to run the backend and frontend directly using `npm` commands while keeping **Docker's MongoDB** as the database:

### 1. Start Docker MongoDB Only
```bash
docker compose up -d mongodb
```
Docker's `sams-mongodb` container maps container port `27017` to host port `27018` (`mongodb://localhost:27018/student_attendance_db` in `.env`) so it never collides with any local MongoDB service.

### 2. Start the Backend (`npm`)
```bash
cd backend
npm install
npm run dev
```
Backend API runs at `http://localhost:5000`.

### 3. Start the Frontend (`npm`)
```bash
cd frontend
npm install
npm run dev
```
Frontend Vite app opens at `http://localhost:3000`.

---

## 10. Docker & Docker Compose Commands

Ensure `.env` exists in `Student-Attendance-Management-System/` before running Docker Compose.

### Start the Full Application (Build + Run)
```bash
docker compose up --build
```
Or run in detached (background) mode:
```bash
docker compose up --build -d
```

**Access URLs:**
- **Frontend (Nginx + React):** `http://localhost:3000`
- **Backend (Express REST API):** `http://localhost:5000`
- **MongoDB:** `mongodb:27017` (internal Docker network with persistent volume `mongodb_data`)

### Useful Management Commands
```bash
# Check container status and health
docker compose ps

# View logs for all services (or a single service: backend / frontend / mongodb)
docker compose logs -f

# Stop containers (preserves database volume)
docker compose stop

# Restart containers
docker compose restart

# Stop and remove containers & network (preserves MongoDB volume)
docker compose down

# Stop and remove containers, network, AND database volume (full reset)
docker compose down -v
```

---

## 11. Testing Guide & Verification

### Manual Demonstration Workflow
1. Start the stack with `docker compose up --build`.
2. Open `http://localhost:3000` — you will be redirected to `/login`.
3. Click **Create an account** (`/register`), register a faculty/admin user, and confirm automatic login to `/dashboard`.
4. Navigate to **Students** -> add multiple students across semesters, test search, filter by semester, view student profile, edit a student, and delete a test student.
5. Navigate to **Subjects** -> add subjects with unique codes (verify duplicate code rejection).
6. Navigate to **Mark Attendance** -> select a subject & date, mark Present/Absent for students, click **Submit Attendance**, and verify duplicate submission is blocked.
7. Navigate to **Attendance Records** -> filter by date, subject, student, and status.
8. Navigate to **Dashboard** -> confirm KPI cards, Weekly Overview chart, Present vs Absent donut chart, Subject-wise bar chart, and Recent Activity reflect live database counts.
9. Navigate to **Reports** -> view student-wise & subject-wise percentages and click **Export Student CSV** / **Export Subject CSV** to download CSV reports.
10. Test **Logout** and verify unauthenticated access to `/dashboard` redirects back to `/login`.
11. Restart containers (`docker compose restart`) and confirm all MongoDB records persist across restarts.
