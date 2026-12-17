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
      `SELECT e.*,
              u_eval.name AS evaluator_name,
              ir.role_title, ir.student_id,
              u_stu.name AS student_name, s.roll_no,
              c.company_name
       FROM evaluations e
       JOIN users u_eval ON u_eval.id = e.evaluator_id
       JOIN internship_records ir ON ir.id = e.internship_id
       JOIN students s ON s.id = ir.student_id
       JOIN users u_stu ON u_stu.id = s.user_id
       JOIN companies c ON c.id = ir.company_id
       ${whereClause}
       ORDER BY e.submitted_at DESC`,
      params
    );

    res.json({ evaluations: result.rows });
  } catch (err) {
    console.error('List evaluations error:', err);
    res.status(500).json({ error: 'Failed to load evaluations.' });
  }
});

router.post('/', authenticate, requireRole('company', 'coordinator'), async (req, res) => {
  try {
    const { internshipId, score, grade, feedback } = req.body as {
      internshipId?: number;
      score?: number;
      grade?: string;
      feedback?: string;
    };

    if (!internshipId || score === undefined || !feedback) {
      res.status(400).json({ error: 'internshipId, score (0-50), and feedback are required.' });
      return;
    }

    const numScore = Number(score);
    if (Number.isNaN(numScore) || numScore < 0 || numScore > 50) {
      res.status(400).json({ error: 'Evaluation score must be between 0 and 50.' });
      return;
    }

    const irRes = await pool.query(
      `SELECT ir.*, s.user_id AS student_user_id FROM internship_records ir
       JOIN students s ON s.id = ir.student_id WHERE ir.id = $1`,
      [internshipId]
    );
    if (irRes.rows.length === 0) {
      res.status(404).json({ error: 'Internship record not found.' });
      return;
    }

    const ir = irRes.rows[0];
    if (req.user!.role === 'company' && ir.company_id !== req.user!.companyId) {
      res.status(403).json({ error: 'You can only evaluate interns placed at your company.' });
      return;
    }

    const evaluatorType = req.user!.role === 'company' ? 'company' : 'faculty';
    const computedGrade =
      grade ||
      (numScore >= 45 ? 'A+' : numScore >= 40 ? 'A' : numScore >= 35 ? 'B+' : numScore >= 30 ? 'B' : 'C');

    const result = await pool.query(
      `INSERT INTO evaluations (internship_id, evaluator_id, evaluator_type, score, max_score, grade, feedback)
       VALUES ($1, $2, $3, $4, 50, $5, $6)
       ON CONFLICT (internship_id, evaluator_type)
       DO UPDATE SET evaluator_id = EXCLUDED.evaluator_id, score = EXCLUDED.score, grade = EXCLUDED.grade, feedback = EXCLUDED.feedback, submitted_at = NOW()
       RETURNING *`,
      [internshipId, req.user!.id, evaluatorType, numScore, computedGrade, String(feedback).trim()]
    );

    await logAudit(
      req.user!.id,
      req.user!.email,
      'EVALUATION_SUBMITTED',
      'evaluation',
      result.rows[0].id,
      `${evaluatorType} evaluation: ${numScore}/50 (${computedGrade})`
    );

    await createNotification(
      ir.student_user_id,
      `New ${evaluatorType === 'company' ? 'Industry Mentor' : 'Faculty'} Evaluation`,
      `Evaluation submitted for ${ir.role_title}: Score ${numScore}/50 (Grade ${computedGrade}).`,
      'success',
      'student'
    );

    res.status(201).json({ evaluation: result.rows[0] });
  } catch (err) {
    console.error('Submit evaluation error:', err);
    res.status(500).json({ error: 'Failed to submit evaluation.' });
  }
});

export default router;
