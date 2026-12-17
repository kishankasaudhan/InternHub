import { Router } from 'express';
import { pool } from '../db/pool.js';
import { authenticate, requireRole, logAudit, createNotification } from '../middleware/auth.js';

const router = Router();

router.get('/', authenticate, async (req, res) => {
  try {
    const { search = '', mode = '', domain = '', status = '' } = req.query as Record<string, string>;
    const conditions: string[] = [];
    const params: unknown[] = [];

    if (req.user!.role === 'student') {
      conditions.push(`o.approval_status = 'Approved'`);
    } else if (req.user!.role === 'company') {
      params.push(req.user!.companyId);
      conditions.push(`o.company_id = $${params.length}`);
    } else if (status) {
      params.push(status);
      conditions.push(`o.approval_status = $${params.length}`);
    }

    if (mode && mode !== 'All') {
      params.push(mode);
      conditions.push(`o.mode = $${params.length}`);
    }

    if (domain && domain !== 'All') {
      params.push(domain);
      conditions.push(`o.domain = $${params.length}`);
    }

    if (search.trim()) {
      params.push(`%${search.trim()}%`);
      conditions.push(
        `(o.title ILIKE $${params.length} OR c.company_name ILIKE $${params.length} OR o.description ILIKE $${params.length} OR array_to_string(o.skills_required, ' ') ILIKE $${params.length})`
      );
    }

    const whereClause = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
    const result = await pool.query(
      `SELECT o.*, c.company_name, c.industry, c.location AS company_location,
              (SELECT COUNT(*)::int FROM applications a WHERE a.opportunity_id = o.id) AS applicant_count
       FROM opportunities o
       JOIN companies c ON c.id = o.company_id
       ${whereClause}
       ORDER BY o.created_at DESC`,
      params
    );

    // If student, attach eligibility and whether already applied
    if (req.user!.role === 'student' && req.user!.studentId) {
      const [stRes, appsRes] = await Promise.all([
        pool.query('SELECT branch, cgpa FROM students WHERE id = $1', [req.user!.studentId]),
        pool.query('SELECT opportunity_id, status FROM applications WHERE student_id = $1', [req.user!.studentId]),
      ]);
      const student = stRes.rows[0];
      const appliedMap = new Map<number, string>(
        appsRes.rows.map((r: { opportunity_id: number; status: string }) => [r.opportunity_id, r.status])
      );
      const today = new Date().toISOString().slice(0, 10);

      const enriched = result.rows.map((opp) => {
        const branchOk =
          !opp.eligible_branches?.length || opp.eligible_branches.includes(student.branch);
        const cgpaOk = Number(student.cgpa) >= Number(opp.min_cgpa);
        const deadlineStr = new Date(opp.deadline).toISOString().slice(0, 10);
        const isExpired = deadlineStr < today;
        return {
          ...opp,
          is_eligible: branchOk && cgpaOk,
          is_expired: isExpired,
          already_applied: appliedMap.has(opp.id),
          application_status: appliedMap.get(opp.id) || null,
        };
      });
      res.json({ opportunities: enriched });
      return;
    }

    res.json({ opportunities: result.rows });
  } catch (err) {
    console.error('List opportunities error:', err);
    res.status(500).json({ error: 'Failed to load internship opportunities.' });
  }
});

