const express = require('express');
const db = require('../db');
const { authenticate, requireRole } = require('../middleware/auth');

const router = express.Router();

router.get('/', authenticate, requireRole('owner'), async (req, res) => {
  try {
    const { search, employee } = req.query;
    const conditions = [];
    const params = [];
    let idx = 1;

    if (search) {
      conditions.push(`(r.name ILIKE $${idx} OR r.phone ILIKE $${idx})`);
      params.push(`%${search}%`);
      idx++;
    }
    if (employee) {
      conditions.push(`r.assigned_to = $${idx}`);
      params.push(parseInt(employee));
      idx++;
    }

    const where = conditions.length ? 'WHERE ' + conditions.join(' AND ') : '';
    const entries = await db.all(`
      SELECT r.*,
        reg.name as registered_by_name, reg.avatar_color as registered_by_color,
        asg.name as assigned_to_name, asg.avatar_color as assigned_to_color,
        c.status as client_status,
        c.paid_amount as client_paid,
        c.total_amount as client_total
      FROM client_registry r
      LEFT JOIN users reg ON r.registered_by = reg.id
      LEFT JOIN users asg ON r.assigned_to = asg.id
      LEFT JOIN clients c ON r.client_id = c.id
      ${where}
      ORDER BY r.registered_at DESC
    `, params);

    const employeeStats = await db.all(`
      SELECT
        u.id, u.name, u.avatar_color,
        COUNT(r.id) as client_count,
        COALESCE(SUM(c.total_amount), 0) as total_revenue,
        COALESCE(SUM(c.paid_amount), 0) as total_paid
      FROM users u
      LEFT JOIN client_registry r ON r.assigned_to = u.id
      LEFT JOIN clients c ON r.client_id = c.id
      WHERE u.role IN ('sales', 'owner', 'moderator') AND u.is_active = true
      GROUP BY u.id, u.name, u.avatar_color
      ORDER BY client_count DESC
    `);

    const totalClients = await db.get('SELECT COUNT(*) as cnt FROM client_registry');

    res.json({
      entries,
      total: parseInt(totalClients.cnt),
      filtered: entries.length,
      employeeStats,
    });
  } catch (err) {
    res.status(500).json({ error: 'خطأ في الخادم' });
  }
});

router.get('/export', authenticate, requireRole('owner'), async (req, res) => {
  try {
    const entries = await db.all(`
      SELECT r.name, r.phone, r.governorate, r.destination, r.service_type,
        r.registered_at, r.notes,
        reg.name as registered_by_name,
        asg.name as assigned_to_name,
        c.status as client_status,
        c.total_amount, c.paid_amount
      FROM client_registry r
      LEFT JOIN users reg ON r.registered_by = reg.id
      LEFT JOIN users asg ON r.assigned_to = asg.id
      LEFT JOIN clients c ON r.client_id = c.id
      ORDER BY r.registered_at DESC
    `);

    const header = 'Name,Phone,Governorate,Destination,Service,Registered By,Assigned To,Date,Status,Total,Paid';
    const rows = entries.map(e => {
      const date = e.registered_at ? new Date(e.registered_at).toISOString().split('T')[0] : '';
      return [
        `"${(e.name || '').replace(/"/g, '""')}"`,
        e.phone,
        e.governorate || '',
        e.destination || '',
        `"${(e.service_type || '').replace(/"/g, '""')}"`,
        `"${(e.registered_by_name || '').replace(/"/g, '""')}"`,
        `"${(e.assigned_to_name || '').replace(/"/g, '""')}"`,
        date,
        e.client_status || '',
        e.total_amount || 0,
        e.paid_amount || 0,
      ].join(',');
    });

    const csv = '﻿' + header + '\n' + rows.join('\n');
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="client_registry.csv"');
    res.send(csv);
  } catch (err) {
    res.status(500).json({ error: 'خطأ في الخادم' });
  }
});

router.get('/check-phone/:phone', authenticate, async (req, res) => {
  try {
    const phone = (req.params.phone || '').replace(/[\s\- ]/g, '');
    if (!phone) return res.json({ exists: false });
    const entry = await db.get(`
      SELECT r.*, u.name as registered_by_name, a.name as assigned_to_name
      FROM client_registry r
      LEFT JOIN users u ON r.registered_by = u.id
      LEFT JOIN users a ON r.assigned_to = a.id
      WHERE r.phone = $1
    `, [phone]);
    if (entry) {
      res.json({
        exists: true,
        registered_by_name: entry.registered_by_name,
        assigned_to_name: entry.assigned_to_name,
        name: entry.name,
        registered_at: entry.registered_at,
        phone: entry.phone,
      });
    } else {
      res.json({ exists: false });
    }
  } catch (err) {
    res.status(500).json({ error: 'خطأ في الخادم' });
  }
});

module.exports = router;
