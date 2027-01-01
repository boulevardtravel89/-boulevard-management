const express = require('express');
const db = require('../db');
const { authenticate, requireRole } = require('../middleware/auth');
const { broadcastDataChanged } = require('../socket');

const router = express.Router();

router.get('/stats', authenticate, async (req, res) => {
  try {
    const { year } = req.query;
    let conditions = [];
    let params = [];
    let paramIndex = 1;

    if (req.user.role !== 'owner') {
      conditions.push(`(c.assigned_to = $${paramIndex} OR c.created_by = $${paramIndex++})`);
      params.push(req.user.id);
    }

    if (year) {
      conditions.push(`EXTRACT(YEAR FROM c.created_at) = $${paramIndex++}`);
      params.push(parseInt(year));
    }

    const whereClause = conditions.length > 0 ? 'WHERE ' + conditions.join(' AND ') : '';

    const total = await db.get(`SELECT COUNT(*) as count FROM clients c ${whereClause}`, params);
    const byStatus = await db.all(`SELECT status, COUNT(*) as count FROM clients c ${whereClause} GROUP BY status`, params);
    const totalRevenue = await db.get(`SELECT COALESCE(SUM(paid_amount), 0) as paid, COALESCE(SUM(total_amount), 0) as total FROM clients c ${whereClause}`, params);

    let thisMonthConditions = [...conditions];
    let thisMonthParams = [...params];
    thisMonthConditions.push(`c.created_at >= DATE_TRUNC('month', CURRENT_DATE)`);
    const thisMonthWhere = thisMonthConditions.length > 0 ? 'WHERE ' + thisMonthConditions.join(' AND ') : '';
    const thisMonth = await db.get(`SELECT COUNT(*) as count FROM clients c ${thisMonthWhere}`, thisMonthParams);

    let perEmployee = [];
    if (req.user.role === 'owner') {
      const yearFilter = year ? ` AND EXTRACT(YEAR FROM c.created_at) = ${parseInt(year)}` : '';
      perEmployee = await db.all(`
        SELECT u.id, u.name, u.avatar_color,
          COUNT(c.id) as total_clients,
          SUM(CASE WHEN c.status IN ('booked', 'paid', 'completed') THEN 1 ELSE 0 END) as converted,
          COALESCE(SUM(c.paid_amount), 0) as revenue
        FROM users u
        LEFT JOIN clients c ON c.assigned_to = u.id${yearFilter}
        WHERE (u.role = 'sales' OR u.role = 'owner') AND u.is_active = TRUE
        GROUP BY u.id, u.name, u.avatar_color
        ORDER BY revenue DESC
      `);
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

router.get('/today-followups', authenticate, async (req, res) => {
  try {
    let followups;
    if (req.user.role === 'owner') {
      followups = await db.all(`
        SELECT f.*, c.name as client_name, c.phone as client_phone, c.destination, c.status as client_status,
          u.name as assigned_to_name, u.avatar_color, f.user_id
        FROM follow_ups f
        JOIN clients c ON f.client_id = c.id
        JOIN users u ON f.user_id = u.id
        WHERE f.follow_up_date = CURRENT_DATE
        ORDER BY f.is_completed ASC, u.name, c.name
      `);
    } else {
      followups = await db.all(`
        SELECT f.*, c.name as client_name, c.phone as client_phone, c.destination, c.status as client_status
        FROM follow_ups f
        JOIN clients c ON f.client_id = c.id
        WHERE f.user_id = $1 AND f.follow_up_date = CURRENT_DATE AND f.is_completed = FALSE
        ORDER BY c.name
      `, [req.user.id]);
    }
    res.json({ followups });
  } catch (err) {
    res.status(500).json({ error: 'خطأ في الخادم' });
  }
});

router.get('/', authenticate, async (req, res) => {
  try {
    const { status, search, assigned_to, period, year, page = 1, limit = 50 } = req.query;
    const offset = (parseInt(page) - 1) * parseInt(limit);
    let conditions = [];
    let params = [];
    let paramIndex = 1;

    if (req.user.role !== 'owner') {
      conditions.push(`(c.assigned_to = $${paramIndex} OR c.created_by = $${paramIndex++})`);
      params.push(req.user.id);
    } else if (assigned_to) {
      conditions.push(`c.assigned_to = $${paramIndex++}`);
      params.push(parseInt(assigned_to));
    }

    if (year) {
      conditions.push(`EXTRACT(YEAR FROM c.created_at) = $${paramIndex++}`);
      params.push(parseInt(year));
    }

    if (status) {
      conditions.push(`c.status = $${paramIndex++}`);
      params.push(status);
    }

    if (search) {
      conditions.push(`(c.name ILIKE $${paramIndex} OR c.phone ILIKE $${paramIndex} OR c.destination ILIKE $${paramIndex} OR c.governorate ILIKE $${paramIndex})`);
      params.push(`%${search}%`);
      paramIndex++;
    }

    if (period === 'this_month') {
      conditions.push(`c.created_at >= DATE_TRUNC('month', CURRENT_DATE)`);
    }

    const whereClause = conditions.length > 0 ? 'WHERE ' + conditions.join(' AND ') : '';

    const countResult = await db.get(`SELECT COUNT(*) as count FROM clients c ${whereClause}`, params);

    const clients = await db.all(`
      SELECT c.*, u.name as assigned_to_name, u.avatar_color as assigned_to_color,
        (SELECT MIN(p.payment_date) FROM payments p WHERE p.client_id = c.id) as first_payment_date,
        (SELECT MAX(p.payment_date) FROM payments p WHERE p.client_id = c.id) as last_payment_date,
        (SELECT COUNT(*) FROM payments p WHERE p.client_id = c.id) as payment_count
      FROM clients c
      LEFT JOIN users u ON c.assigned_to = u.id
      ${whereClause}
      ORDER BY c.updated_at DESC
      LIMIT $${paramIndex++} OFFSET $${paramIndex++}
    `, [...params, parseInt(limit), offset]);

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

router.post('/', authenticate, async (req, res) => {
  try {
    const { name, phone: rawPhone, governorate, destination, service_type, status, total_amount, paid_amount, payment_method, notes, assigned_to, follow_up_date, follow_up_reason } = req.body;
    const phone = (rawPhone || '').replace(/[\s\- ]/g, '');

    if (!name || !phone) {
      return res.status(400).json({ error: 'الاسم ورقم التليفون مطلوبان' });
    }

    const existing = await db.get(`
      SELECT r.*, u.name as registered_by_name, a.name as assigned_to_name
      FROM client_registry r
      LEFT JOIN users u ON r.registered_by = u.id
      LEFT JOIN users a ON r.assigned_to = a.id
      WHERE r.phone = $1
    `, [phone]);
    if (existing && req.user.role !== 'owner') {
      return res.status(409).json({
        error: 'duplicate_phone',
        message: `الرقم ده متسجل قبل كده تبع ${existing.assigned_to_name || existing.registered_by_name || 'موظف'}`,
        registry: {
          name: existing.name,
          phone: existing.phone,
          registered_by_name: existing.registered_by_name,
          assigned_to_name: existing.assigned_to_name,
          registered_at: existing.registered_at,
        }
      });
    }

    const assignTo = req.user.role === 'sales' ? req.user.id : (assigned_to || req.user.id);

    const submissionDate = (paid_amount && parseFloat(paid_amount) > 0) ? new Date().toISOString().split('T')[0] : null;

    const result = await db.run(`
      INSERT INTO clients (name, phone, governorate, destination, service_type, status, total_amount, paid_amount, notes, assigned_to, created_by, submission_date)
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12) RETURNING id
    `, [name, phone, governorate || null, destination || null, service_type || null, status || 'new', total_amount || 0, paid_amount || 0, notes || null, assignTo, req.user.id, submissionDate]);
    const newId = result.rows[0].id;

    if (paid_amount && parseFloat(paid_amount) > 0) {
      await db.run(
        `INSERT INTO payments (client_id, amount, payment_method, payment_date, notes, recorded_by) VALUES ($1, $2, $3, CURRENT_DATE, $4, $5)`,
        [newId, parseFloat(paid_amount), payment_method || 'cash', '', req.user.id]
      );
    }

    if (follow_up_date) {
      const followUpUserId = req.user.role === 'sales' ? req.user.id : (assignTo || req.user.id);
      await db.run(
        `INSERT INTO follow_ups (client_id, user_id, follow_up_date, reason) VALUES ($1, $2, $3, $4)`,
        [newId, followUpUserId, follow_up_date, follow_up_reason || null]
      );
    }

    await db.run('INSERT INTO activity_log (user_id, action, entity_type, entity_id, details) VALUES ($1, $2, $3, $4, $5)',
      [req.user.id, 'create_client', 'client', newId, `إضافة عميل: ${name}`]);

    try {
      await db.run(
        `INSERT INTO client_registry (client_id, name, phone, governorate, destination, service_type, registered_by, assigned_to, notes)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
         ON CONFLICT (phone) DO UPDATE SET client_id = $1, name = $2, assigned_to = $8`,
        [newId, name, phone, governorate || null, destination || null, service_type || null, req.user.id, assignTo, notes || null]
      );
    } catch(e) { console.error('Registry log:', e.message); }

    const client = await db.get(`
      SELECT c.*, u.name as assigned_to_name
      FROM clients c LEFT JOIN users u ON c.assigned_to = u.id
      WHERE c.id = $1
    `, [newId]);

    broadcastDataChanged('clients', 'create', req.user.id);
    res.status(201).json({ client });
  } catch (err) {
    res.status(500).json({ error: 'خطأ في الخادم' });
  }
});

router.get('/:id', authenticate, async (req, res) => {
  try {
    const clientId = parseInt(req.params.id);
    const client = await db.get(`
      SELECT c.*, u.name as assigned_to_name, u.avatar_color as assigned_to_color
      FROM clients c LEFT JOIN users u ON c.assigned_to = u.id
      WHERE c.id = $1
    `, [clientId]);

    if (!client) {
      return res.status(404).json({ error: 'العميل غير موجود' });
    }

    if (req.user.role !== 'owner' && client.assigned_to !== req.user.id && client.created_by !== req.user.id) {
      return res.status(403).json({ error: 'غير مصرح لك' });
    }

    const followups = await db.all('SELECT * FROM follow_ups WHERE client_id = $1 ORDER BY follow_up_date DESC', [clientId]);
    const activity = await db.all(`
      SELECT al.*, u.name as user_name
      FROM activity_log al JOIN users u ON al.user_id = u.id
      WHERE al.entity_type = 'client' AND al.entity_id = $1
      ORDER BY al.created_at DESC LIMIT 20
    `, [clientId]);

    const payments = await db.all(`
      SELECT p.*, u.name as recorded_by_name
      FROM payments p LEFT JOIN users u ON p.recorded_by = u.id
      WHERE p.client_id = $1
      ORDER BY p.payment_date DESC, p.created_at DESC
    `, [clientId]);

    res.json({ client, followups, activity, payments });
  } catch (err) {
    res.status(500).json({ error: 'خطأ في الخادم' });
  }
});

router.patch('/:id', authenticate, async (req, res) => {
  try {
    const clientId = parseInt(req.params.id);
    const client = await db.get('SELECT * FROM clients WHERE id = $1', [clientId]);

    if (!client) {
      return res.status(404).json({ error: 'العميل غير موجود' });
    }

    if (req.user.role !== 'owner' && client.assigned_to !== req.user.id && client.created_by !== req.user.id) {
      return res.status(403).json({ error: 'غير مصرح لك' });
    }

    const { name, phone: rawPhone, governorate, destination, service_type, status, total_amount, paid_amount, notes, assigned_to } = req.body;
    const phone = rawPhone !== undefined ? (rawPhone || '').replace(/[\s\- ]/g, '') : undefined;
    const updates = [];
    const values = [];
    const changes = [];
    let paramIndex = 1;

    if (name !== undefined) { updates.push(`name = $${paramIndex++}`); values.push(name); }
    if (phone !== undefined) { updates.push(`phone = $${paramIndex++}`); values.push(phone); }
    if (governorate !== undefined) { updates.push(`governorate = $${paramIndex++}`); values.push(governorate); }
    if (destination !== undefined) { updates.push(`destination = $${paramIndex++}`); values.push(destination); }
    if (service_type !== undefined) { updates.push(`service_type = $${paramIndex++}`); values.push(service_type); }
    if (status !== undefined) {
      updates.push(`status = $${paramIndex++}`); values.push(status);
      changes.push(`تغيير الحالة إلى ${status}`);
    }
    if (total_amount !== undefined) { updates.push(`total_amount = $${paramIndex++}`); values.push(total_amount); }
    if (paid_amount !== undefined) {
      updates.push(`paid_amount = $${paramIndex++}`); values.push(paid_amount);
      changes.push(`تحديث المبلغ المدفوع: ${paid_amount}`);
      if (parseFloat(paid_amount) > 0 && (!client.paid_amount || parseFloat(client.paid_amount) === 0) && !client.submission_date) {
        updates.push(`submission_date = $${paramIndex++}`); values.push(new Date().toISOString().split('T')[0]);
      }
    }
    if (notes !== undefined) { updates.push(`notes = $${paramIndex++}`); values.push(notes); }
    if (assigned_to !== undefined && req.user.role === 'owner') {
      updates.push(`assigned_to = $${paramIndex++}`); values.push(assigned_to);
    }

    if (updates.length === 0) {
      return res.status(400).json({ error: 'لا توجد بيانات للتحديث' });
    }

    updates.push('updated_at = NOW()');
    values.push(clientId);

    await db.run(`UPDATE clients SET ${updates.join(', ')} WHERE id = $${paramIndex}`, values);

    await db.run('INSERT INTO activity_log (user_id, action, entity_type, entity_id, details) VALUES ($1, $2, $3, $4, $5)',
      [req.user.id, 'update_client', 'client', clientId, changes.length > 0 ? changes.join(' | ') : `تحديث بيانات العميل: ${client.name}`]);

    const updated = await db.get(`
      SELECT c.*, u.name as assigned_to_name
      FROM clients c LEFT JOIN users u ON c.assigned_to = u.id
      WHERE c.id = $1
    `, [clientId]);

    broadcastDataChanged('clients', 'update', req.user.id);
    res.json({ client: updated });
  } catch (err) {
    res.status(500).json({ error: 'خطأ في الخادم' });
  }
});

router.post('/:id/payments', authenticate, async (req, res) => {
  try {
    const clientId = parseInt(req.params.id);
    const client = await db.get('SELECT * FROM clients WHERE id = $1', [clientId]);

    if (!client) {
      return res.status(404).json({ error: 'العميل غير موجود' });
    }

    if (req.user.role !== 'owner' && client.assigned_to !== req.user.id && client.created_by !== req.user.id) {
      return res.status(403).json({ error: 'غير مصرح لك' });
    }

    const { amount, payment_method, notes } = req.body;
    const payAmount = parseFloat(amount);

    if (!payAmount || payAmount <= 0) {
      return res.status(400).json({ error: 'المبلغ مطلوب ويجب أن يكون أكبر من صفر' });
    }

    await db.run(
      `INSERT INTO payments (client_id, amount, payment_method, payment_date, notes, recorded_by)
       VALUES ($1, $2, $3, CURRENT_DATE, $4, $5)`,
      [clientId, payAmount, payment_method || 'cash', notes || '', req.user.id]
    );

    const newPaid = parseFloat(client.paid_amount || 0) + payAmount;
    const updates = [`paid_amount = $1`, 'updated_at = NOW()'];
    const values = [newPaid];
    let paramIndex = 2;

    if (!client.submission_date && newPaid > 0) {
      updates.push(`submission_date = $${paramIndex++}`);
      values.push(new Date().toISOString().split('T')[0]);
    }

    values.push(clientId);
    await db.run(`UPDATE clients SET ${updates.join(', ')} WHERE id = $${paramIndex}`, values);

    await db.run('INSERT INTO activity_log (user_id, action, entity_type, entity_id, details) VALUES ($1, $2, $3, $4, $5)',
      [req.user.id, 'add_payment', 'client', clientId, `إضافة دفعة ${Math.round(payAmount).toLocaleString('en-US')} ج.م للعميل ${client.name}`]);

    const updated = await db.get(`
      SELECT c.*, u.name as assigned_to_name
      FROM clients c LEFT JOIN users u ON c.assigned_to = u.id
      WHERE c.id = $1
    `, [clientId]);

    const payments = await db.all(`
      SELECT p.*, u.name as recorded_by_name
      FROM payments p LEFT JOIN users u ON p.recorded_by = u.id
      WHERE p.client_id = $1
      ORDER BY p.payment_date DESC, p.created_at DESC
    `, [clientId]);

    broadcastDataChanged('clients', 'update', req.user.id);
    res.status(201).json({ client: updated, payments });
  } catch (err) {
    console.error('Add payment error:', err.message);
    res.status(500).json({ error: 'خطأ في الخادم' });
  }
});

router.delete('/:id', authenticate, requireRole('owner'), async (req, res) => {
  try {
    const clientId = parseInt(req.params.id);
    const client = await db.get('SELECT * FROM clients WHERE id = $1', [clientId]);
    if (!client) {
      return res.status(404).json({ error: 'العميل غير موجود' });
    }

    await db.run('DELETE FROM clients WHERE id = $1', [clientId]);
    await db.run('INSERT INTO activity_log (user_id, action, entity_type, entity_id, details) VALUES ($1, $2, $3, $4, $5)',
      [req.user.id, 'delete_client', 'client', clientId, `حذف العميل: ${client.name}`]);

    broadcastDataChanged('clients', 'delete', req.user.id);
    res.json({ message: 'تم حذف العميل' });
  } catch (err) {
    res.status(500).json({ error: 'خطأ في الخادم' });
  }
});

module.exports = router;
