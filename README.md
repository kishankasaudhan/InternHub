# InternHub | Internship Management System

Centralized role-based web portal for managing the complete internship lifecycle — **Group 6 • CSE 5C • KIET Deemed to be University**.

## Technology Stack
- **Frontend:** React 19, TypeScript, Tailwind CSS, Vite, Lucide Icons
- **Backend:** Node.js, Express, TypeScript, JWT Authentication, Multer Uploads
- **Database:** PostgreSQL (`pg`)

## Quick Start
1. Ensure PostgreSQL is running and create the database:
   ```bash
   createdb internhub
   ```
2. Configure environment variables in `server/.env` (already set for local PostgreSQL on port `5432`).
3. Install dependencies and initialize the schema + demo dataset:
   ```bash
   npm run install:all
   npm run db:init
   ```
4. Start both the API server (`http://localhost:5001`) and frontend (`http://localhost:5173`):
   ```bash
   npm run dev
   ```

## Demo Accounts (Password: `password123`)
| Role | Email | Capabilities |
|---|---|---|
| **Student** | `arjun.2428cse171@kiet.edu` | Profile, browse & apply, track status, weekly logs, upload documents, evaluations |
| **Coordinator** | `neha.sharma@kiet.edu` | Approve opportunities, review applications & documents, monitor interns, export CSV reports |
| **Company** | `hr@wipro-campus.demo` | Post opportunities, shortlist/select applicants, review progress, submit evaluations |
| **Admin** | `admin@kiet.edu` | Manage users/roles/activation, approve companies, system reports, audit logs |

| Team Member | Roll Number |
|---|---|
| Kishan Kumar Kasaudhan | 202401100200171 |
| Khushboo Rajput | 202401100200170 |
| Keshav Kumar | 202401100200169 |
| Kavinabh Gautam | 202401100200168 |

