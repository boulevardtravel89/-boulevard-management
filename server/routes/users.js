const express = require('express');
const bcrypt = require('bcryptjs');
const crypto = require('crypto');
const db = require('../db');
const { authenticate, requireRole } = require('../middleware/auth');

const router = express.Router();

router.get('/online', authenticate, requireRole('owner'), async (req, res) => {
  try {
    const users = await db.all(`
      SELECT id, name, email, role, is_online, last_seen, avatar_color
      FROM users WHERE role != 'owner' AND is_active = TRUE
      ORDER BY is_online DESC, last_seen DESC
    `);
    res.json({ users });
  } catch (err) {
    res.status(500).json({ error: 'خطأ في الخادم' });
  }
});

router.get('/', authenticate, async (req, res) => {
  try {
    let users;
    if (req.user.role === 'owner') {
      users = await db.all(`
        SELECT id, name, email, role, phone, avatar_color, photo, is_active, is_online, last_seen, created_at
        FROM users ORDER BY role, name
      `);
    } else if (req.user.role === 'moderator') {
      users = await db.all(`
        SELECT id, name, email, role, phone, avatar_color, photo, is_active, is_online, last_seen, created_at
        FROM users WHERE role = 'sales' AND is_active = TRUE ORDER BY name
      `);
    } else {
      return res.json({ users: [] });
    }
    res.json({ users });
  } catch (err) {
    res.status(500).json({ error: 'خطأ في الخادم' });
  }
});

// Top performers - visible to all
router.get('/top-performers', authenticate, async (req, res) => {
  try {
    const todayTop = await db.all(`
      SELECT u.id, u.name, u.avatar_color, u.photo,
        (SELECT COUNT(*) FROM clients c WHERE c.assigned_to = u.id AND c.created_at::date = CURRENT_DATE) as new_clients,
        (SELECT COUNT(*) FROM follow_ups f WHERE f.user_id = u.id AND f.is_completed = TRUE AND f.completed_at::date = CURRENT_DATE) as followups_done,
        (SELECT COUNT(*) FROM activity_log a WHERE a.user_id = u.id AND a.created_at::date = CURRENT_DATE) as actions
      FROM users u WHERE u.role = 'sales' AND u.is_active = TRUE
      ORDER BY (
        (SELECT COUNT(*) FROM clients c WHERE c.assigned_to = u.id AND c.created_at::date = CURRENT_DATE) * 3 +
        (SELECT COUNT(*) FROM follow_ups f WHERE f.user_id = u.id AND f.is_completed = TRUE AND f.completed_at::date = CURRENT_DATE) * 2 +
        (SELECT COUNT(*) FROM activity_log a WHERE a.user_id = u.id AND a.created_at::date = CURRENT_DATE)
      ) DESC LIMIT 3
    `);
    const weekTop = await db.all(`
      SELECT u.id, u.name, u.avatar_color, u.photo,
        (SELECT COUNT(*) FROM clients c WHERE c.assigned_to = u.id AND c.created_at >= DATE_TRUNC('week', CURRENT_DATE)) as new_clients,
        (SELECT COUNT(*) FROM follow_ups f WHERE f.user_id = u.id AND f.is_completed = TRUE AND f.completed_at >= DATE_TRUNC('week', CURRENT_DATE)) as followups_done,
        (SELECT COALESCE(SUM(c.paid_amount), 0) FROM clients c WHERE c.assigned_to = u.id AND c.created_at >= DATE_TRUNC('week', CURRENT_DATE)) as revenue
      FROM users u WHERE u.role = 'sales' AND u.is_active = TRUE
      ORDER BY (
        (SELECT COUNT(*) FROM clients c WHERE c.assigned_to = u.id AND c.created_at >= DATE_TRUNC('week', CURRENT_DATE)) * 3 +
        (SELECT COUNT(*) FROM follow_ups f WHERE f.user_id = u.id AND f.is_completed = TRUE AND f.completed_at >= DATE_TRUNC('week', CURRENT_DATE)) * 2
      ) DESC LIMIT 3
    `);
    const monthTop = await db.all(`
      SELECT u.id, u.name, u.avatar_color, u.photo,
        (SELECT COUNT(*) FROM clients c WHERE c.assigned_to = u.id AND c.created_at >= DATE_TRUNC('month', CURRENT_DATE)) as new_clients,
        (SELECT COUNT(*) FROM follow_ups f WHERE f.user_id = u.id AND f.is_completed = TRUE AND f.completed_at >= DATE_TRUNC('month', CURRENT_DATE)) as followups_done,
        (SELECT COALESCE(SUM(c.paid_amount), 0) FROM clients c WHERE c.assigned_to = u.id AND c.created_at >= DATE_TRUNC('month', CURRENT_DATE)) as revenue
      FROM users u WHERE u.role = 'sales' AND u.is_active = TRUE
      ORDER BY (
        (SELECT COUNT(*) FROM clients c WHERE c.assigned_to = u.id AND c.created_at >= DATE_TRUNC('month', CURRENT_DATE)) * 3 +
        (SELECT COALESCE(SUM(c.paid_amount), 0) FROM clients c WHERE c.assigned_to = u.id AND c.created_at >= DATE_TRUNC('month', CURRENT_DATE)) / 1000
      ) DESC LIMIT 3
    `);
    res.json({ today: todayTop, week: weekTop, month: monthTop });
  } catch (err) {
    console.error('Top performers error:', err);
    res.status(500).json({ error: 'خطأ في الخادم' });
  }
});

