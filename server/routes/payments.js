const express = require('express');
const router = express.Router();
const db = require('../db');
const { authenticate, requireRole } = require('../middleware/auth');

router.get('/', authenticate, requireRole('owner'), async (req, res) => {
  try {
    const { month, search, year } = req.query;
    let whereClause = 'WHERE c.paid_amount > 0';
    const params = [];
    let paramIndex = 1;

    if (year) {
      whereClause += ` AND EXTRACT(YEAR FROM c.created_at) = $${paramIndex++}`;
      params.push(parseInt(year));
    }

    if (month) {
      whereClause += ` AND EXISTS (SELECT 1 FROM payments p2 WHERE p2.client_id = c.id AND TO_CHAR(p2.payment_date, 'YYYY-MM') = $${paramIndex++})`;
      params.push(month);
    }

    if (search) {
      whereClause += ` AND (c.name ILIKE $${paramIndex++} OR c.phone ILIKE $${paramIndex++})`;
      params.push(`%${search}%`, `%${search}%`);
    }

    const clients = await db.all(`
      SELECT c.id, c.name, c.phone, c.destination, c.service_type, c.status,
        c.total_amount, c.paid_amount,
        (c.total_amount - c.paid_amount) as remaining,
        (SELECT MAX(p.payment_date) FROM payments p WHERE p.client_id = c.id) as last_payment_date,
        (SELECT COUNT(*) FROM payments p WHERE p.client_id = c.id) as payment_count,
        u.name as assigned_name,
        cr.name as created_by_name
      FROM clients c
      LEFT JOIN users u ON c.assigned_to = u.id
      LEFT JOIN users cr ON c.created_by = cr.id
      ${whereClause}
      ORDER BY (SELECT MAX(p.payment_date) FROM payments p WHERE p.client_id = c.id) DESC NULLS LAST
    `, params);

    const totals = await db.get(`
      SELECT
        COALESCE(SUM(c.total_amount), 0) as total,
        COALESCE(SUM(c.paid_amount), 0) as paid,
        COALESCE(SUM(c.total_amount - c.paid_amount), 0) as remaining,
        COUNT(*) as client_count
      FROM clients c
      ${whereClause}
    `, params);

    res.json({ clients, totals });
  } catch (err) {
    console.error('Payments list error:', err);
    res.status(500).json({ error: 'Server error' });
  }
});

router.get('/:clientId/history', authenticate, requireRole('owner'), async (req, res) => {
  try {
    const payments = await db.all(`
      SELECT p.id, p.amount, p.payment_method, p.payment_date, p.notes,
        u.name as recorded_by_name
      FROM payments p
      LEFT JOIN users u ON p.recorded_by = u.id
      WHERE p.client_id = $1
      ORDER BY p.payment_date DESC
    `, [req.params.clientId]);

    res.json({ payments });
  } catch (err) {
    console.error('Payment history error:', err);
    res.status(500).json({ error: 'Server error' });
  }
});

module.exports = router;
