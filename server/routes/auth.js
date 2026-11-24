const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const db = require('../db');
const { authenticate, requireRole, JWT_SECRET } = require('../middleware/auth');

const router = express.Router();

router.post('/login', (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ error: 'البريد الإلكتروني وكلمة المرور مطلوبان' });
    }

    const user = db.prepare('SELECT * FROM users WHERE email = ?').get(email);
    if (!user) {
      return res.status(401).json({ error: 'بيانات الدخول غير صحيحة' });
    }

    if (!user.is_active) {
      return res.status(403).json({ error: 'الحساب معطل' });
    }

    const validPassword = bcrypt.compareSync(password, user.password);
    if (!validPassword) {
      return res.status(401).json({ error: 'بيانات الدخول غير صحيحة' });
    }

    const token = jwt.sign({ id: user.id, role: user.role }, JWT_SECRET, { expiresIn: '365d' });

    db.prepare('UPDATE users SET is_online = 1, last_seen = datetime(\'now\') WHERE id = ?').run(user.id);

    db.prepare('INSERT INTO activity_log (user_id, action, details) VALUES (?, ?, ?)').run(
      user.id, 'login', 'تسجيل دخول'
    );

    const { password: _, ...userWithoutPassword } = user;
    res.json({ token, user: userWithoutPassword });
  } catch (err) {
    res.status(500).json({ error: 'خطأ في الخادم' });
  }
});

router.post('/register', (req, res) => {
  try {
    const { name, email, password, phone, invite_code } = req.body;
    if (!name || !email || !password) {
      return res.status(400).json({ error: 'الاسم والبريد الإلكتروني وكلمة المرور مطلوبون' });
    }

    const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(email);
    if (existing) {
      return res.status(400).json({ error: 'البريد الإلكتروني مستخدم بالفعل' });
    }

    if (!invite_code) {
      return res.status(400).json({ error: 'كود الدعوة مطلوب' });
    }

    const invite = db.prepare('SELECT * FROM invite_codes WHERE code = ? AND used = 0').get(invite_code);
    if (!invite) {
      return res.status(400).json({ error: 'كود الدعوة غير صالح أو مستخدم' });
    }

    const hashedPassword = bcrypt.hashSync(password, 10);
    const colors = ['#6366f1', '#8b5cf6', '#06b6d4', '#10b981', '#f59e0b', '#ef4444', '#ec4899'];
    const avatarColor = colors[Math.floor(Math.random() * colors.length)];

    const result = db.prepare(`
      INSERT INTO users (name, email, password, role, phone, avatar_color, created_by)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `).run(name, email, hashedPassword, invite.role, phone || null, avatarColor, invite.created_by);

    db.prepare('UPDATE invite_codes SET used = 1, used_by = ? WHERE id = ?').run(result.lastInsertRowid, invite.id);

    const token = jwt.sign({ id: result.lastInsertRowid, role: invite.role }, JWT_SECRET, { expiresIn: '365d' });

    db.prepare('UPDATE users SET is_online = 1, last_seen = datetime(\'now\') WHERE id = ?').run(result.lastInsertRowid);

    db.prepare('INSERT INTO activity_log (user_id, action, details) VALUES (?, ?, ?)').run(
      result.lastInsertRowid, 'register', `تسجيل مستخدم جديد: ${name}`
    );

    const user = db.prepare('SELECT id, name, email, role, phone, avatar_color, is_active, is_online, created_at FROM users WHERE id = ?').get(result.lastInsertRowid);
    res.status(201).json({ token, user });
  } catch (err) {
    res.status(500).json({ error: 'خطأ في الخادم' });
  }
});

router.get('/me', authenticate, (req, res) => {
  try {
    const user = db.prepare('SELECT id, name, email, role, phone, avatar_color, is_active, is_online, last_seen, created_at FROM users WHERE id = ?').get(req.user.id);
    res.json({ user });
  } catch (err) {
    res.status(500).json({ error: 'خطأ في الخادم' });
  }
});

router.post('/invite', authenticate, requireRole('owner'), (req, res) => {
  try {
    const { role } = req.body;
    if (!role || !['moderator', 'sales'].includes(role)) {
      return res.status(400).json({ error: 'الدور غير صالح' });
    }

    const code = crypto.randomBytes(4).toString('hex').toUpperCase();

    db.prepare('INSERT INTO invite_codes (code, role, created_by) VALUES (?, ?, ?)').run(code, role, req.user.id);

    res.status(201).json({ code, role });
  } catch (err) {
    res.status(500).json({ error: 'خطأ في الخادم' });
  }
});

router.get('/invites', authenticate, requireRole('owner'), (req, res) => {
  try {
    const invites = db.prepare(`
      SELECT ic.*, u.name as used_by_name
      FROM invite_codes ic
      LEFT JOIN users u ON ic.used_by = u.id
      ORDER BY ic.created_at DESC
    `).all();
    res.json({ invites });
  } catch (err) {
    res.status(500).json({ error: 'خطأ في الخادم' });
  }
});

module.exports = router;
