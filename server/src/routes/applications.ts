import { Router } from 'express';
import { pool } from '../db/pool.js';
import { authenticate, requireRole, logAudit, createNotification } from '../middleware/auth.js';

const router = Router();

router.get('/', authenticate, async (req, res) => {
  try {
    const conditions: string[] = [];
    const params: unknown[] = [];

    if (req.user!.role === 'student') {
      params.push(req.user!.studentId);
      conditions.push(`a.student_id = $${params.length}`);
    } else if (req.user!.role === 'company') {
      params.push(req.user!.companyId);
      conditions.push(`o.company_id = $${params.length}`);
    }

    const whereClause = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
    const result = await pool.query(
      `SELECT a.*,
              o.title AS opportunity_title, o.mode, o.stipend, o.duration, o.deadline,
              c.company_name, c.id AS company_id,
              u.name AS student_name, u.email AS student_email,
              s.roll_no, s.branch, s.year, s.cgpa, s.skills
       FROM applications a
       JOIN opportunities o ON o.id = a.opportunity_id
       JOIN companies c ON c.id = o.company_id
       JOIN students s ON s.id = a.student_id
       JOIN users u ON u.id = s.user_id
       ${whereClause}
       ORDER BY a.updated_at DESC`,
      params
    );

    res.json({ applications: result.rows });
  } catch (err) {
    console.error('List applications error:', err);
    res.status(500).json({ error: 'Failed to load applications.' });
  }
});

router.get('/:id/history', authenticate, async (req, res) => {
  try {
    const appId = Number(req.params.id);
    const result = await pool.query(
      `SELECT ah.*, u.name AS changed_by_name, u.role AS changed_by_role
       FROM application_history ah
       LEFT JOIN users u ON u.id = ah.changed_by
       WHERE ah.application_id = $1
       ORDER BY ah.changed_at ASC`,
      [appId]
    );
    res.json({ history: result.rows });
  } catch (err) {
    console.error('Application history error:', err);
    res.status(500).json({ error: 'Failed to load application history.' });
  }
});

// REQ-12, REQ-13, REQ-14: Eligibility, Deadline & Duplicate checks
router.post('/', authenticate, requireRole('student'), async (req, res) => {
  const client = await pool.connect();
  try {
    const { opportunityId, coverNote } = req.body as { opportunityId?: number; coverNote?: string };
    if (!opportunityId) {
      res.status(400).json({ error: 'opportunityId is required.' });
      return;
    }

    const studentId = req.user!.studentId!;
    const [stRes, oppRes, dupRes] = await Promise.all([
      client.query('SELECT * FROM students WHERE id = $1', [studentId]),
      client.query(
        `SELECT o.*, c.company_name, c.user_id AS company_user_id
         FROM opportunities o JOIN companies c ON c.id = o.company_id
         WHERE o.id = $1`,
        [opportunityId]
      ),
      client.query('SELECT id FROM applications WHERE student_id = $1 AND opportunity_id = $2', [
        studentId,
        opportunityId,
      ]),
    ]);

    if (oppRes.rows.length === 0) {
      res.status(404).json({ error: 'Internship opportunity not found.' });
      return;
    }

    const student = stRes.rows[0];
    const opp = oppRes.rows[0];

    // Check 1: Approved status
    if (opp.approval_status !== 'Approved') {
      res.status(400).json({ error: 'This opportunity is not open for applications.' });
      return;
    }

    // Check 2: Deadline check (REQ-12)
    const today = new Date().toISOString().slice(0, 10);
    const deadlineStr = new Date(opp.deadline).toISOString().slice(0, 10);
    if (deadlineStr < today) {
      res.status(400).json({ error: 'Application deadline has expired for this opportunity.' });
      return;
    }

    // Check 3: Duplicate check (REQ-14)
    if (dupRes.rows.length > 0) {
      res.status(409).json({ error: 'You have already applied to this internship opportunity.' });
      return;
    }

    // Check 4: Eligibility check (REQ-13)
    if (Number(student.cgpa) < Number(opp.min_cgpa)) {
      res.status(400).json({
        error: `Minimum CGPA required is ${opp.min_cgpa} (your CGPA: ${student.cgpa}).`,
      });
      return;
    }

    if (opp.eligible_branches?.length > 0 && !opp.eligible_branches.includes(student.branch)) {
      res.status(400).json({
        error: `Your branch (${student.branch}) is not listed in eligible branches (${opp.eligible_branches.join(', ')}).`,
      });
      return;
    }

    await client.query('BEGIN');
    const appCode = `APP-2026-${Math.floor(200 + Math.random() * 799)}`;
    const insertRes = await client.query(
      `INSERT INTO applications (app_code, student_id, opportunity_id, cover_note, status, current_stage)
       VALUES ($1, $2, $3, $4, 'Applied', 'Application Submitted')
       RETURNING *`,
      [appCode, studentId, opportunityId, String(coverNote || '').trim()]
    );
    const app = insertRes.rows[0];

    await client.query(
      `INSERT INTO application_history (application_id, old_status, new_status, changed_by, note)
       VALUES ($1, NULL, 'Applied', $2, 'Student submitted online application')`,
      [app.id, req.user!.id]
    );
    await client.query('COMMIT');

    await logAudit(
      req.user!.id,
      req.user!.email,
      'APPLICATION_SUBMITTED',
      'application',
      app.id,
      `Applied for "${opp.title}" at ${opp.company_name}`
    );

    await createNotification(
      opp.company_user_id,
      'New Student Application Received',
      `${req.user!.name} applied for ${opp.title} (${app.app_code}).`,
      'info',
      'company'
    );

    res.status(201).json({ application: app });
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('Submit application error:', err);
    res.status(500).json({ error: 'Failed to submit application.' });
  } finally {
    client.release();
  }
});

