const express = require('express');
const db = require('../db');
const { authenticate, requireRole } = require('../middleware/auth');

const router = express.Router();

router.get('/today', authenticate, (req, res) => {
  try {
    let query, params;

    if (req.user.role === 'owner') {
      query = `
        SELECT f.*, c.name as client_name, c.phone as client_phone, c.destination,
          c.status as client_status, c.service_type, u.name as user_name, u.avatar_color
        FROM follow_ups f
        JOIN clients c ON f.client_id = c.id
        JOIN users u ON f.user_id = u.id
        WHERE f.follow_up_date = date('now')
        ORDER BY f.is_completed ASC, u.name, c.name
      `;
      params = [];
    } else {
      query = `
        SELECT f.*, c.name as client_name, c.phone as client_phone, c.destination,
          c.status as client_status, c.service_type
        FROM follow_ups f
        JOIN clients c ON f.client_id = c.id
        WHERE f.user_id = ? AND f.follow_up_date = date('now')
        ORDER BY f.is_completed ASC, c.name
      `;
      params = [req.user.id];
    }

    const followups = db.prepare(query).all(...params);
    res.json({ followups });
  } catch (err) {
    res.status(500).json({ error: 'خطأ في الخادم' });
  }
});

router.get('/upcoming', authenticate, (req, res) => {
  try {
    const days = parseInt(req.query.days) || 7;
    let query, params;

    if (req.user.role === 'owner') {
      query = `
        SELECT f.*, c.name as client_name, c.phone as client_phone, c.destination,
          c.status as client_status, u.name as user_name, u.avatar_color
        FROM follow_ups f
        JOIN clients c ON f.client_id = c.id
        JOIN users u ON f.user_id = u.id
        WHERE f.follow_up_date BETWEEN date('now') AND date('now', '+' || ? || ' days')
          AND f.is_completed = 0
        ORDER BY f.follow_up_date ASC, u.name
      `;
      params = [days];
    } else {
      query = `
        SELECT f.*, c.name as client_name, c.phone as client_phone, c.destination,
          c.status as client_status
        FROM follow_ups f
        JOIN clients c ON f.client_id = c.id
        WHERE f.user_id = ? AND f.follow_up_date BETWEEN date('now') AND date('now', '+' || ? || ' days')
          AND f.is_completed = 0
        ORDER BY f.follow_up_date ASC, c.name
      `;
      params = [req.user.id, days];
    }

    const followups = db.prepare(query).all(...params);
    res.json({ followups });
  } catch (err) {
    res.status(500).json({ error: 'خطأ في الخادم' });
  }
});

router.get('/', authenticate, (req, res) => {
  try {
    const { date, user_id, completed } = req.query;
    let conditions = [];
    let params = [];

    if (req.user.role === 'sales') {
      conditions.push('f.user_id = ?');
      params.push(req.user.id);
    } else if (user_id) {
      conditions.push('f.user_id = ?');
      params.push(parseInt(user_id));
    }

    if (date) {
      conditions.push('f.follow_up_date = ?');
      params.push(date);
    }

    if (completed !== undefined) {
      conditions.push('f.is_completed = ?');
      params.push(completed === 'true' ? 1 : 0);
    }

    const whereClause = conditions.length > 0 ? 'WHERE ' + conditions.join(' AND ') : '';

    const followups = db.prepare(`
      SELECT f.*, c.name as client_name, c.phone as client_phone, c.destination,
        c.status as client_status, u.name as user_name, u.avatar_color
      FROM follow_ups f
      JOIN clients c ON f.client_id = c.id
      JOIN users u ON f.user_id = u.id
      ${whereClause}
      ORDER BY f.follow_up_date DESC, f.is_completed ASC
      LIMIT 100
    `).all(...params);

    res.json({ followups });
  } catch (err) {
    res.status(500).json({ error: 'خطأ في الخادم' });
  }
});

router.post('/', authenticate, (req, res) => {
  try {
    const { client_id, follow_up_date, reason, notes } = req.body;

    if (!client_id || !follow_up_date) {
      return res.status(400).json({ error: 'العميل وتاريخ المتابعة مطلوبان' });
    }

    const client = db.prepare('SELECT * FROM clients WHERE id = ?').get(client_id);
    if (!client) {
      return res.status(404).json({ error: 'العميل غير موجود' });
    }

    if (req.user.role === 'sales' && client.assigned_to !== req.user.id) {
      return res.status(403).json({ error: 'غير مصرح لك' });
    }

    const userId = req.user.role === 'sales' ? req.user.id : (client.assigned_to || req.user.id);

    const result = db.prepare(`
      INSERT INTO follow_ups (client_id, user_id, follow_up_date, reason, notes)
      VALUES (?, ?, ?, ?, ?)
    `).run(client_id, userId, follow_up_date, reason || null, notes || null);

    db.prepare('INSERT INTO activity_log (user_id, action, entity_type, entity_id, details) VALUES (?, ?, ?, ?, ?)').run(
      req.user.id, 'create_followup', 'client', client_id,
      `إضافة متابعة للعميل ${client.name} في ${follow_up_date}`
    );

    const followup = db.prepare(`
      SELECT f.*, c.name as client_name, c.phone as client_phone
      FROM follow_ups f JOIN clients c ON f.client_id = c.id
      WHERE f.id = ?
    `).get(result.lastInsertRowid);

    res.status(201).json({ followup });
  } catch (err) {
    res.status(500).json({ error: 'خطأ في الخادم' });
  }
});

router.patch('/:id', authenticate, (req, res) => {
  try {
    const followupId = parseInt(req.params.id);
    const followup = db.prepare('SELECT * FROM follow_ups WHERE id = ?').get(followupId);

    if (!followup) {
      return res.status(404).json({ error: 'المتابعة غير موجودة' });
    }

    if (req.user.role === 'sales' && followup.user_id !== req.user.id) {
      return res.status(403).json({ error: 'غير مصرح لك' });
    }

    const { is_completed, notes, follow_up_date, reason } = req.body;
    const updates = [];
    const values = [];

    if (is_completed !== undefined) {
      updates.push('is_completed = ?');
      values.push(is_completed ? 1 : 0);
      if (is_completed) {
        updates.push("completed_at = datetime('now')");
      }
    }
    if (notes !== undefined) { updates.push('notes = ?'); values.push(notes); }
    if (follow_up_date !== undefined) { updates.push('follow_up_date = ?'); values.push(follow_up_date); }
    if (reason !== undefined) { updates.push('reason = ?'); values.push(reason); }

    if (updates.length === 0) {
      return res.status(400).json({ error: 'لا توجد بيانات للتحديث' });
    }

    values.push(followupId);
    db.prepare(`UPDATE follow_ups SET ${updates.join(', ')} WHERE id = ?`).run(...values);

    const client = db.prepare('SELECT name FROM clients WHERE id = ?').get(followup.client_id);

    db.prepare('INSERT INTO activity_log (user_id, action, entity_type, entity_id, details) VALUES (?, ?, ?, ?, ?)').run(
      req.user.id, is_completed ? 'complete_followup' : 'update_followup', 'client', followup.client_id,
      is_completed ? `إتمام متابعة العميل ${client.name}` : `تحديث متابعة العميل ${client.name}`
    );

    const updated = db.prepare(`
      SELECT f.*, c.name as client_name, c.phone as client_phone
      FROM follow_ups f JOIN clients c ON f.client_id = c.id
      WHERE f.id = ?
    `).get(followupId);

    res.json({ followup: updated });
  } catch (err) {
    res.status(500).json({ error: 'خطأ في الخادم' });
  }
});

module.exports = router;
