const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const db = require('../db');
const { authenticate, requireRole, JWT_SECRET } = require('../middleware/auth');

const router = express.Router();

router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ error: 'البريد الإلكتروني وكلمة المرور مطلوبان' });
    }

    const user = await db.get('SELECT * FROM users WHERE email = $1', [email]);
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

    await db.run('UPDATE users SET is_online = TRUE, last_seen = NOW() WHERE id = $1', [user.id]);
    await db.run('INSERT INTO activity_log (user_id, action, details) VALUES ($1, $2, $3)', [user.id, 'login', 'تسجيل دخول']);

    const { password: _, ...userWithoutPassword } = user;
    res.json({ token, user: userWithoutPassword });
  } catch (err) {
    console.error('Login error:', err.message, err.code);
    const msg = err.code === 'ECONNREFUSED' || err.code === 'ETIMEDOUT' || err.code === '57P01'
      ? 'جاري تشغيل قاعدة البيانات، حاول مرة أخرى بعد ثواني'
      : 'خطأ في الخادم';
    res.status(500).json({ error: msg });
  }
});

router.post('/register', async (req, res) => {
  try {
    const { name, email, password, phone, invite_code } = req.body;
    if (!name || !email || !password) {
      return res.status(400).json({ error: 'الاسم والبريد الإلكتروني وكلمة المرور مطلوبون' });
    }

    const existing = await db.get('SELECT id FROM users WHERE email = $1', [email]);
    if (existing) {
      return res.status(400).json({ error: 'البريد الإلكتروني مستخدم بالفعل' });
    }

    if (!invite_code) {
      return res.status(400).json({ error: 'كود الدعوة مطلوب' });
    }

    const invite = await db.get('SELECT * FROM invite_codes WHERE code = $1 AND used = FALSE', [invite_code]);
    if (!invite) {
      return res.status(400).json({ error: 'كود الدعوة غير صالح أو مستخدم' });
    }

    const hashedPassword = bcrypt.hashSync(password, 10);
    const colors = ['#6366f1', '#8b5cf6', '#06b6d4', '#10b981', '#f59e0b', '#ef4444', '#ec4899'];
    const avatarColor = colors[Math.floor(Math.random() * colors.length)];

    const result = await db.run(
      'INSERT INTO users (name, email, password, role, phone, avatar_color, created_by) VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING id',
      [name, email, hashedPassword, invite.role, phone || null, avatarColor, invite.created_by]
    );
    const newUserId = result.rows[0].id;

    await db.run('UPDATE invite_codes SET used = TRUE, used_by = $1 WHERE id = $2', [newUserId, invite.id]);

    const token = jwt.sign({ id: newUserId, role: invite.role }, JWT_SECRET, { expiresIn: '365d' });

    await db.run('UPDATE users SET is_online = TRUE, last_seen = NOW() WHERE id = $1', [newUserId]);
    await db.run('INSERT INTO activity_log (user_id, action, details) VALUES ($1, $2, $3)', [newUserId, 'register', `تسجيل مستخدم جديد: ${name}`]);

    const user = await db.get('SELECT id, name, email, role, phone, avatar_color, is_active, is_online, created_at FROM users WHERE id = $1', [newUserId]);
    res.status(201).json({ token, user });
  } catch (err) {
    res.status(500).json({ error: 'خطأ في الخادم' });
  }
});

router.get('/me', authenticate, async (req, res) => {
  try {
    const user = await db.get('SELECT id, name, email, role, phone, avatar_color, is_active, is_online, last_seen, created_at FROM users WHERE id = $1', [req.user.id]);
    res.json({ user });
  } catch (err) {
    res.status(500).json({ error: 'خطأ في الخادم' });
  }
});

router.post('/invite', authenticate, requireRole('owner'), async (req, res) => {
  try {
    const { role } = req.body;
    if (!role || !['moderator', 'sales'].includes(role)) {
      return res.status(400).json({ error: 'الدور غير صالح' });
    }

    const code = crypto.randomBytes(4).toString('hex').toUpperCase();
    await db.run('INSERT INTO invite_codes (code, role, created_by) VALUES ($1, $2, $3)', [code, role, req.user.id]);

    res.status(201).json({ code, role });
  } catch (err) {
    res.status(500).json({ error: 'خطأ في الخادم' });
  }
});

router.get('/invites', authenticate, requireRole('owner'), async (req, res) => {
  try {
    const invites = await db.all(`
      SELECT ic.*, u.name as used_by_name
      FROM invite_codes ic
      LEFT JOIN users u ON ic.used_by = u.id
      ORDER BY ic.created_at DESC
    `);
    res.json({ invites });
  } catch (err) {
    res.status(500).json({ error: 'خطأ في الخادم' });
  }
});

module.exports = router;
