import { Router } from 'express';
import { pool } from '../db/pool.js';
import { authenticate, requireRole, logAudit } from '../middleware/auth.js';

const router = Router();

router.get('/profile', authenticate, requireRole('student'), async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT u.id AS user_id, u.name, u.email, s.*
       FROM students s
       JOIN users u ON u.id = s.user_id
       WHERE s.id = $1`,
      [req.user!.studentId]
    );
    if (result.rows.length === 0) {
      res.status(404).json({ error: 'Student profile not found.' });
      return;
    }
    res.json({ profile: result.rows[0] });
  } catch (err) {
    console.error('Get profile error:', err);
    res.status(500).json({ error: 'Failed to load student profile.' });
  }
});

router.put('/profile', authenticate, requireRole('student'), async (req, res) => {
  try {
    const { name, branch, year, semester, batch, cgpa, phone, personal_email, address, skills } = req.body;

    // REQ-8: Prevent incomplete mandatory profile data
    if (!name || !branch || !year || cgpa === undefined || cgpa === null || !phone) {
      res.status(400).json({
        error: 'Mandatory fields required: full name, branch, year, CGPA, and mobile phone.',
      });
      return;
    }

    const numericCgpa = Number(cgpa);
    const numericYear = Number(year);
    if (Number.isNaN(numericCgpa) || numericCgpa < 0 || numericCgpa > 10) {
      res.status(400).json({ error: 'CGPA must be between 0.00 and 10.00.' });
      return;
    }
    if (Number.isNaN(numericYear) || numericYear < 1 || numericYear > 5) {
      res.status(400).json({ error: 'Academic year must be between 1 and 5.' });
      return;
    }

    await pool.query('UPDATE users SET name = $1 WHERE id = $2', [String(name).trim(), req.user!.id]);

    const skillsArray = Array.isArray(skills)
      ? skills.map((s: unknown) => String(s).trim()).filter(Boolean)
      : String(skills || '')
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean);

    const updated = await pool.query(
      `UPDATE students
       SET branch = $1, year = $2, semester = $3, batch = $4, cgpa = $5,
           phone = $6, personal_email = $7, address = $8, skills = $9
       WHERE id = $10
       RETURNING *`,
      [
        String(branch).trim(),
        numericYear,
        String(semester || '5th').trim(),
        String(batch || '2024-2028').trim(),
        numericCgpa,
        String(phone).trim(),
        String(personal_email || '').trim(),
        String(address || '').trim(),
        skillsArray,
        req.user!.studentId,
      ]
    );

    await logAudit(req.user!.id, req.user!.email, 'PROFILE_UPDATED', 'student', req.user!.studentId!, 'Updated academic/contact profile');
    res.json({ profile: { ...updated.rows[0], name: String(name).trim(), email: req.user!.email } });
  } catch (err) {
    console.error('Update profile error:', err);
    res.status(500).json({ error: 'Failed to update student profile.' });
  }
});

router.get('/dashboard', authenticate, requireRole('student'), async (req, res) => {
  try {
    const studentId = req.user!.studentId!;
    const [profileRes, appsRes, internshipRes, logsRes, docsRes, oppsRes, notifRes] = await Promise.all([
      pool.query(
        `SELECT u.name, u.email, s.* FROM students s JOIN users u ON u.id = s.user_id WHERE s.id = $1`,
        [studentId]
      ),
      pool.query(
        `SELECT a.*, o.title AS opportunity_title, o.mode, o.stipend, o.deadline, c.company_name
         FROM applications a
         JOIN opportunities o ON o.id = a.opportunity_id
         JOIN companies c ON c.id = o.company_id
         WHERE a.student_id = $1
         ORDER BY a.updated_at DESC`,
        [studentId]
      ),
      pool.query(
        `SELECT ir.*, c.company_name, c.location AS company_location
         FROM internship_records ir
         JOIN companies c ON c.id = ir.company_id
         WHERE ir.student_id = $1
         ORDER BY ir.created_at DESC
         LIMIT 1`,
        [studentId]
      ),
      pool.query(
        `SELECT al.* FROM attendance_logs al
         JOIN internship_records ir ON ir.id = al.internship_id
         WHERE ir.student_id = $1
         ORDER BY al.week_number DESC`,
        [studentId]
      ),
      pool.query(`SELECT * FROM documents WHERE student_id = $1 ORDER BY uploaded_at DESC`, [studentId]),
      pool.query(
        `SELECT o.*, c.company_name, c.location AS company_location
         FROM opportunities o
         JOIN companies c ON c.id = o.company_id
         WHERE o.approval_status = 'Approved' AND o.deadline >= CURRENT_DATE
         ORDER BY o.deadline ASC
         LIMIT 4`
      ),
      pool.query(
        `SELECT * FROM notifications
         WHERE (user_id = $1 OR (user_id IS NULL AND (target_role IS NULL OR target_role = 'student')))
         ORDER BY created_at DESC LIMIT 5`,
        [req.user!.id]
      ),
    ]);

    const applications = appsRes.rows;
    const totalHours = logsRes.rows.reduce((sum: number, l: { hours_logged: number }) => sum + l.hours_logged, 0);
    const approvedLogs = logsRes.rows.filter((l: { mentor_status: string }) => l.mentor_status === 'Approved').length;

    res.json({
      profile: profileRes.rows[0],
      stats: {
        totalApplications: applications.length,
        underReview: applications.filter((a: { status: string }) => ['Applied', 'Under Review'].includes(a.status)).length,
        shortlisted: applications.filter((a: { status: string }) => a.status === 'Shortlisted').length,
        selectedOffers: applications.filter((a: { status: string }) => a.status === 'Selected').length,
        totalHoursLogged: totalHours,
        approvedLogs,
        totalLogs: logsRes.rows.length,
        pendingDocs: docsRes.rows.filter((d: { status: string }) => d.status === 'Submitted').length,
      },
      activeInternship: internshipRes.rows[0] || null,
      recentApplications: applications.slice(0, 5),
      recommendedOpportunities: oppsRes.rows,
      notifications: notifRes.rows,
    });
  } catch (err) {
    console.error('Student dashboard error:', err);
    res.status(500).json({ error: 'Failed to load student dashboard.' });
  }
});

export default router;
