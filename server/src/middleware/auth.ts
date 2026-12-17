import type { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { pool } from '../db/pool.js';

export type UserRole = 'student' | 'coordinator' | 'company' | 'admin';

export interface AuthUser {
  id: number;
  email: string;
  name: string;
  role: UserRole;
  studentId?: number;
  companyId?: number;
  coordinatorId?: number;
}

declare global {
  namespace Express {
    interface Request {
      user?: AuthUser;
    }
  }
}

export const JWT_SECRET = process.env.JWT_SECRET || 'internhub-kiet-group6-dev-secret-2026';

export async function authenticate(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const authHeader = req.headers.authorization;
    const token = authHeader?.startsWith('Bearer ')
      ? authHeader.slice(7)
      : (req.query.token as string | undefined);

    if (!token) {
      res.status(401).json({ error: 'Authentication required. Please log in.' });
      return;
    }

    const decoded = jwt.verify(token, JWT_SECRET) as { id: number; role: UserRole };
    const userRes = await pool.query(
      `SELECT u.id, u.name, u.email, u.role, u.is_active,
              s.id AS student_id, c.id AS company_id, fc.id AS coordinator_id
       FROM users u
       LEFT JOIN students s ON s.user_id = u.id
       LEFT JOIN companies c ON c.user_id = u.id
       LEFT JOIN faculty_coordinators fc ON fc.user_id = u.id
       WHERE u.id = $1`,
      [decoded.id]
    );

    if (userRes.rows.length === 0) {
      res.status(401).json({ error: 'User account not found.' });
      return;
    }

    const row = userRes.rows[0];
    if (!row.is_active) {
      res.status(403).json({ error: 'Your account has been deactivated. Contact an administrator.' });
      return;
    }

    req.user = {
      id: row.id,
      name: row.name,
      email: row.email,
      role: row.role,
      studentId: row.student_id || undefined,
      companyId: row.company_id || undefined,
      coordinatorId: row.coordinator_id || undefined,
    };
    next();
  } catch {
    res.status(401).json({ error: 'Invalid or expired session token.' });
  }
}

export function requireRole(...roles: UserRole[]) {
  return (req: Request, res: Response, next: NextFunction): void => {
    if (!req.user) {
      res.status(401).json({ error: 'Authentication required.' });
      return;
    }
    if (!roles.includes(req.user.role)) {
      res.status(403).json({ error: `Access denied. Required role: ${roles.join(' or ')}.` });
      return;
    }
    next();
  };
}

export async function logAudit(
  userId: number | null,
  userEmail: string | null,
  action: string,
  entityType: string,
  entityId: number | null,
  details = ''
): Promise<void> {
  try {
    await pool.query(
      `INSERT INTO audit_logs (user_id, user_email, action, entity_type, entity_id, details)
       VALUES ($1, $2, $3, $4, $5, $6)`,
      [userId, userEmail, action, entityType, entityId, details]
    );
  } catch (err) {
    console.error('Audit log write failed:', err);
  }
}

export async function createNotification(
  userId: number | null,
  title: string,
  message: string,
  type = 'info',
  targetRole: UserRole | null = null
): Promise<void> {
  try {
    await pool.query(
      `INSERT INTO notifications (user_id, target_role, title, message, type)
       VALUES ($1, $2, $3, $4, $5)`,
      [userId, targetRole, title, message, type]
    );
  } catch (err) {
    console.error('Notification write failed:', err);
  }
}
