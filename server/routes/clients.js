const express = require('express');
const db = require('../db');
const { authenticate, requireRole } = require('../middleware/auth');

const router = express.Router();

router.get('/stats', authenticate, (req, res) => {
  try {
    let whereClause = '';
    let params = [];

    if (req.user.role === 'sales') {
      whereClause = 'WHERE c.assigned_to = ?';
      params = [req.user.id];
    }

    const total = db.prepare(`SELECT COUNT(*) as count FROM clients c ${whereClause}`).get(...params);
    const byStatus = db.prepare(`
      SELECT status, COUNT(*) as count FROM clients c ${whereClause} GROUP BY status
    `).all(...params);
    const totalRevenue = db.prepare(`
      SELECT COALESCE(SUM(paid_amount), 0) as paid, COALESCE(SUM(total_amount), 0) as total
      FROM clients c ${whereClause}
    `).get(...params);
    const thisMonth = db.prepare(`
      SELECT COUNT(*) as count FROM clients c
      ${whereClause ? whereClause + ' AND' : 'WHERE'} c.created_at >= date('now', 'start of month')
    `).get(...params);

    let perEmployee = [];
    if (req.user.role === 'owner') {
      perEmployee = db.prepare(`
        SELECT u.id, u.name, u.avatar_color,
          COUNT(c.id) as total_clients,
          SUM(CASE WHEN c.status IN ('booked', 'paid', 'completed') THEN 1 ELSE 0 END) as converted,
          COALESCE(SUM(c.paid_amount), 0) as revenue
        FROM users u
        LEFT JOIN clients c ON c.assigned_to = u.id
        WHERE u.role = 'sales' AND u.is_active = 1
        GROUP BY u.id
        ORDER BY revenue DESC
      `).all();
    }

    res.json({
      stats: {
        total: total.count,
        by_status: byStatus,
        revenue: { paid: totalRevenue.paid, total: totalRevenue.total },
        this_month: thisMonth.count,
        per_employee: perEmployee
      }
    });
  } catch (err) {
    res.status(500).json({ error: 'خطأ في الخادم' });
  }
});

router.get('/today-followups', authenticate, (req, res) => {
  try {
    let query;
    let params;

    if (req.user.role === 'owner') {
      query = `
        SELECT f.*, c.name as client_name, c.phone as client_phone, c.destination, c.status as client_status,
          u.name as assigned_to_name
        FROM follow_ups f
        JOIN clients c ON f.client_id = c.id
        JOIN users u ON f.user_id = u.id
        WHERE f.follow_up_date = date('now') AND f.is_completed = 0
        ORDER BY u.name, c.name
      `;
      params = [];
    } else {
      query = `
        SELECT f.*, c.name as client_name, c.phone as client_phone, c.destination, c.status as client_status
        FROM follow_ups f
        JOIN clients c ON f.client_id = c.id
        WHERE f.user_id = ? AND f.follow_up_date = date('now') AND f.is_completed = 0
        ORDER BY c.name
      `;
      params = [req.user.id];
    }

    const followups = db.prepare(query).all(...params);
    res.json({ followups });
  } catch (err) {
    res.status(500).json({ error: 'خطأ في الخادم' });
  }
});

router.get('/', authenticate, (req, res) => {
  try {
    const { status, search, assigned_to, page = 1, limit = 50 } = req.query;
    const offset = (parseInt(page) - 1) * parseInt(limit);
    let conditions = [];
    let params = [];

    if (req.user.role === 'sales') {
      conditions.push('c.assigned_to = ?');
      params.push(req.user.id);
    } else if (assigned_to) {
      conditions.push('c.assigned_to = ?');
      params.push(parseInt(assigned_to));
    }

    if (status) {
      conditions.push('c.status = ?');
      params.push(status);
    }

    if (search) {
      conditions.push('(c.name LIKE ? OR c.phone LIKE ? OR c.destination LIKE ? OR c.governorate LIKE ?)');
      const searchTerm = `%${search}%`;
      params.push(searchTerm, searchTerm, searchTerm, searchTerm);
    }

    const whereClause = conditions.length > 0 ? 'WHERE ' + conditions.join(' AND ') : '';

    const countResult = db.prepare(`SELECT COUNT(*) as count FROM clients c ${whereClause}`).get(...params);

    const clients = db.prepare(`
      SELECT c.*, u.name as assigned_to_name, u.avatar_color as assigned_to_color
      FROM clients c
      LEFT JOIN users u ON c.assigned_to = u.id
      ${whereClause}
      ORDER BY c.updated_at DESC
      LIMIT ? OFFSET ?
    `).all(...params, parseInt(limit), offset);

    res.json({
      clients,
      pagination: {
        total: countResult.count,
        page: parseInt(page),
        limit: parseInt(limit),
        pages: Math.ceil(countResult.count / parseInt(limit))
      }
    });
  } catch (err) {
    res.status(500).json({ error: 'خطأ في الخادم' });
  }
});

