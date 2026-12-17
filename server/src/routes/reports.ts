import { Router } from 'express';
import { pool } from '../db/pool.js';
import { authenticate, requireRole } from '../middleware/auth.js';

const router = Router();

// REQ-29 & REQ-30: Filterable internship reports (branch, batch, company, status, date range) + CSV export
router.get('/', authenticate, requireRole('coordinator', 'admin'), async (req, res) => {
  try {
    const { branch = '', batch = '', company = '', status = '', startDate = '', endDate = '', format = 'json' } =
      req.query as Record<string, string>;

    const conditions: string[] = [];
    const params: unknown[] = [];

    if (branch && branch !== 'All') {
      params.push(branch);
      conditions.push(`s.branch = $${params.length}`);
    }
    if (batch && batch !== 'All') {
      params.push(batch);
      conditions.push(`s.batch = $${params.length}`);
    }
    if (company && company !== 'All') {
      params.push(company);
      conditions.push(`c.company_name = $${params.length}`);
    }
    if (status && status !== 'All') {
      params.push(status);
      conditions.push(`ir.status = $${params.length}`);
    }
    if (startDate) {
      params.push(startDate);
      conditions.push(`ir.start_date >= $${params.length}`);
    }
    if (endDate) {
      params.push(endDate);
      conditions.push(`ir.end_date <= $${params.length}`);
    }

    const whereClause = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
    const rowsRes = await pool.query(
      `SELECT ir.id, u.name AS student_name, s.roll_no, s.branch, s.batch, s.cgpa,
              c.company_name, ir.role_title, ir.start_date, ir.end_date, ir.status,
              ir.industry_mentor, ir.faculty_mentor,
              COALESCE((SELECT ROUND(AVG(e.score), 1) FROM evaluations e WHERE e.internship_id = ir.id), 0) AS avg_score
       FROM internship_records ir
       JOIN students s ON s.id = ir.student_id
       JOIN users u ON u.id = s.user_id
       JOIN companies c ON c.id = ir.company_id
       ${whereClause}
       ORDER BY ir.created_at DESC`,
      params
    );

    if (format === 'csv') {
      const headers = [
        'Record ID',
        'Student Name',
        'Roll No',
        'Branch',
        'Batch',
        'CGPA',
        'Company',
        'Role',
        'Start Date',
        'End Date',
        'Status',
        'Industry Mentor',
        'Faculty Mentor',
        'Avg Eval Score (/50)',
      ];
      const csvRows = rowsRes.rows.map((r) =>
        [
          r.id,
          r.student_name,
          r.roll_no,
          r.branch,
          r.batch,
          r.cgpa,
          r.company_name,
          r.role_title,
          new Date(r.start_date).toISOString().slice(0, 10),
          new Date(r.end_date).toISOString().slice(0, 10),
          r.status,
          r.industry_mentor,
          r.faculty_mentor,
          r.avg_score,
        ]
          .map((v) => `"${String(v ?? '').replace(/"/g, '""')}"`)
          .join(',')
      );
      const csvContent = [headers.join(','), ...csvRows].join('\n');
      res.setHeader('Content-Type', 'text/csv');
      res.setHeader('Content-Disposition', 'attachment; filename="internhub-report.csv"');
      res.send(csvContent);
      return;
    }

    const [summaryRes, filterOptionsRes] = await Promise.all([
      pool.query(`
        SELECT
          (SELECT COUNT(*)::int FROM students) AS total_students,
          (SELECT COUNT(*)::int FROM companies WHERE is_approved = true) AS approved_companies,
          (SELECT COUNT(*)::int FROM opportunities WHERE approval_status = 'Approved') AS active_opportunities,
          (SELECT COUNT(*)::int FROM opportunities WHERE approval_status = 'Pending') AS pending_opportunities,
          (SELECT COUNT(*)::int FROM applications) AS total_applications,
          (SELECT COUNT(*)::int FROM internship_records) AS total_internships,
          (SELECT COUNT(*)::int FROM documents WHERE status = 'Submitted') AS pending_documents
      `),
      pool.query(`
        SELECT
          ARRAY(SELECT DISTINCT branch FROM students ORDER BY branch) AS branches,
          ARRAY(SELECT DISTINCT batch FROM students ORDER BY batch) AS batches,
          ARRAY(SELECT DISTINCT company_name FROM companies ORDER BY company_name) AS companies
      `),
    ]);

    res.json({
      records: rowsRes.rows,
      summary: summaryRes.rows[0],
      filterOptions: filterOptionsRes.rows[0],
    });
  } catch (err) {
    console.error('Reports error:', err);
    res.status(500).json({ error: 'Failed to generate internship report.' });
  }
});

export default router;
