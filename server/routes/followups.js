const express = require('express');
const db = require('../db');
const { authenticate } = require('../middleware/auth');
const { broadcastDataChanged } = require('../socket');

const router = express.Router();

router.get('/today', authenticate, async (req, res) => {
  try {
    let followups;
    if (req.user.role === 'owner') {
      followups = await db.all(`
        SELECT f.*, c.name as client_name, c.phone as client_phone, c.destination,
          c.status as client_status, c.service_type, u.name as user_name, u.avatar_color
        FROM follow_ups f
        JOIN clients c ON f.client_id = c.id
        JOIN users u ON f.user_id = u.id
        WHERE (f.follow_up_date <= CURRENT_DATE AND f.is_completed = FALSE)
           OR (f.follow_up_date = CURRENT_DATE AND f.is_completed = TRUE)
        ORDER BY f.is_completed ASC, f.follow_up_date ASC, u.name, c.name
      `);
    } else {
      followups = await db.all(`
        SELECT f.*, c.name as client_name, c.phone as client_phone, c.destination,
          c.status as client_status, c.service_type
        FROM follow_ups f
        JOIN clients c ON f.client_id = c.id
        WHERE f.user_id = $1
          AND ((f.follow_up_date <= CURRENT_DATE AND f.is_completed = FALSE)
            OR (f.follow_up_date = CURRENT_DATE AND f.is_completed = TRUE))
        ORDER BY f.is_completed ASC, f.follow_up_date ASC, c.name
      `, [req.user.id]);
    }
    res.json({ followups });
  } catch (err) {
    res.status(500).json({ error: 'خطأ في الخادم' });
  }
});

router.get('/upcoming', authenticate, async (req, res) => {
  try {
    const days = parseInt(req.query.days) || 7;
    let followups;
    if (req.user.role === 'owner') {
      followups = await db.all(`
        SELECT f.*, c.name as client_name, c.phone as client_phone, c.destination,
          c.status as client_status, u.name as user_name, u.avatar_color
        FROM follow_ups f
        JOIN clients c ON f.client_id = c.id
        JOIN users u ON f.user_id = u.id
        WHERE f.follow_up_date BETWEEN CURRENT_DATE AND CURRENT_DATE + $1 * INTERVAL '1 day'
          AND f.is_completed = FALSE
        ORDER BY f.follow_up_date ASC, u.name
      `, [days]);
    } else {
      followups = await db.all(`
        SELECT f.*, c.name as client_name, c.phone as client_phone, c.destination,
          c.status as client_status
        FROM follow_ups f
        JOIN clients c ON f.client_id = c.id
        WHERE f.user_id = $1 AND f.follow_up_date BETWEEN CURRENT_DATE AND CURRENT_DATE + $2 * INTERVAL '1 day'
          AND f.is_completed = FALSE
        ORDER BY f.follow_up_date ASC, c.name
      `, [req.user.id, days]);
    }
    res.json({ followups });
  } catch (err) {
    res.status(500).json({ error: 'خطأ في الخادم' });
  }
});

router.get('/', authenticate, async (req, res) => {
  try {
    const { date, user_id, completed } = req.query;
    let conditions = [];
    let params = [];
    let paramIndex = 1;

    if (req.user.role !== 'owner') {
      conditions.push(`f.user_id = $${paramIndex++}`);
      params.push(req.user.id);
    } else if (user_id) {
      conditions.push(`f.user_id = $${paramIndex++}`);
      params.push(parseInt(user_id));
    }

    if (date) {
      conditions.push(`f.follow_up_date = $${paramIndex++}`);
      params.push(date);
    }

    if (completed !== undefined) {
      conditions.push(`f.is_completed = $${paramIndex++}`);
      params.push(completed === 'true');
    }

    const whereClause = conditions.length > 0 ? 'WHERE ' + conditions.join(' AND ') : '';

    const followups = await db.all(`
      SELECT f.*, c.name as client_name, c.phone as client_phone, c.destination,
        c.status as client_status, u.name as user_name, u.avatar_color
      FROM follow_ups f
      JOIN clients c ON f.client_id = c.id
      JOIN users u ON f.user_id = u.id
      ${whereClause}
      ORDER BY f.follow_up_date DESC, f.is_completed ASC
      LIMIT 100
    `, params);

    res.json({ followups });
  } catch (err) {
    res.status(500).json({ error: 'خطأ في الخادم' });
  }
});