router.post('/', authenticate, (req, res) => {
  try {
    const { name, phone, governorate, destination, service_type, status, total_amount, paid_amount, notes, assigned_to } = req.body;

    if (!name || !phone) {
      return res.status(400).json({ error: 'الاسم ورقم التليفون مطلوبان' });
    }

    const assignTo = req.user.role === 'sales' ? req.user.id : (assigned_to || req.user.id);

    const result = db.prepare(`
      INSERT INTO clients (name, phone, governorate, destination, service_type, status, total_amount, paid_amount, notes, assigned_to, created_by)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      name, phone, governorate || null, destination || null, service_type || null,
      status || 'new', total_amount || 0, paid_amount || 0, notes || null,
      assignTo, req.user.id
    );

    db.prepare('INSERT INTO activity_log (user_id, action, entity_type, entity_id, details) VALUES (?, ?, ?, ?, ?)').run(
      req.user.id, 'create_client', 'client', result.lastInsertRowid, `إضافة عميل: ${name}`
    );

    const client = db.prepare(`
      SELECT c.*, u.name as assigned_to_name
      FROM clients c LEFT JOIN users u ON c.assigned_to = u.id
      WHERE c.id = ?
    `).get(result.lastInsertRowid);

    res.status(201).json({ client });
  } catch (err) {
    res.status(500).json({ error: 'خطأ في الخادم' });
  }
});

router.get('/:id', authenticate, (req, res) => {
  try {
    const clientId = parseInt(req.params.id);
    const client = db.prepare(`
      SELECT c.*, u.name as assigned_to_name, u.avatar_color as assigned_to_color
      FROM clients c LEFT JOIN users u ON c.assigned_to = u.id
      WHERE c.id = ?
    `).get(clientId);

    if (!client) {
      return res.status(404).json({ error: 'العميل غير موجود' });
    }

    if (req.user.role === 'sales' && client.assigned_to !== req.user.id) {
      return res.status(403).json({ error: 'غير مصرح لك' });
    }

    const followups = db.prepare(`
      SELECT * FROM follow_ups WHERE client_id = ? ORDER BY follow_up_date DESC
    `).all(clientId);

    const activity = db.prepare(`
      SELECT al.*, u.name as user_name
      FROM activity_log al JOIN users u ON al.user_id = u.id
      WHERE al.entity_type = 'client' AND al.entity_id = ?
      ORDER BY al.created_at DESC LIMIT 20
    `).all(clientId);

    res.json({ client, followups, activity });
  } catch (err) {
    res.status(500).json({ error: 'خطأ في الخادم' });
  }
});

router.patch('/:id', authenticate, (req, res) => {
  try {
    const clientId = parseInt(req.params.id);
    const client = db.prepare('SELECT * FROM clients WHERE id = ?').get(clientId);

    if (!client) {
      return res.status(404).json({ error: 'العميل غير موجود' });
    }

    if (req.user.role === 'sales' && client.assigned_to !== req.user.id) {
      return res.status(403).json({ error: 'غير مصرح لك' });
    }

    const { name, phone, governorate, destination, service_type, status, total_amount, paid_amount, notes, assigned_to } = req.body;
    const updates = [];
    const values = [];
    const changes = [];

    if (name !== undefined) { updates.push('name = ?'); values.push(name); }
    if (phone !== undefined) { updates.push('phone = ?'); values.push(phone); }
    if (governorate !== undefined) { updates.push('governorate = ?'); values.push(governorate); }
    if (destination !== undefined) { updates.push('destination = ?'); values.push(destination); }
    if (service_type !== undefined) { updates.push('service_type = ?'); values.push(service_type); }
    if (status !== undefined) {
      updates.push('status = ?'); values.push(status);
      changes.push(`تغيير الحالة إلى ${status}`);
    }
    if (total_amount !== undefined) { updates.push('total_amount = ?'); values.push(total_amount); }
    if (paid_amount !== undefined) {
      updates.push('paid_amount = ?'); values.push(paid_amount);
      changes.push(`تحديث المبلغ المدفوع: ${paid_amount}`);
    }
    if (notes !== undefined) { updates.push('notes = ?'); values.push(notes); }
    if (assigned_to !== undefined && req.user.role === 'owner') {
      updates.push('assigned_to = ?'); values.push(assigned_to);
    }

    if (updates.length === 0) {
      return res.status(400).json({ error: 'لا توجد بيانات للتحديث' });
    }

    updates.push("updated_at = datetime('now')");
    values.push(clientId);

    db.prepare(`UPDATE clients SET ${updates.join(', ')} WHERE id = ?`).run(...values);

    db.prepare('INSERT INTO activity_log (user_id, action, entity_type, entity_id, details) VALUES (?, ?, ?, ?, ?)').run(
      req.user.id, 'update_client', 'client', clientId,
      changes.length > 0 ? changes.join(' | ') : `تحديث بيانات العميل: ${client.name}`
    );

    const updated = db.prepare(`
      SELECT c.*, u.name as assigned_to_name
      FROM clients c LEFT JOIN users u ON c.assigned_to = u.id
      WHERE c.id = ?
    `).get(clientId);

    res.json({ client: updated });
  } catch (err) {
    res.status(500).json({ error: 'خطأ في الخادم' });
  }
});

router.delete('/:id', authenticate, requireRole('owner'), (req, res) => {
  try {
    const clientId = parseInt(req.params.id);
    const client = db.prepare('SELECT * FROM clients WHERE id = ?').get(clientId);
    if (!client) {
      return res.status(404).json({ error: 'العميل غير موجود' });
    }

    db.prepare('DELETE FROM clients WHERE id = ?').run(clientId);
    db.prepare('INSERT INTO activity_log (user_id, action, entity_type, entity_id, details) VALUES (?, ?, ?, ?, ?)').run(
      req.user.id, 'delete_client', 'client', clientId, `حذف العميل: ${client.name}`
    );

    res.json({ message: 'تم حذف العميل' });
  } catch (err) {
    res.status(500).json({ error: 'خطأ في الخادم' });
  }
});

module.exports = router;
