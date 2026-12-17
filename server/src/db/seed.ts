import bcrypt from 'bcryptjs';
import { pool } from './pool.js';

export async function seedDatabase(): Promise<void> {
  const existing = await pool.query('SELECT COUNT(*)::int AS count FROM users');
  if (existing.rows[0].count > 0) {
    console.log('Database already seeded. Skipping duplicate seed.');
    return;
  }

  const passwordHash = await bcrypt.hash('password123', 10);

  // 1. Users: Students, Coordinator, Companies, Admin
  const userInsert = await pool.query(
    `INSERT INTO users (name, email, password_hash, role, is_active) VALUES
      ('Arjun Verma', 'arjun.2428cse171@kiet.edu', $1, 'student', true),
      ('Kishan Kumar Kasaudhan', 'kishan.2428cse171@kiet.edu', $1, 'student', true),
      ('Khushboo Rajput', 'khushboo.2428cse170@kiet.edu', $1, 'student', true),
      ('Dr. Neha Sharma', 'neha.sharma@kiet.edu', $1, 'coordinator', true),
      ('Wipro Technologies', 'hr@wipro-campus.demo', $1, 'company', true),
      ('Infosys Limited', 'talent@infosys-campus.demo', $1, 'company', true),
      ('Persistent Systems', 'careers@persistent-campus.demo', $1, 'company', true),
      ('System Administrator', 'admin@kiet.edu', $1, 'admin', true)
    RETURNING id, email, role`,
    [passwordHash]
  );

  const byEmail = new Map<string, number>();
  for (const row of userInsert.rows) {
    byEmail.set(row.email, row.id);
  }

  // 2. Student profiles
  const studentsRes = await pool.query(
    `INSERT INTO students (
      user_id, roll_no, branch, year, semester, batch, cgpa, phone,
      personal_email, address, skills, resume_filename, faculty_mentor, is_verified
    ) VALUES
      ($1, '202401100200175', 'Computer Science & Engineering', 3, '5th', '2024-2028', 8.70, '+91 98112 45321',
       'arjun.verma@gmail.com', 'Ghaziabad, Uttar Pradesh',
       ARRAY['React.js', 'TypeScript', 'Node.js', 'PostgreSQL', 'Tailwind CSS', 'Docker'],
       'Arjun_Verma_Resume_2026.pdf', 'Dr. Neha Sharma', true),
      ($2, '202401100200171', 'Computer Science & Engineering', 3, '5th', '2024-2028', 8.92, '+91 98765 11223',
       'kishan.kasaudhan@gmail.com', 'Ghaziabad, Uttar Pradesh',
       ARRAY['React.js', 'TypeScript', 'Express', 'PostgreSQL', 'Python', 'Git'],
       'Kishan_Resume_2026.pdf', 'Dr. Neha Sharma', true),
      ($3, '202401100200170', 'Computer Science & Engineering', 3, '5th', '2024-2028', 8.85, '+91 98765 44556',
       'khushboo.rajput@gmail.com', 'Ghaziabad, Uttar Pradesh',
       ARRAY['Java', 'Spring Boot', 'React.js', 'SQL', 'Figma'],
       'Khushboo_Resume_2026.pdf', 'Dr. Neha Sharma', true)
    RETURNING id, roll_no`,
    [
      byEmail.get('arjun.2428cse171@kiet.edu'),
      byEmail.get('kishan.2428cse171@kiet.edu'),
      byEmail.get('khushboo.2428cse170@kiet.edu'),
    ]
  );

  const arjunId = studentsRes.rows[0].id;
  const kishanId = studentsRes.rows[1].id;
  const khushbooId = studentsRes.rows[2].id;

  // 3. Coordinator profile
  await pool.query(
    `INSERT INTO faculty_coordinators (user_id, faculty_code, department, designation)
     VALUES ($1, 'FAC-CSE-014', 'Computer Science & Engineering', 'Associate Professor & Internship Coordinator')`,
    [byEmail.get('neha.sharma@kiet.edu')]
  );

  // 4. Companies
  const companiesRes = await pool.query(
    `INSERT INTO companies (user_id, company_name, industry, location, website, contact_person, is_approved)
     VALUES
      ($1, 'Wipro Technologies', 'IT Services & Consulting', 'Greater Noida / Hybrid', 'https://wipro.com', 'Rohan Kulkarni', true),
      ($2, 'Infosys Limited', 'Enterprise Software & Cloud', 'Bengaluru / Remote', 'https://infosys.com', 'Ananya Iyer', true),
      ($3, 'Persistent Systems', 'Digital Engineering', 'Pune / Hybrid', 'https://persistent.com', 'Vikram Deshmukh', true)
     RETURNING id, company_name`,
    [
      byEmail.get('hr@wipro-campus.demo'),
      byEmail.get('talent@infosys-campus.demo'),
      byEmail.get('careers@persistent-campus.demo'),
    ]
  );

  const wiproId = companiesRes.rows[0].id;
  const infosysId = companiesRes.rows[1].id;
  const persistentId = companiesRes.rows[2].id;
  const coordinatorUserId = byEmail.get('neha.sharma@kiet.edu')!;

  // 5. Opportunities (future deadlines in 2027 so students can apply live during demos)
  const oppRes = await pool.query(
    `INSERT INTO opportunities (
      company_id, title, domain, description, mode, duration, stipend, location,
      skills_required, eligible_branches, min_cgpa, deadline, approval_status, approved_by
    ) VALUES
      ($1, 'Full Stack Developer Intern', 'Web Engineering',
       'Build enterprise microservices and responsive React dashboards with Node.js and PostgreSQL.',
       'Hybrid', '6 Months', '₹25,000/mo', 'Greater Noida',
       ARRAY['React.js', 'TypeScript', 'Node.js', 'PostgreSQL'],
       ARRAY['Computer Science & Engineering', 'Information Technology'], 7.50, '2027-03-15', 'Approved', $4),
      ($2, 'Software Engineer Intern', 'Backend Systems',
       'Design scalable REST APIs, distributed caching, and cloud-native Spring/Node services.',
       'Hybrid', '6 Months', '₹22,000/mo', 'Bengaluru',
       ARRAY['Node.js', 'TypeScript', 'SQL', 'Docker'],
       ARRAY['Computer Science & Engineering', 'Information Technology'], 7.00, '2027-04-20', 'Approved', $4),
      ($3, 'Cloud & DevOps Intern', 'Cloud Infrastructure',
       'Automate CI/CD pipelines, containerized workloads, and Kubernetes observability dashboards.',
       'On-site', '4 Months', '₹20,000/mo', 'Pune',
       ARRAY['Docker', 'Linux', 'Git', 'CI/CD'],
       ARRAY['Computer Science & Engineering', 'Electronics & Communication'], 7.00, '2027-04-30', 'Approved', $4),
      ($2, 'Frontend Engineering Intern', 'UI/UX & Frontend',
       'Develop accessible React 19 UI components, design tokens, and interactive analytics views.',
       'Remote', '4 Months', '₹18,000/mo', 'Remote',
       ARRAY['React.js', 'TypeScript', 'Tailwind CSS'],
       ARRAY['Computer Science & Engineering', 'Information Technology'], 6.50, '2027-05-10', 'Approved', $4),
      ($1, 'AI & Data Analytics Intern', 'Data Science',
       'Build ETL pipelines and interactive executive reporting dashboards using Python and SQL.',
       'Remote', '3 Months', '₹15,000/mo', 'Remote',
       ARRAY['Python', 'SQL', 'Data Visualization'],
       ARRAY['Computer Science & Engineering'], 8.00, '2027-05-25', 'Pending', NULL),
      ($3, 'QA Automation Intern (Expired Demo)', 'Quality Engineering',
       'Closed opportunity to demonstrate deadline validation rule (REQ-12).',
       'Remote', '3 Months', '₹12,000/mo', 'Remote',
       ARRAY['Playwright', 'TypeScript'],
       ARRAY['Computer Science & Engineering'], 6.00, '2025-01-15', 'Approved', $4)
    RETURNING id, title`,
    [wiproId, infosysId, persistentId, coordinatorUserId]
  );

  const oppFullStack = oppRes.rows[0].id;
  const oppSWE = oppRes.rows[1].id;
  const oppDevOps = oppRes.rows[2].id;
  const oppFrontend = oppRes.rows[3].id;

  // 6. Applications
  const appRes = await pool.query(
    `INSERT INTO applications (
      app_code, student_id, opportunity_id, cover_note, status, current_stage, reviewer_notes
    ) VALUES
      ('APP-2026-101', $1, $4, 'Built multiple full-stack React + PostgreSQL projects including InternHub.', 'Selected', 'Internship Active', 'Strong technical interview and clean system design.'),
      ('APP-2026-102', $1, $5, 'Experienced in REST APIs, Node.js, and relational database modeling.', 'Shortlisted', 'Technical Interview Scheduled', 'Shortlisted for final technical round.'),
      ('APP-2026-103', $1, $6, 'Hands-on with Docker containers and automated testing.', 'Under Review', 'Coordinator Verification', 'Academic eligibility verified.'),
      ('APP-2026-104', $2, $5, 'Passionate about scalable backend systems and TypeScript.', 'Shortlisted', 'Technical Interview', 'Good academic standing (8.92 CGPA).'),
      ('APP-2026-105', $3, $7, 'Strong React and UI design background with Figma.', 'Applied', 'Application Submitted', '')
    RETURNING id, app_code`,
    [arjunId, kishanId, khushbooId, oppFullStack, oppSWE, oppDevOps, oppFrontend]
  );

  const arjunSelectedAppId = appRes.rows[0].id;

  // Application history
  await pool.query(
    `INSERT INTO application_history (application_id, old_status, new_status, changed_by, note)
     VALUES
      ($1, NULL, 'Applied', $2, 'Application submitted by student'),
      ($1, 'Applied', 'Shortlisted', $3, 'Shortlisted by Wipro HR'),
      ($1, 'Shortlisted', 'Selected', $3, 'Offer confirmed and internship record initialized')`,
    [arjunSelectedAppId, byEmail.get('arjun.2428cse171@kiet.edu'), byEmail.get('hr@wipro-campus.demo')]
  );

  // 7. Active Internship Record for Arjun Verma
  const milestones = JSON.stringify([
    { title: 'Onboarding & Joining Report', dueDate: '2026-09-20', status: 'Completed' },
    { title: 'Phase 1: Backend API Module', dueDate: '2026-10-30', status: 'Completed' },
    { title: 'Mid-Term Faculty Evaluation', dueDate: '2026-12-20', status: 'Upcoming' },
    { title: 'Final Project Report & Viva', dueDate: '2027-02-28', status: 'Pending' },
  ]);

  const internRes = await pool.query(
    `INSERT INTO internship_records (
      student_id, company_id, opportunity_id, application_id, role_title,
      start_date, end_date, status, industry_mentor, faculty_mentor, milestones_json
    ) VALUES (
      $1, $2, $3, $4, 'Full Stack Developer Intern',
      '2026-09-12', '2027-03-10', 'Ongoing', 'Rohan Kulkarni (Engineering Manager)', 'Dr. Neha Sharma', $5::jsonb
    ) RETURNING id`,
    [arjunId, wiproId, oppFullStack, arjunSelectedAppId, milestones]
  );

  const internshipId = internRes.rows[0].id;

  // 8. Weekly Attendance & Progress Logs
  await pool.query(
    `INSERT INTO attendance_logs (internship_id, week_number, deliverable, hours_logged, days_present, mentor_status, mentor_remarks)
     VALUES
      ($1, 8, 'PostgreSQL Query Optimization & Indexing', 40, 5, 'Approved', 'Good query plan optimization.'),
      ($1, 9, 'REST API Authentication & RBAC Middleware', 42, 5, 'Approved', 'Clean middleware implementation.'),
      ($1, 10, 'Dashboard Analytics & Report Export Integration', 38, 5, 'Pending', '')`,
    [internshipId]
  );

  // 9. Documents
  await pool.query(
    `INSERT INTO documents (student_id, internship_id, title, category, file_name, file_path, file_size, status, reviewer_comments, reviewed_by)
     VALUES
      ($1, $2, 'Wipro Offer Letter', 'Offer Letter', 'Wipro_Offer_Letter_Arjun.pdf', '/uploads/sample-offer.pdf', 245760, 'Approved', 'Verified against Wipro HR letter.', $3),
      ($1, $2, 'Wipro Joining Report Week 1', 'Joining Report', 'Wipro_Joining_Report_Week1.pdf', '/uploads/sample-joining.pdf', 184320, 'Approved', 'Joining date confirmed.', $3),
      ($1, $2, 'NOC Request Certificate', 'NOC', 'KIET_Signed_NOC.pdf', '/uploads/sample-noc.pdf', 152400, 'Submitted', 'Awaiting coordinator final signature.', NULL),
      ($1, NULL, 'Updated Resume 2026', 'Resume', 'Arjun_Verma_Resume_2026.pdf', '/uploads/sample-resume.pdf', 312000, 'Approved', 'Approved for placement cycle.', $3)`,
    [arjunId, internshipId, coordinatorUserId]
  );

  // 10. Evaluations
  await pool.query(
    `INSERT INTO evaluations (internship_id, evaluator_id, evaluator_type, score, max_score, grade, feedback)
     VALUES (
      $1, $2, 'company', 45, 50, 'A+',
      'Strong ownership of REST API components and clean code delivery during sprint reviews.'
    )`,
    [internshipId, byEmail.get('hr@wipro-campus.demo')]
  );

  // 11. Notifications
  await pool.query(
    `INSERT INTO notifications (user_id, target_role, title, message, type, is_read)
     VALUES
      ($1, 'student', 'Infosys Technical Interview Shortlisted', 'Your application APP-2026-102 for Software Engineer Intern has been shortlisted.', 'success', false),
      ($1, 'student', 'NOC Document Review Pending', 'Your NOC document KIET_Signed_NOC.pdf is awaiting coordinator verification.', 'warning', false),
      ($1, 'student', 'Weekly Progress Log #9 Approved', 'Dr. Neha Sharma approved Week 9 progress log (42 hours logged).', 'info', true),
      ($2, 'coordinator', 'New Opportunity Pending Approval', 'Wipro Technologies submitted AI & Data Analytics Intern for coordinator review.', 'warning', false),
      ($3, 'company', 'New Weekly Log Submitted', 'Arjun Verma submitted Week 10 progress log for Full Stack Developer Intern.', 'info', false)`,
    [
      byEmail.get('arjun.2428cse171@kiet.edu'),
      coordinatorUserId,
      byEmail.get('hr@wipro-campus.demo'),
    ]
  );

  // 12. Audit logs
  await pool.query(
    `INSERT INTO audit_logs (user_id, user_email, action, entity_type, entity_id, details)
     VALUES
      ($1, 'admin@kiet.edu', 'SYSTEM_INITIALIZED', 'system', NULL, 'InternHub PostgreSQL schema and demo dataset initialized.'),
      ($2, 'neha.sharma@kiet.edu', 'OPPORTUNITY_APPROVED', 'opportunity', $3, 'Approved Full Stack Developer Intern at Wipro Technologies.')`,
    [byEmail.get('admin@kiet.edu'), coordinatorUserId, oppFullStack]
  );

  console.log('Seed data inserted successfully.');
}
