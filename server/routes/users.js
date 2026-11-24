const express = require('express');
const bcrypt = require('bcryptjs');
const db = require('../db');
const { authenticate, requireRole } = require('../middleware/auth');

const router = express.Router();

router.get('/online', authenticate, requireRole('owner'), (req, res) => {
  try {
    const users = db.prepare(`
      SELECT id, name, email, role, is_online, last_seen, avatar_color
      FROM users WHERE role != 'owner' AND is_active = 1
      ORDER BY is_online DESC, last_seen DESC
    `).all();
    res.json({ users });
  } catch (err) {
    res.status(500).json({ error: 'خطأ في الخادم' });
  }
});

router.get('/', authenticate, (req, res) => {
  try {
    let users;
    if (req.user.role === 'owner') {
      users = db.prepare(`
        SELECT id, name, email, role, phone, avatar_color, is_active, is_online, last_seen, created_at
        FROM users ORDER BY role, name
      `).all();
    } else if (req.user.role === 'moderator') {
      users = db.prepare(`
        SELECT id, name, email, role, phone, avatar_color, is_active, is_online, last_seen, created_at
        FROM users WHERE role = 'sales' AND is_active = 1 ORDER BY name
      `).all();
    } else {
      return res.json({ users: [] });
    }
    res.json({ users });
  } catch (err) {
    res.status(500).json({ error: 'خطأ في الخادم' });
  }
});

router.get('/:id', authenticate, (req, res) => {
  try {
    const userId = parseInt(req.params.id);
    if (req.user.role === 'sales' && req.user.id !== userId) {
      return res.status(403).json({ error: 'غير مصرح لك' });
    }

    const user = db.prepare(`
      SELECT id, name, email, role, phone, avatar_color, is_active, is_online, last_seen, created_at
      FROM users WHERE id = ?
    `).get(userId);

    if (!user) {
      return res.status(404).json({ error: 'المستخدم غير موجود' });
    }

    res.json({ user });
  } catch (err) {
    res.status(500).json({ error: 'خطأ في الخادم' });
  }
});

router.get('/:id/stats', authenticate, (req, res) => {
  try {
    const userId = parseInt(req.params.id);
    if (req.user.role === 'sales' && req.user.id !== userId) {
      return res.status(403).json({ error: 'غير مصرح لك' });
    }

    const totalClients = db.prepare('SELECT COUNT(*) as count FROM clients WHERE assigned_to = ?').get(userId);
    const statusBreakdown = db.prepare(`
      SELECT status, COUNT(*) as count FROM clients WHERE assigned_to = ? GROUP BY status
    `).all(userId);
    const totalRevenue = db.prepare('SELECT COALESCE(SUM(paid_amount), 0) as total FROM clients WHERE assigned_to = ?').get(userId);
    const pendingFollowups = db.prepare(`
      SELECT COUNT(*) as count FROM follow_ups
      WHERE user_id = ? AND is_completed = 0 AND follow_up_date <= date('now')
    `).get(userId);
    const completedFollowups = db.prepare(`
      SELECT COUNT(*) as count FROM follow_ups WHERE user_id = ? AND is_completed = 1
    `).get(userId);
    const recentActivity = db.prepare(`
      SELECT COUNT(*) as count FROM activity_log
      WHERE user_id = ? AND created_at >= datetime('now', '-7 days')
    `).get(userId);

    res.json({
      stats: {
        total_clients: totalClients.count,
        status_breakdown: statusBreakdown,
        total_revenue: totalRevenue.total,
        pending_followups: pendingFollowups.count,
        completed_followups: completedFollowups.count,
        weekly_activity: recentActivity.count
      }
    });
  } catch (err) {
    res.status(500).json({ error: 'خطأ في الخادم' });
  }
});

router.patch('/:id', authenticate, requireRole('owner'), (req, res) => {
  try {
    const userId = parseInt(req.params.id);
    const { name, phone, is_active, role, password } = req.body;

    const user = db.prepare('SELECT * FROM users WHERE id = ?').get(userId);
    if (!user) {
      return res.status(404).json({ error: 'المستخدم غير موجود' });
    }

    const updates = [];
    const values = [];

    if (name !== undefined) { updates.push('name = ?'); values.push(name); }
    if (phone !== undefined) { updates.push('phone = ?'); values.push(phone); }
    if (is_active !== undefined) { updates.push('is_active = ?'); values.push(is_active ? 1 : 0); }
    if (role !== undefined && ['moderator', 'sales'].includes(role)) { updates.push('role = ?'); values.push(role); }
    if (password) { updates.push('password = ?'); values.push(bcrypt.hashSync(password, 10)); }

    if (updates.length === 0) {
      return res.status(400).json({ error: 'لا توجد بيانات للتحديث' });
    }

    values.push(userId);
    db.prepare(`UPDATE users SET ${updates.join(', ')} WHERE id = ?`).run(...values);

    const updated = db.prepare('SELECT id, name, email, role, phone, avatar_color, is_active, is_online, last_seen, created_at FROM users WHERE id = ?').get(userId);
    res.json({ user: updated });
  } catch (err) {
    res.status(500).json({ error: 'خطأ في الخادم' });
  }
});

module.exports = router;
