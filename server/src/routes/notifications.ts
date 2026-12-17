import { Router } from 'express';
import { pool } from '../db/pool.js';
import { authenticate } from '../middleware/auth.js';

const router = Router();

router.get('/', authenticate, async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT * FROM notifications
       WHERE user_id = $1 OR (user_id IS NULL AND (target_role IS NULL OR target_role = $2))
       ORDER BY created_at DESC
       LIMIT 50`,
      [req.user!.id, req.user!.role]
    );
    const unreadCount = result.rows.filter((n: { is_read: boolean }) => !n.is_read).length;
    res.json({ notifications: result.rows, unreadCount });
  } catch (err) {
    console.error('List notifications error:', err);
    res.status(500).json({ error: 'Failed to load notifications.' });
  }
});

router.patch('/:id/read', authenticate, async (req, res) => {
  try {
    const id = Number(req.params.id);
    await pool.query('UPDATE notifications SET is_read = true WHERE id = $1', [id]);
    res.json({ success: true });
  } catch (err) {
    console.error('Mark notification read error:', err);
    res.status(500).json({ error: 'Failed to mark notification as read.' });
  }
});

router.patch('/read-all', authenticate, async (req, res) => {
  try {
    await pool.query(
      `UPDATE notifications SET is_read = true
       WHERE user_id = $1 OR (user_id IS NULL AND (target_role IS NULL OR target_role = $2))`,
      [req.user!.id, req.user!.role]
    );
    res.json({ success: true });
  } catch (err) {
    console.error('Mark all notifications read error:', err);
    res.status(500).json({ error: 'Failed to mark notifications as read.' });
  }
});

export default router;