router.get('/:id', authenticate, async (req, res) => {
  try {
    const userId = parseInt(req.params.id);
    if (req.user.role === 'sales' && req.user.id !== userId) {
      return res.status(403).json({ error: 'غير مصرح لك' });
    }

    const user = await db.get(`
      SELECT id, name, email, role, phone, avatar_color, is_active, is_online, last_seen, created_at
      FROM users WHERE id = $1
    `, [userId]);

    if (!user) {
      return res.status(404).json({ error: 'المستخدم غير موجود' });
    }

    res.json({ user });
  } catch (err) {
    res.status(500).json({ error: 'خطأ في الخادم' });
  }
});

router.get('/:id/stats', authenticate, async (req, res) => {
  try {
    const userId = parseInt(req.params.id);
    if (req.user.role === 'sales' && req.user.id !== userId) {
      return res.status(403).json({ error: 'غير مصرح لك' });
    }

    const totalClients = await db.get('SELECT COUNT(*) as count FROM clients WHERE assigned_to = $1', [userId]);
    const statusBreakdown = await db.all('SELECT status, COUNT(*) as count FROM clients WHERE assigned_to = $1 GROUP BY status', [userId]);
    const totalRevenue = await db.get('SELECT COALESCE(SUM(paid_amount), 0) as total FROM clients WHERE assigned_to = $1', [userId]);
    const pendingFollowups = await db.get(`
      SELECT COUNT(*) as count FROM follow_ups
      WHERE user_id = $1 AND is_completed = FALSE AND follow_up_date <= CURRENT_DATE
    `, [userId]);
    const completedFollowups = await db.get('SELECT COUNT(*) as count FROM follow_ups WHERE user_id = $1 AND is_completed = TRUE', [userId]);
    const recentActivity = await db.get(`
      SELECT COUNT(*) as count FROM activity_log
      WHERE user_id = $1 AND created_at >= NOW() - INTERVAL '7 days'
    `, [userId]);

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

router.patch('/:id', authenticate, requireRole('owner'), async (req, res) => {
  try {
    const userId = parseInt(req.params.id);
    const { name, phone, is_active, role, password } = req.body;

    const user = await db.get('SELECT * FROM users WHERE id = $1', [userId]);
    if (!user) {
      return res.status(404).json({ error: 'المستخدم غير موجود' });
    }

    const updates = [];
    const values = [];
    let paramIndex = 1;

    if (name !== undefined) { updates.push(`name = $${paramIndex++}`); values.push(name); }
    if (phone !== undefined) { updates.push(`phone = $${paramIndex++}`); values.push(phone); }
    if (is_active !== undefined) { updates.push(`is_active = $${paramIndex++}`); values.push(!!is_active); }
    if (role !== undefined && ['moderator', 'sales'].includes(role)) { updates.push(`role = $${paramIndex++}`); values.push(role); }
    if (password) { updates.push(`password = $${paramIndex++}`); values.push(bcrypt.hashSync(password, 10)); }

    if (updates.length === 0) {
      return res.status(400).json({ error: 'لا توجد بيانات للتحديث' });
    }

    values.push(userId);
    await db.run(`UPDATE users SET ${updates.join(', ')} WHERE id = $${paramIndex}`, values);

    const updated = await db.get('SELECT id, name, email, role, phone, avatar_color, is_active, is_online, last_seen, created_at FROM users WHERE id = $1', [userId]);
    res.json({ user: updated });
  } catch (err) {
    res.status(500).json({ error: 'خطأ في الخادم' });
  }
});

router.post('/:id/photo', authenticate, requireRole('owner'), async (req, res) => {
  try {
    const userId = parseInt(req.params.id);
    const { photo } = req.body;
    if (!photo) return res.status(400).json({ error: 'الصورة مطلوبة' });
    await db.run('UPDATE users SET photo = $1 WHERE id = $2', [photo, userId]);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: 'خطأ في الخادم' });
  }
});

router.delete('/:id/photo', authenticate, requireRole('owner'), async (req, res) => {
  try {
    const userId = parseInt(req.params.id);
    await db.run('UPDATE users SET photo = NULL WHERE id = $1', [userId]);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: 'خطأ في الخادم' });
  }
});

router.post('/:id/reactivation-code', authenticate, requireRole('owner'), async (req, res) => {
  try {
    const userId = parseInt(req.params.id);
    const user = await db.get('SELECT id, name, is_active FROM users WHERE id = $1', [userId]);
    if (!user) {
      return res.status(404).json({ error: 'المستخدم غير موجود' });
    }

    const code = crypto.randomBytes(4).toString('hex').toUpperCase();
    await db.run(
      'INSERT INTO reactivation_codes (user_id, code, created_by) VALUES ($1, $2, $3)',
      [userId, code, req.user.id]
    );

    await db.run('UPDATE users SET is_active = TRUE WHERE id = $1', [userId]);

    res.json({ code, message: 'تم إنشاء كود التفعيل' });
  } catch (err) {
    res.status(500).json({ error: 'خطأ في الخادم' });
  }
});

module.exports = router;