router.post('/', authenticate, async (req, res) => {
  try {
    const { client_id, follow_up_date, reason, notes } = req.body;
    if (!client_id || !follow_up_date) {
      return res.status(400).json({ error: 'العميل وتاريخ المتابعة مطلوبان' });
    }

    const client = await db.get('SELECT * FROM clients WHERE id = $1', [client_id]);
    if (!client) {
      return res.status(404).json({ error: 'العميل غير موجود' });
    }

    if (req.user.role === 'sales' && client.assigned_to !== req.user.id) {
      return res.status(403).json({ error: 'غير مصرح لك' });
    }

    const userId = req.user.role === 'sales' ? req.user.id : (client.assigned_to || req.user.id);

    const result = await db.run(`
      INSERT INTO follow_ups (client_id, user_id, follow_up_date, reason, notes)
      VALUES ($1, $2, $3, $4, $5) RETURNING id
    `, [client_id, userId, follow_up_date, reason || null, notes || null]);
    const newId = result.rows[0].id;

    await db.run('INSERT INTO activity_log (user_id, action, entity_type, entity_id, details) VALUES ($1, $2, $3, $4, $5)',
      [req.user.id, 'create_followup', 'client', client_id, `إضافة متابعة للعميل ${client.name} في ${follow_up_date}`]);

    const followup = await db.get(`
      SELECT f.*, c.name as client_name, c.phone as client_phone
      FROM follow_ups f JOIN clients c ON f.client_id = c.id
      WHERE f.id = $1
    `, [newId]);

    broadcastDataChanged('followups', 'create', req.user.id);
    res.status(201).json({ followup });
  } catch (err) {
    res.status(500).json({ error: 'خطأ في الخادم' });
  }
});

router.patch('/:id', authenticate, async (req, res) => {
  try {
    const followupId = parseInt(req.params.id);
    const followup = await db.get('SELECT * FROM follow_ups WHERE id = $1', [followupId]);

    if (!followup) {
      return res.status(404).json({ error: 'المتابعة غير موجودة' });
    }

    if (req.user.role === 'sales' && followup.user_id !== req.user.id) {
      return res.status(403).json({ error: 'غير مصرح لك' });
    }

    const { is_completed, notes, follow_up_date, reason } = req.body;
    const updates = [];
    const values = [];
    let paramIndex = 1;

    if (is_completed !== undefined) {
      updates.push(`is_completed = $${paramIndex++}`);
      values.push(!!is_completed);
      if (is_completed) {
        updates.push('completed_at = NOW()');
      }
    }
    if (notes !== undefined) { updates.push(`notes = $${paramIndex++}`); values.push(notes); }
    if (follow_up_date !== undefined) { updates.push(`follow_up_date = $${paramIndex++}`); values.push(follow_up_date); }
    if (reason !== undefined) { updates.push(`reason = $${paramIndex++}`); values.push(reason); }

    if (updates.length === 0) {
      return res.status(400).json({ error: 'لا توجد بيانات للتحديث' });
    }

    values.push(followupId);
    await db.run(`UPDATE follow_ups SET ${updates.join(', ')} WHERE id = $${paramIndex}`, values);

    const client = await db.get('SELECT name FROM clients WHERE id = $1', [followup.client_id]);

    await db.run('INSERT INTO activity_log (user_id, action, entity_type, entity_id, details) VALUES ($1, $2, $3, $4, $5)',
      [req.user.id, is_completed ? 'complete_followup' : 'update_followup', 'client', followup.client_id,
       is_completed ? `إتمام متابعة العميل ${client.name}` : `تحديث متابعة العميل ${client.name}`]);

    const updated = await db.get(`
      SELECT f.*, c.name as client_name, c.phone as client_phone
      FROM follow_ups f JOIN clients c ON f.client_id = c.id
      WHERE f.id = $1
    `, [followupId]);

    broadcastDataChanged('followups', 'update', req.user.id);
    res.json({ followup: updated });
  } catch (err) {
    res.status(500).json({ error: 'خطأ في الخادم' });
  }
});

module.exports = router;
