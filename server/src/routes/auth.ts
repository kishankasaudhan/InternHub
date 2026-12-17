import { Router } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { pool } from '../db/pool.js';
import { authenticate, JWT_SECRET, logAudit } from '../middleware/auth.js';

const router = Router();

router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body as { email?: string; password?: string };
    if (!email || !password) {
      res.status(400).json({ error: 'Email and password are required.' });
      return;
    }

    const result = await pool.query(
      `SELECT u.id, u.name, u.email, u.password_hash, u.role, u.is_active,
              s.id AS student_id, c.id AS company_id, fc.id AS coordinator_id
       FROM users u
       LEFT JOIN students s ON s.user_id = u.id
       LEFT JOIN companies c ON c.user_id = u.id
       LEFT JOIN faculty_coordinators fc ON fc.user_id = u.id
       WHERE LOWER(u.email) = LOWER($1)`,
      [email.trim()]
    );

    if (result.rows.length === 0) {
      await logAudit(null, email, 'LOGIN_FAILED', 'user', null, 'Unknown email');
      res.status(401).json({ error: 'Invalid email or password.' });
      return;
    }

    const user = result.rows[0];
    if (!user.is_active) {
      await logAudit(user.id, user.email, 'LOGIN_BLOCKED', 'user', user.id, 'Deactivated account');
      res.status(403).json({ error: 'Account is deactivated. Contact the administrator.' });
      return;
    }

    const isMatch = await bcrypt.compare(password, user.password_hash);
    if (!isMatch) {
      await logAudit(user.id, user.email, 'LOGIN_FAILED', 'user', user.id, 'Invalid password');
      res.status(401).json({ error: 'Invalid email or password.' });
      return;
    }

    const token = jwt.sign({ id: user.id, role: user.role }, JWT_SECRET, { expiresIn: '7d' });
    await logAudit(user.id, user.email, 'LOGIN_SUCCESS', 'user', user.id, `Role: ${user.role}`);

    res.json({
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        studentId: user.student_id || undefined,
        companyId: user.company_id || undefined,
        coordinatorId: user.coordinator_id || undefined,
      },
    });
  } catch (err) {
    console.error('Login error:', err);
    res.status(500).json({ error: 'Internal server error during login.' });
  }
});

router.post('/register', async (req, res) => {
  const client = await pool.connect();
  try {
    const {
      name,
      email,
      password,
      role,
      rollNo,
      branch,
      year,
      cgpa,
      companyName,
      location,
      industry,
    } = req.body as Record<string, string | number | undefined>;

    if (!name || !email || !password || !role) {
      res.status(400).json({ error: 'Name, email, password, and role are required.' });
      return;
    }

    if (role !== 'student' && role !== 'company') {
      res.status(400).json({ error: 'Public registration is allowed only for students and companies.' });
      return;
    }

    const existing = await client.query('SELECT id FROM users WHERE LOWER(email) = LOWER($1)', [
      String(email).trim(),
    ]);
    if (existing.rows.length > 0) {
      res.status(409).json({ error: 'An account with this email already exists.' });
      return;
    }

    await client.query('BEGIN');
    const passwordHash = await bcrypt.hash(String(password), 10);
    const userRes = await client.query(
      `INSERT INTO users (name, email, password_hash, role, is_active)
       VALUES ($1, $2, $3, $4, true) RETURNING id, name, email, role`,
      [String(name).trim(), String(email).trim().toLowerCase(), passwordHash, role]
    );
    const user = userRes.rows[0];

    let studentId: number | undefined;
    let companyId: number | undefined;

    if (role === 'student') {
      const generatedRoll = String(rollNo || `20240110020${Math.floor(1000 + Math.random() * 9000)}`);
      const stRes = await client.query(
        `INSERT INTO students (user_id, roll_no, branch, year, cgpa)
         VALUES ($1, $2, $3, $4, $5) RETURNING id`,
        [
          user.id,
          generatedRoll,
          String(branch || 'Computer Science & Engineering'),
          Number(year || 3),
          Number(cgpa || 7.5),
        ]
      );
      studentId = stRes.rows[0].id;
    } else {
      const compRes = await client.query(
        `INSERT INTO companies (user_id, company_name, industry, location, contact_person, is_approved)
         VALUES ($1, $2, $3, $4, $5, true) RETURNING id`,
        [
          user.id,
          String(companyName || name),
          String(industry || 'Software & IT'),
          String(location || 'Remote'),
          String(name),
        ]
      );
      companyId = compRes.rows[0].id;
    }

    await client.query('COMMIT');
    const token = jwt.sign({ id: user.id, role: user.role }, JWT_SECRET, { expiresIn: '7d' });
    await logAudit(user.id, user.email, 'USER_REGISTERED', 'user', user.id, `Role: ${role}`);

    res.status(201).json({
      token,
      user: { ...user, studentId, companyId },
    });
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('Register error:', err);
    res.status(500).json({ error: 'Registration failed. Please verify your details.' });
  } finally {
    client.release();
  }
});

router.get('/me', authenticate, async (req, res) => {
  res.json({ user: req.user });
});

router.post('/logout', authenticate, async (req, res) => {
  await logAudit(req.user!.id, req.user!.email, 'LOGOUT', 'user', req.user!.id, 'User logged out');
  res.json({ message: 'Logged out successfully.' });
});

export default router;
