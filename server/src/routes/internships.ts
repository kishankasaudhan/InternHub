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
      conditions.push(`ir.student_id = $${params.length}`);
    } else if (req.user!.role === 'company') {
      params.push(req.user!.companyId);
      conditions.push(`ir.company_id = $${params.length}`);
    }

    const whereClause = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
    const result = await pool.query(
      `SELECT ir.*,
              c.company_name, c.location AS company_location,
              u.name AS student_name, u.email AS student_email,
              s.roll_no, s.branch, s.batch,
              (SELECT COUNT(*)::int FROM attendance_logs al WHERE al.internship_id = ir.id) AS total_logs,
              (SELECT COALESCE(SUM(al.hours_logged), 0)::int FROM attendance_logs al WHERE al.internship_id = ir.id) AS total_hours,
              (SELECT COUNT(*)::int FROM attendance_logs al WHERE al.internship_id = ir.id AND al.mentor_status = 'Approved') AS approved_logs
       FROM internship_records ir
       JOIN companies c ON c.id = ir.company_id
       JOIN students s ON s.id = ir.student_id
       JOIN users u ON u.id = s.user_id
       ${whereClause}
       ORDER BY ir.created_at DESC`,
      params
    );

    res.json({ internships: result.rows });
  } catch (err) {
    console.error('List internships error:', err);
    res.status(500).json({ error: 'Failed to load internship records.' });
  }
});

router.patch('/:id/status', authenticate, requireRole('coordinator', 'company', 'admin', 'student'), async (req, res) => {
  try {
    const id = Number(req.params.id);
    const { status, milestones } = req.body as { status?: string; milestones?: unknown };

    const existing = await pool.query(
      `SELECT ir.*, s.user_id AS student_user_id FROM internship_records ir
       JOIN students s ON s.id = ir.student_id WHERE ir.id = $1`,
      [id]
    );
    if (existing.rows.length === 0) {
      res.status(404).json({ error: 'Internship record not found.' });
      return;
    }

    const rec = existing.rows[0];
    if (req.user!.role === 'student' && rec.student_id !== req.user!.studentId) {
      res.status(403).json({ error: 'Access denied.' });
      return;
    }
    if (req.user!.role === 'company' && rec.company_id !== req.user!.companyId) {
      res.status(403).json({ error: 'Access denied.' });
      return;
    }

    const allowed = ['Joined', 'Ongoing', 'Completed', 'Terminated'];
    if (status && !allowed.includes(status)) {
      res.status(400).json({ error: 'Invalid internship status.' });
      return;
    }

    if (req.user!.role === 'student' && status && !['Joined', 'Ongoing'].includes(status)) {
      res.status(403).json({ error: 'Students can only confirm joining or ongoing status.' });
      return;
    }

    const updated = await pool.query(
      `UPDATE internship_records
       SET status = COALESCE($1, status),
           milestones_json = COALESCE($2::jsonb, milestones_json)
       WHERE id = $3
       RETURNING *`,
      [status || null, milestones ? JSON.stringify(milestones) : null, id]
    );

    await logAudit(
      req.user!.id,
      req.user!.email,
      'INTERNSHIP_UPDATED',
      'internship',
      id,
      `Status: ${status || rec.status}`
    );

    if (status) {
      await createNotification(
        rec.student_user_id,
        `Internship Status Updated: ${status}`,
        `Your internship record for ${rec.role_title} is now marked "${status}".`,
        status === 'Terminated' ? 'warning' : 'success',
        'student'
      );
    }

    res.json({ internship: updated.rows[0] });
  } catch (err) {
    console.error('Update internship error:', err);
    res.status(500).json({ error: 'Failed to update internship record.' });
  }
});

router.get('/:id/logs', authenticate, async (req, res) => {
  try {
    const internshipId = Number(req.params.id);
    const result = await pool.query(
      'SELECT * FROM attendance_logs WHERE internship_id = $1 ORDER BY week_number DESC',
      [internshipId]
    );
    res.json({ logs: result.rows });
  } catch (err) {
    console.error('List attendance logs error:', err);
    res.status(500).json({ error: 'Failed to load weekly progress logs.' });
  }
});

router.post('/:id/logs', authenticate, requireRole('student', 'company', 'coordinator'), async (req, res) => {
  try {
    const internshipId = Number(req.params.id);
    const { weekNumber, deliverable, hoursLogged, daysPresent } = req.body;

    if (!weekNumber || !deliverable || hoursLogged === undefined) {
      res.status(400).json({ error: 'Week number, deliverable, and hours logged are required.' });
      return;
    }

    const hours = Number(hoursLogged);
    const days = Number(daysPresent ?? 5);
    if (Number.isNaN(hours) || hours < 0 || hours > 80) {
      res.status(400).json({ error: 'Hours logged must be between 0 and 80.' });
      return;
    }
    if (Number.isNaN(days) || days < 0 || days > 7) {
      res.status(400).json({ error: 'Days present must be between 0 and 7.' });
      return;
    }

    const result = await pool.query(
      `INSERT INTO attendance_logs (internship_id, week_number, deliverable, hours_logged, days_present, mentor_status)
       VALUES ($1, $2, $3, $4, $5, 'Pending')
       RETURNING *`,
      [internshipId, Number(weekNumber), String(deliverable).trim(), hours, days]
    );

    await logAudit(
      req.user!.id,
      req.user!.email,
      'WEEKLY_LOG_SUBMITTED',
      'attendance_log',
      result.rows[0].id,
      `Week ${weekNumber} (${hours} hrs)`
    );

    res.status(201).json({ log: result.rows[0] });
  } catch (err) {
    console.error('Create attendance log error:', err);
    res.status(500).json({ error: 'Failed to submit weekly progress log.' });
  }
});

router.patch('/logs/:logId/review', authenticate, requireRole('coordinator', 'company'), async (req, res) => {
  try {
    const logId = Number(req.params.logId);
    const { mentorStatus, mentorRemarks } = req.body as { mentorStatus?: string; mentorRemarks?: string };
    if (!mentorStatus || !['Approved', 'Rejected'].includes(mentorStatus)) {
      res.status(400).json({ error: 'Status must be Approved or Rejected.' });
      return;
    }

    const updated = await pool.query(
      `UPDATE attendance_logs
       SET mentor_status = $1, mentor_remarks = $2
       WHERE id = $3
       RETURNING *`,
      [mentorStatus, String(mentorRemarks || '').trim(), logId]
    );

    if (updated.rows.length === 0) {
      res.status(404).json({ error: 'Progress log not found.' });
      return;
    }

    await logAudit(
      req.user!.id,
      req.user!.email,
      'WEEKLY_LOG_REVIEWED',
      'attendance_log',
      logId,
      `Marked ${mentorStatus}`
    );

    res.json({ log: updated.rows[0] });
  } catch (err) {
    console.error('Review log error:', err);
    res.status(500).json({ error: 'Failed to review weekly log.' });
  }
});

export default router;