router.post('/', authenticate, requireRole('company', 'coordinator'), async (req, res) => {
  try {
    const {
      companyId,
      title,
      domain,
      description,
      mode,
      duration,
      stipend,
      location,
      skillsRequired,
      eligibleBranches,
      minCgpa,
      deadline,
    } = req.body;

    const targetCompanyId = req.user!.role === 'company' ? req.user!.companyId : Number(companyId);

    if (!targetCompanyId || !title || !description || !mode || !duration || !location || !deadline) {
      res.status(400).json({
        error: 'Title, description, mode, duration, location, company, and deadline are required.',
      });
      return;
    }

    const skillsArr = Array.isArray(skillsRequired)
      ? skillsRequired
      : String(skillsRequired || '')
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean);

    const branchesArr = Array.isArray(eligibleBranches)
      ? eligibleBranches
      : String(eligibleBranches || 'Computer Science & Engineering')
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean);

    const approvalStatus = req.user!.role === 'coordinator' ? 'Approved' : 'Pending';
    const approvedBy = req.user!.role === 'coordinator' ? req.user!.id : null;

    const result = await pool.query(
      `INSERT INTO opportunities (
        company_id, title, domain, description, mode, duration, stipend, location,
        skills_required, eligible_branches, min_cgpa, deadline, approval_status, approved_by
      ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14)
      RETURNING *`,
      [
        targetCompanyId,
        String(title).trim(),
        String(domain || 'Software Engineering').trim(),
        String(description).trim(),
        mode,
        String(duration).trim(),
        String(stipend || 'Unpaid').trim(),
        String(location).trim(),
        skillsArr,
        branchesArr,
        Number(minCgpa || 0),
        deadline,
        approvalStatus,
        approvedBy,
      ]
    );

    const opp = result.rows[0];
    await logAudit(
      req.user!.id,
      req.user!.email,
      'OPPORTUNITY_CREATED',
      'opportunity',
      opp.id,
      `Created "${opp.title}" (${approvalStatus})`
    );

    if (approvalStatus === 'Pending') {
      await createNotification(
        null,
        'New Opportunity Pending Approval',
        `A new opportunity "${opp.title}" requires coordinator review.`,
        'warning',
        'coordinator'
      );
    }

    res.status(201).json({ opportunity: opp });
  } catch (err) {
    console.error('Create opportunity error:', err);
    res.status(500).json({ error: 'Failed to create internship opportunity.' });
  }
});

router.patch('/:id/status', authenticate, requireRole('coordinator', 'company', 'admin'), async (req, res) => {
  try {
    const oppId = Number(req.params.id);
    const { approvalStatus } = req.body as { approvalStatus?: string };
    const allowed = ['Approved', 'Rejected', 'Closed'];
    if (!approvalStatus || !allowed.includes(approvalStatus)) {
      res.status(400).json({ error: 'Invalid status. Use Approved, Rejected, or Closed.' });
      return;
    }

    if (req.user!.role === 'company' && approvalStatus !== 'Closed') {
      res.status(403).json({ error: 'Companies can only close their own opportunities.' });
      return;
    }

    const oppCheck = await pool.query('SELECT * FROM opportunities WHERE id = $1', [oppId]);
    if (oppCheck.rows.length === 0) {
      res.status(404).json({ error: 'Opportunity not found.' });
      return;
    }
    if (req.user!.role === 'company' && oppCheck.rows[0].company_id !== req.user!.companyId) {
      res.status(403).json({ error: 'You can only update your own company opportunities.' });
      return;
    }

    const updated = await pool.query(
      `UPDATE opportunities
       SET approval_status = $1, approved_by = CASE WHEN $1 = 'Approved' THEN $2 ELSE approved_by END
       WHERE id = $3
       RETURNING *`,
      [approvalStatus, req.user!.id, oppId]
    );

    await logAudit(
      req.user!.id,
      req.user!.email,
      `OPPORTUNITY_${approvalStatus.toUpperCase()}`,
      'opportunity',
      oppId,
      `Opportunity "${oppCheck.rows[0].title}" marked ${approvalStatus}`
    );

    if (approvalStatus === 'Approved') {
      await createNotification(
        null,
        'New Internship Opportunity Published',
        `"${oppCheck.rows[0].title}" is now open for eligible student applications.`,
        'info',
        'student'
      );
    }

    res.json({ opportunity: updated.rows[0] });
  } catch (err) {
    console.error('Update opportunity status error:', err);
    res.status(500).json({ error: 'Failed to update opportunity status.' });
  }
});

export default router;