// REQ-15, REQ-16, REQ-17 & Sequence Diagram: Selecting student auto-creates InternshipRecord
router.patch('/:id/status', authenticate, requireRole('coordinator', 'company', 'admin'), async (req, res) => {
  const client = await pool.connect();
  try {
    const appId = Number(req.params.id);
    const { status, currentStage, reviewerNotes } = req.body as {
      status?: string;
      currentStage?: string;
      reviewerNotes?: string;
    };

    const allowed = ['Under Review', 'Shortlisted', 'Selected', 'Rejected'];
    if (!status || !allowed.includes(status)) {
      res.status(400).json({ error: `Invalid status. Allowed: ${allowed.join(', ')}` });
      return;
    }

    const appRes = await client.query(
      `SELECT a.*, o.title AS opp_title, o.company_id, o.duration,
              c.company_name, c.contact_person,
              s.user_id AS student_user_id, s.faculty_mentor, u.name AS student_name
       FROM applications a
       JOIN opportunities o ON o.id = a.opportunity_id
       JOIN companies c ON c.id = o.company_id
       JOIN students s ON s.id = a.student_id
       JOIN users u ON u.id = s.user_id
       WHERE a.id = $1`,
      [appId]
    );

    if (appRes.rows.length === 0) {
      res.status(404).json({ error: 'Application not found.' });
      return;
    }

    const app = appRes.rows[0];
    if (req.user!.role === 'company' && app.company_id !== req.user!.companyId) {
      res.status(403).json({ error: 'You can only review applications for your own company.' });
      return;
    }

    await client.query('BEGIN');
    const stageText =
      currentStage ||
      (status === 'Selected'
        ? 'Offer Issued & Internship Active'
        : status === 'Shortlisted'
        ? 'Shortlisted for Interview'
        : status === 'Rejected'
        ? 'Application Closed'
        : 'Coordinator / HR Review');

    const updated = await client.query(
      `UPDATE applications
       SET status = $1, current_stage = $2, reviewer_notes = $3, updated_at = NOW()
       WHERE id = $4
       RETURNING *`,
      [status, stageText, String(reviewerNotes ?? app.reviewer_notes), appId]
    );

    await client.query(
      `INSERT INTO application_history (application_id, old_status, new_status, changed_by, note)
       VALUES ($1, $2, $3, $4, $5)`,
      [appId, app.status, status, req.user!.id, String(reviewerNotes || stageText)]
    );

    let createdInternship = null;
    if (status === 'Selected') {
      const existingInternship = await client.query(
        'SELECT id FROM internship_records WHERE application_id = $1',
        [appId]
      );
      if (existingInternship.rows.length === 0) {
        const startDate = new Date();
        const endDate = new Date();
        endDate.setMonth(endDate.getMonth() + 6);

        const defaultMilestones = JSON.stringify([
          { title: 'Onboarding & Joining Report', dueDate: startDate.toISOString().slice(0, 10), status: 'Upcoming' },
          { title: 'Mid-Term Faculty Review', dueDate: endDate.toISOString().slice(0, 10), status: 'Pending' },
          { title: 'Final Project Report & Evaluation', dueDate: endDate.toISOString().slice(0, 10), status: 'Pending' },
        ]);

        const irRes = await client.query(
          `INSERT INTO internship_records (
            student_id, company_id, opportunity_id, application_id, role_title,
            start_date, end_date, status, industry_mentor, faculty_mentor, milestones_json
          ) VALUES ($1,$2,$3,$4,$5,$6,$7,'Joined',$8,$9,$10::jsonb)
          RETURNING *`,
          [
            app.student_id,
            app.company_id,
            app.opportunity_id,
            appId,
            app.opp_title,
            startDate.toISOString().slice(0, 10),
            endDate.toISOString().slice(0, 10),
            app.contact_person || 'Industry Supervisor',
            app.faculty_mentor || 'Dr. Neha Sharma',
            defaultMilestones,
          ]
        );
        createdInternship = irRes.rows[0];
      }
    }

    await client.query('COMMIT');

    await logAudit(
      req.user!.id,
      req.user!.email,
      'APPLICATION_STATUS_UPDATED',
      'application',
      appId,
      `${app.app_code} (${app.student_name}): ${app.status} -> ${status}`
    );

    await createNotification(
      app.student_user_id,
      `Application ${status}: ${app.opp_title}`,
      `Your application ${app.app_code} at ${app.company_name} is now "${status}".`,
      status === 'Rejected' ? 'warning' : 'success',
      'student'
    );

    res.json({ application: updated.rows[0], createdInternship });
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('Update application status error:', err);
    res.status(500).json({ error: 'Failed to update application status.' });
  } finally {
    client.release();
  }
});

export default router;
