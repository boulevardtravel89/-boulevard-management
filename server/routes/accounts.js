const express = require('express');
const router = express.Router();
const db = require('../db');
const { authenticate } = require('../middleware/auth');

router.get('/summary', authenticate, async (req, res) => {
  try {
    const { user } = req;
    let employees;

    if (user.role === 'owner') {
      employees = await db.all(
        `SELECT id, name, avatar_color, role FROM users WHERE role IN ('sales','moderator') AND is_active = true ORDER BY name`
      );
      employees.unshift({ id: user.id, name: user.name, avatar_color: user.avatar_color, role: 'owner' });
    } else {
      employees = [{ id: user.id, name: user.name, avatar_color: user.avatar_color, role: user.role }];
    }

    const result = [];

    for (const emp of employees) {
      const clients = await db.all(
        `SELECT c.id, c.name, c.phone, c.destination, c.service_type, c.total_amount,
                COALESCE((SELECT SUM(p.amount) FROM payments p WHERE p.client_id = c.id), 0) as paid_amount
         FROM clients c
         WHERE c.assigned_to = $1 OR c.created_by = $1
         ORDER BY c.created_at DESC`,
        [emp.id]
      );

      const seen = new Set();
      const uniqueClients = clients.filter(c => {
        if (seen.has(c.id)) return false;
        seen.add(c.id);
        return true;
      });

      const totalRevenue = uniqueClients.reduce((s, c) => s + (c.total_amount || 0), 0);
      const totalPaid = uniqueClients.reduce((s, c) => s + c.paid_amount, 0);
      const totalRemaining = totalRevenue - totalPaid;

      result.push({
        employee: emp,
        clients: uniqueClients.map(c => ({
          ...c,
          remaining: (c.total_amount || 0) - c.paid_amount,
        })),
        totals: { totalRevenue, totalPaid, totalRemaining, clientCount: uniqueClients.length },
      });
    }

    res.json({ accounts: result });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/payments/:clientId', authenticate, async (req, res) => {
  try {
    const { user } = req;
    const { clientId } = req.params;

    if (user.role !== 'owner') {
      const client = await db.get(
        'SELECT id FROM clients WHERE id = $1 AND (assigned_to = $2 OR created_by = $2)',
        [clientId, user.id]
      );
      if (!client) return res.status(403).json({ error: 'Access denied' });
    }

    const payments = await db.all(
      `SELECT p.*, u.name as recorded_by_name
       FROM payments p LEFT JOIN users u ON p.recorded_by = u.id
       WHERE p.client_id = $1 ORDER BY p.payment_date DESC, p.created_at DESC`,
      [clientId]
    );

    const client = await db.get(
      'SELECT id, name, total_amount FROM clients WHERE id = $1',
      [clientId]
    );

    res.json({ payments, client });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/payments', authenticate, async (req, res) => {
  try {
    const { client_id, amount, payment_date, notes } = req.body;
    const { user } = req;

    if (!client_id || !amount || amount <= 0) {
      return res.status(400).json({ error: 'Invalid payment data' });
    }

    if (user.role !== 'owner') {
      const client = await db.get(
        'SELECT id FROM clients WHERE id = $1 AND (assigned_to = $2 OR created_by = $2)',
        [client_id, user.id]
      );
      if (!client) return res.status(403).json({ error: 'Access denied' });
    }

    const payment = await db.get(
      `INSERT INTO payments (client_id, amount, payment_date, notes, recorded_by)
       VALUES ($1, $2, $3, $4, $5) RETURNING *`,
      [client_id, amount, payment_date || new Date().toISOString().split('T')[0], notes || '', user.id]
    );

    const totalPaid = await db.get(
      'SELECT COALESCE(SUM(amount), 0) as total FROM payments WHERE client_id = $1',
      [client_id]
    );
    await db.run(
      'UPDATE clients SET paid_amount = $1, updated_at = NOW() WHERE id = $2',
      [totalPaid.total, client_id]
    );

    res.json({ payment });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.delete('/payments/:paymentId', authenticate, async (req, res) => {
  try {
    const { user } = req;
    const { paymentId } = req.params;

    const payment = await db.get('SELECT * FROM payments WHERE id = $1', [paymentId]);
    if (!payment) return res.status(404).json({ error: 'Payment not found' });

    if (user.role !== 'owner' && payment.recorded_by !== user.id) {
      return res.status(403).json({ error: 'Access denied' });
    }

    await db.run('DELETE FROM payments WHERE id = $1', [paymentId]);

    const totalPaid = await db.get(
      'SELECT COALESCE(SUM(amount), 0) as total FROM payments WHERE client_id = $1',
      [payment.client_id]
    );
    await db.run(
      'UPDATE clients SET paid_amount = $1, updated_at = NOW() WHERE id = $2',
      [totalPaid.total, payment.client_id]
    );

    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
