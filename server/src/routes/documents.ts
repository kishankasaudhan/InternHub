import { Router } from 'express';
import { pool } from '../db/pool.js';
import { authenticate, requireRole, logAudit, createNotification } from '../middleware/auth.js';
import { uploadDocument } from '../middleware/upload.js';

const router = Router();

router.get('/', authenticate, async (req, res) => {
  try {
    const conditions: string[] = [];
    const params: unknown[] = [];

    if (req.user!.role === 'student') {
      params.push(req.user!.studentId);
      conditions.push(`d.student_id = $${params.length}`);
    } else if (req.user!.role === 'company') {
      params.push(req.user!.companyId);
      conditions.push(`ir.company_id = $${params.length}`);
    }

    const whereClause = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
    const result = await pool.query(
      `SELECT d.*,
              u.name AS student_name, s.roll_no, s.branch,
              ir.role_title, c.company_name
       FROM documents d
       JOIN students s ON s.id = d.student_id
       JOIN users u ON u.id = s.user_id
       LEFT JOIN internship_records ir ON ir.id = d.internship_id
       LEFT JOIN companies c ON c.id = ir.company_id
       ${whereClause}
       ORDER BY d.uploaded_at DESC`,
      params
    );

    res.json({ documents: result.rows });
  } catch (err) {
    console.error('List documents error:', err);
    res.status(500).json({ error: 'Failed to load documents.' });
  }
});

router.post('/', authenticate, requireRole('student'), (req, res) => {
  uploadDocument.single('file')(req, res, async (uploadErr) => {
    if (uploadErr) {
      res.status(400).json({ error: uploadErr.message || 'File upload validation failed.' });
      return;
    }

    try {
      if (!req.file) {
        res.status(400).json({ error: 'Please select a file to upload (PDF, DOC, DOCX, PNG, or JPG).' });
        return;
      }

      const { title, category, internshipId } = req.body as {
        title?: string;
        category?: string;
        internshipId?: string;
      };

      const allowedCategories = [
        'Offer Letter',
        'Joining Report',
        'NOC',
        'Resume',
        'Progress Report',
        'Final Report',
        'Certificate',
      ];
      if (!category || !allowedCategories.includes(category)) {
        res.status(400).json({ error: 'Valid document category is required.' });
        return;
      }

      const studentId = req.user!.studentId!;
      const fileUrl = `/uploads/${req.file.filename}`;
      const docTitle = String(title || req.file.originalname).trim();

      const insertRes = await pool.query(
        `INSERT INTO documents (
          student_id, internship_id, title, category, file_name, file_path, file_size, status
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, 'Submitted')
        RETURNING *`,
        [
          studentId,
          internshipId ? Number(internshipId) : null,
          docTitle,
          category,
          req.file.originalname,
          fileUrl,
          req.file.size,
        ]
      );

      // If category is Resume, also update student's resume filename/path
      if (category === 'Resume') {
        await pool.query(
          'UPDATE students SET resume_filename = $1, resume_path = $2 WHERE id = $3',
          [req.file.originalname, fileUrl, studentId]
        );
      }

      await logAudit(
        req.user!.id,
        req.user!.email,
        'DOCUMENT_UPLOADED',
        'document',
        insertRes.rows[0].id,
        `Uploaded ${category}: ${req.file.originalname}`
      );

      await createNotification(
        null,
        `Document Submitted for Review: ${category}`,
        `${req.user!.name} uploaded "${docTitle}" (${req.file.originalname}).`,
        'info',
        'coordinator'
      );

      res.status(201).json({ document: insertRes.rows[0] });
    } catch (err) {
      console.error('Save document error:', err);
      res.status(500).json({ error: 'Failed to save uploaded document.' });
    }
  });
});

router.patch('/:id/review', authenticate, requireRole('coordinator', 'admin'), async (req, res) => {
  try {
    const docId = Number(req.params.id);
    const { status, reviewerComments } = req.body as { status?: string; reviewerComments?: string };

    if (!status || !['Approved', 'Rejected'].includes(status)) {
      res.status(400).json({ error: 'Status must be Approved or Rejected.' });
      return;
    }

    const docRes = await pool.query(
      `SELECT d.*, s.user_id AS student_user_id FROM documents d
       JOIN students s ON s.id = d.student_id WHERE d.id = $1`,
      [docId]
    );
    if (docRes.rows.length === 0) {
      res.status(404).json({ error: 'Document not found.' });
      return;
    }

    const doc = docRes.rows[0];
    const updated = await pool.query(
      `UPDATE documents
       SET status = $1, reviewer_comments = $2, reviewed_by = $3
       WHERE id = $4
       RETURNING *`,
      [status, String(reviewerComments || '').trim(), req.user!.id, docId]
    );

    await logAudit(
      req.user!.id,
      req.user!.email,
      `DOCUMENT_${status.toUpperCase()}`,
      'document',
      docId,
      `${doc.category} (${doc.file_name}) -> ${status}`
    );

    await createNotification(
      doc.student_user_id,
      `Document ${status}: ${doc.title}`,
      reviewerComments
        ? `Coordinator marked "${doc.title}" as ${status}: ${reviewerComments}`
        : `Your document "${doc.title}" has been ${status}.`,
      status === 'Approved' ? 'success' : 'warning',
      'student'
    );

    res.json({ document: updated.rows[0] });
  } catch (err) {
    console.error('Review document error:', err);
    res.status(500).json({ error: 'Failed to review document.' });
  }
});

export default router;
