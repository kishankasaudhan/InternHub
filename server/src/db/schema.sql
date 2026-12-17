CREATE TABLE IF NOT EXISTS users (
  id SERIAL PRIMARY KEY,
  name VARCHAR(120) NOT NULL,
  email VARCHAR(160) UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  role VARCHAR(30) NOT NULL CHECK (role IN ('student', 'coordinator', 'company', 'admin')),
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS students (
  id SERIAL PRIMARY KEY,
  user_id INTEGER UNIQUE NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  roll_no VARCHAR(40) UNIQUE NOT NULL,
  branch VARCHAR(80) NOT NULL DEFAULT 'Computer Science & Engineering',
  year INTEGER NOT NULL DEFAULT 3 CHECK (year BETWEEN 1 AND 5),
  semester VARCHAR(20) NOT NULL DEFAULT '5th',
  batch VARCHAR(20) NOT NULL DEFAULT '2024-2028',
  cgpa NUMERIC(4,2) NOT NULL DEFAULT 0.00,
  phone VARCHAR(25) NOT NULL DEFAULT '',
  personal_email VARCHAR(160) NOT NULL DEFAULT '',
  address TEXT NOT NULL DEFAULT '',
  skills TEXT[] NOT NULL DEFAULT '{}',
  resume_filename VARCHAR(255) NOT NULL DEFAULT '',
  resume_path TEXT NOT NULL DEFAULT '',
  faculty_mentor VARCHAR(120) NOT NULL DEFAULT 'Dr. Neha Sharma',
  is_verified BOOLEAN NOT NULL DEFAULT TRUE
);

CREATE TABLE IF NOT EXISTS faculty_coordinators (
  id SERIAL PRIMARY KEY,
  user_id INTEGER UNIQUE NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  faculty_code VARCHAR(40) UNIQUE NOT NULL,
  department VARCHAR(80) NOT NULL DEFAULT 'Computer Science & Engineering',
  designation VARCHAR(80) NOT NULL DEFAULT 'Internship Coordinator'
);

CREATE TABLE IF NOT EXISTS companies (
  id SERIAL PRIMARY KEY,
  user_id INTEGER UNIQUE NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  company_name VARCHAR(160) NOT NULL,
  industry VARCHAR(100) NOT NULL DEFAULT 'Software & IT',
  location VARCHAR(120) NOT NULL,
  website VARCHAR(200) NOT NULL DEFAULT '',
  contact_person VARCHAR(120) NOT NULL DEFAULT '',
  is_approved BOOLEAN NOT NULL DEFAULT TRUE
);

CREATE TABLE IF NOT EXISTS opportunities (
  id SERIAL PRIMARY KEY,
  company_id INTEGER NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
  title VARCHAR(160) NOT NULL,
  domain VARCHAR(80) NOT NULL DEFAULT 'Software Engineering',
  description TEXT NOT NULL,
  mode VARCHAR(20) NOT NULL CHECK (mode IN ('Remote', 'Hybrid', 'On-site')),
  duration VARCHAR(60) NOT NULL,
  stipend VARCHAR(60) NOT NULL DEFAULT 'Unpaid',
  location VARCHAR(120) NOT NULL,
  skills_required TEXT[] NOT NULL DEFAULT '{}',
  eligible_branches TEXT[] NOT NULL DEFAULT '{}',
  min_cgpa NUMERIC(4,2) NOT NULL DEFAULT 0.00,
  deadline DATE NOT NULL,
  approval_status VARCHAR(20) NOT NULL DEFAULT 'Pending' CHECK (approval_status IN ('Pending', 'Approved', 'Rejected', 'Closed')),
  approved_by INTEGER REFERENCES users(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS applications (
  id SERIAL PRIMARY KEY,
  app_code VARCHAR(30) UNIQUE NOT NULL,
  student_id INTEGER NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  opportunity_id INTEGER NOT NULL REFERENCES opportunities(id) ON DELETE CASCADE,
  cover_note TEXT NOT NULL DEFAULT '',
  status VARCHAR(30) NOT NULL DEFAULT 'Applied' CHECK (status IN ('Applied', 'Under Review', 'Shortlisted', 'Selected', 'Rejected', 'Withdrawn')),
  current_stage VARCHAR(120) NOT NULL DEFAULT 'Application Submitted',
  reviewer_notes TEXT NOT NULL DEFAULT '',
  applied_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(student_id, opportunity_id)
);

CREATE TABLE IF NOT EXISTS application_history (
  id SERIAL PRIMARY KEY,
  application_id INTEGER NOT NULL REFERENCES applications(id) ON DELETE CASCADE,
  old_status VARCHAR(30),
  new_status VARCHAR(30) NOT NULL,
  changed_by INTEGER REFERENCES users(id),
  note TEXT NOT NULL DEFAULT '',
  changed_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS internship_records (
  id SERIAL PRIMARY KEY,
  student_id INTEGER NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  company_id INTEGER NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
  opportunity_id INTEGER REFERENCES opportunities(id),
  application_id INTEGER UNIQUE REFERENCES applications(id),
  role_title VARCHAR(160) NOT NULL,
  start_date DATE NOT NULL,
  end_date DATE NOT NULL,
  status VARCHAR(30) NOT NULL DEFAULT 'Ongoing' CHECK (status IN ('Joined', 'Ongoing', 'Completed', 'Terminated')),
  industry_mentor VARCHAR(120) NOT NULL DEFAULT '',
  faculty_mentor VARCHAR(120) NOT NULL DEFAULT 'Dr. Neha Sharma',
  milestones_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS attendance_logs (
  id SERIAL PRIMARY KEY,
  internship_id INTEGER NOT NULL REFERENCES internship_records(id) ON DELETE CASCADE,
  week_number INTEGER NOT NULL,
  deliverable TEXT NOT NULL,
  hours_logged INTEGER NOT NULL CHECK (hours_logged >= 0 AND hours_logged <= 80),
  days_present INTEGER NOT NULL DEFAULT 5 CHECK (days_present >= 0 AND days_present <= 7),
  mentor_status VARCHAR(20) NOT NULL DEFAULT 'Pending' CHECK (mentor_status IN ('Draft', 'Pending', 'Approved', 'Rejected')),
  mentor_remarks TEXT NOT NULL DEFAULT '',
  submitted_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS documents (
  id SERIAL PRIMARY KEY,
  student_id INTEGER NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  internship_id INTEGER REFERENCES internship_records(id) ON DELETE SET NULL,
  title VARCHAR(180) NOT NULL,
  category VARCHAR(50) NOT NULL CHECK (category IN ('Offer Letter', 'Joining Report', 'NOC', 'Resume', 'Progress Report', 'Final Report', 'Certificate')),
  file_name VARCHAR(255) NOT NULL,
  file_path TEXT NOT NULL,
  file_size INTEGER NOT NULL DEFAULT 0,
  status VARCHAR(20) NOT NULL DEFAULT 'Submitted' CHECK (status IN ('Submitted', 'Approved', 'Rejected')),
  reviewer_comments TEXT NOT NULL DEFAULT '',
  reviewed_by INTEGER REFERENCES users(id),
  uploaded_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS evaluations (
  id SERIAL PRIMARY KEY,
  internship_id INTEGER NOT NULL REFERENCES internship_records(id) ON DELETE CASCADE,
  evaluator_id INTEGER NOT NULL REFERENCES users(id),
  evaluator_type VARCHAR(20) NOT NULL CHECK (evaluator_type IN ('company', 'faculty')),
  score INTEGER NOT NULL CHECK (score >= 0 AND score <= 50),
  max_score INTEGER NOT NULL DEFAULT 50,
  grade VARCHAR(10) NOT NULL DEFAULT 'A',
  feedback TEXT NOT NULL,
  submitted_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(internship_id, evaluator_type)
);

CREATE TABLE IF NOT EXISTS notifications (
  id SERIAL PRIMARY KEY,
  user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
  target_role VARCHAR(30),
  title VARCHAR(180) NOT NULL,
  message TEXT NOT NULL,
  type VARCHAR(30) NOT NULL DEFAULT 'info',
  is_read BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS audit_logs (
  id SERIAL PRIMARY KEY,
  user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
  user_email VARCHAR(160),
  action VARCHAR(100) NOT NULL,
  entity_type VARCHAR(60),
  entity_id INTEGER,
  details TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
