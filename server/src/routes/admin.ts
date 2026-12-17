import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { pool } from '../db/pool.js';
import { authenticate, requireRole, logAudit } from '../middleware/auth.js';

const router = Router();

router.get('/users', authenticate, requireRole('admin', 'coordinator'), async (_req, res) => {
  try {
    const result = await pool.query(
      `SELECT u.id, u.name, u.email, u.role, u.is_active, u.created_at,
              s.roll_no, s.branch, s.cgpa,
              c.company_name, c.is_approved AS company_approved,
              fc.department AS faculty_department
       FROM users u
       LEFT JOIN students s ON s.user_id = u.id
       LEFT JOIN companies c ON c.user_id = u.id
       LEFT JOIN faculty_coordinators fc ON fc.user_id = u.id
       ORDER BY u.created_at DESC`
    );
    res.json({ users: result.rows });
  } catch (err) {
    console.error('List users error:', err);
    res.status(500).json({ error: 'Failed to load users.' });
  }
});

router.post('/users', authenticate, requireRole('admin'), async (req, res) => {
  const client = await pool.connect();
  try {
    const { name, email, password, role, branch, rollNo, companyName, location, department } = req.body;
    if (!name || !email || !password || !role) {
      res.status(400).json({ error: 'Name, email, password, and role are required.' });
      return;
    }

    const validRoles = ['student', 'coordinator', 'company', 'admin'];
    if (!validRoles.includes(role)) {
      res.status(400).json({ error: 'Invalid role.' });
      return;
    }

    await client.query('BEGIN');
    const hash = await bcrypt.hash(String(password), 10);
    const userRes = await client.query(
      `INSERT INTO users (name, email, password_hash, role, is_active)
       VALUES ($1, $2, $3, $4, true) RETURNING id, name, email, role, is_active, created_at`,
      [String(name).trim(), String(email).trim().toLowerCase(), hash, role]
    );
    const newUser = userRes.rows[0];

    if (role === 'student') {
      await client.query(
        `INSERT INTO students (user_id, roll_no, branch, year, cgpa)
         VALUES ($1, $2, $3, 3, 7.5)`,
        [newUser.id, rollNo || `20240110020${Math.floor(1000 + Math.random() * 9000)}`, branch || 'Computer Science & Engineering']
      );
    } else if (role === 'coordinator') {
      await client.query(
        `INSERT INTO faculty_coordinators (user_id, faculty_code, department)
         VALUES ($1, $2, $3)`,
        [newUser.id, `FAC-${newUser.id}`, department || 'Computer Science & Engineering']
      );
    } else if (role === 'company') {
      await client.query(
        `INSERT INTO companies (user_id, company_name, location, contact_person, is_approved)
         VALUES ($1, $2, $3, $4, true)`,
        [newUser.id, companyName || name, location || 'Remote', name]
      );
    }

    await client.query('COMMIT');
    await logAudit(req.user!.id, req.user!.email, 'ADMIN_CREATED_USER', 'user', newUser.id, `Created ${role}: ${newUser.email}`);
    res.status(201).json({ user: newUser });
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('Create user error:', err);
    res.status(500).json({ error: 'Failed to create user (email or roll number may already exist).' });
  } finally {
    client.release();
  }
});

router.patch('/users/:id', authenticate, requireRole('admin'), async (req, res) => {
  try {
    const targetId = Number(req.params.id);
    const { is_active, role } = req.body as { is_active?: boolean; role?: string };

    if (targetId === req.user!.id && is_active === false) {
      res.status(400).json({ error: 'You cannot deactivate your own active administrator account.' });
      return;
    }

    const updated = await pool.query(
      `UPDATE users
       SET is_active = COALESCE($1, is_active),
           role = COALESCE($2, role)
       WHERE id = $3
       RETURNING id, name, email, role, is_active`,
      [is_active ?? null, role ?? null, targetId]
    );

    if (updated.rows.length === 0) {
      res.status(404).json({ error: 'User not found.' });
      return;
    }

    await logAudit(
      req.user!.id,
      req.user!.email,
      'ADMIN_UPDATED_USER',
      'user',
      targetId,
      `Active: ${updated.rows[0].is_active}, Role: ${updated.rows[0].role}`
    );

    res.json({ user: updated.rows[0] });
  } catch (err) {
    console.error('Update user error:', err);
    res.status(500).json({ error: 'Failed to update user.' });
  }
});

router.get('/companies', authenticate, requireRole('admin', 'coordinator'), async (_req, res) => {
  try {
    const result = await pool.query(
      `SELECT c.*, u.email, u.is_active,
              (SELECT COUNT(*)::int FROM opportunities o WHERE o.company_id = c.id) AS opportunity_count
       FROM companies c
       JOIN users u ON u.id = c.user_id
       ORDER BY c.id DESC`
    );
    res.json({ companies: result.rows });
  } catch (err) {
    console.error('List companies error:', err);
    res.status(500).json({ error: 'Failed to load companies.' });
  }
});

router.patch('/companies/:id/approve', authenticate, requireRole('admin', 'coordinator'), async (req, res) => {
  try {
    const companyId = Number(req.params.id);
    const { is_approved } = req.body as { is_approved?: boolean };
    const updated = await pool.query(
      'UPDATE companies SET is_approved = $1 WHERE id = $2 RETURNING *',
      [Boolean(is_approved), companyId]
    );
    if (updated.rows.length === 0) {
      res.status(404).json({ error: 'Company not found.' });
      return;
    }
    await logAudit(
      req.user!.id,
      req.user!.email,
      'COMPANY_APPROVAL_UPDATED',
      'company',
      companyId,
      `${updated.rows[0].company_name}: approved=${updated.rows[0].is_approved}`
    );
    res.json({ company: updated.rows[0] });
  } catch (err) {
    console.error('Approve company error:', err);
    res.status(500).json({ error: 'Failed to update company approval.' });
  }
});

router.get('/audit-logs', authenticate, requireRole('admin'), async (_req, res) => {
  try {
    const result = await pool.query(
      'SELECT * FROM audit_logs ORDER BY created_at DESC LIMIT 100'
    );
    res.json({ logs: result.rows });
  } catch (err) {
    console.error('Audit logs error:', err);
    res.status(500).json({ error: 'Failed to load audit logs.' });
  }
});

export default router;
