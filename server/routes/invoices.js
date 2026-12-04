const express = require('express');
const router = express.Router();
const db = require('../db');
const { authenticate, requireRole } = require('../middleware/auth');

router.get('/:clientId', authenticate, async (req, res) => {
  try {
    const client = await db.get(`
      SELECT c.*, u.name as assigned_name, cr.name as created_by_name
      FROM clients c
      LEFT JOIN users u ON c.assigned_to = u.id
      LEFT JOIN users cr ON c.created_by = cr.id
      WHERE c.id = $1
    `, [req.params.clientId]);

    if (!client) return res.status(404).json({ error: 'Client not found' });

    if (req.user.role !== 'owner' && client.assigned_to !== req.user.id && client.created_by !== req.user.id) {
      return res.status(403).json({ error: 'Not authorized' });
    }

    const payments = await db.all(`
      SELECT p.*, u.name as recorded_by_name
      FROM payments p
      LEFT JOIN users u ON p.recorded_by = u.id
      WHERE p.client_id = $1
      ORDER BY p.payment_date ASC
    `, [req.params.clientId]);

    const invoiceNumber = `BT-${new Date().getFullYear()}-${String(client.id).padStart(4, '0')}`;

    res.json({ client, payments, invoiceNumber });
  } catch (err) {
    console.error('Invoice error:', err);
    res.status(500).json({ error: 'Server error' });
  }
});

module.exports = router;
