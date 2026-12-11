const express = require('express');
const db = require('../db');
const { authenticate, requireRole } = require('../middleware/auth');

const router = express.Router();

router.get('/', authenticate, requireRole('owner'), async (req, res) => {
  try {
    const { search, sort } = req.query;
    let where = '';
    const params = [];
    if (search) {
      params.push(`%${search}%`);
      where = `WHERE r.name ILIKE $1 OR r.phone ILIKE $1`;
    }
    const orderBy = sort === 'name' ? 'r.name ASC' : 'r.registered_at DESC';
    const entries = await db.all(`
      SELECT r.*,
        reg.name as registered_by_name,
        asg.name as assigned_to_name,
        c.status as client_status,
        c.paid_amount as client_paid,
        c.total_amount as client_total
      FROM client_registry r
      LEFT JOIN users reg ON r.registered_by = reg.id
      LEFT JOIN users asg ON r.assigned_to = asg.id
      LEFT JOIN clients c ON r.client_id = c.id
      ${where}
      ORDER BY ${orderBy}
    `, params);
    res.json({ entries, total: entries.length });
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
