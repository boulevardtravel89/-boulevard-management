const express = require('express');
const db = require('../db');
const { authenticate } = require('../middleware/auth');

const router = express.Router();

router.post('/mark', authenticate, async (req, res) => {
  const { phone, message_id, chat_user_id, status } = req.body;
  if (!phone || !['done', 'pending', 'no'].includes(status)) {
    return res.status(400).json({ error: 'Invalid request' });
  }
  try {
    const existing = await db.get(
      'SELECT id FROM phone_contacts WHERE phone = $1 AND message_id = $2',
      [phone, message_id || null]
    );
    if (existing) {
      await db.run(
        'UPDATE phone_contacts SET status = $1, contacted_by = $2, contacted_at = $3 WHERE id = $4',
        [status, status === 'done' ? req.user.id : null, status === 'done' ? new Date().toISOString() : null, existing.id]
      );
    } else {
      await db.run(
        'INSERT INTO phone_contacts (phone, message_id, chat_user_id, status, contacted_by, contacted_at) VALUES ($1,$2,$3,$4,$5,$6)',
        [phone, message_id || null, chat_user_id || null, status, status === 'done' ? req.user.id : null, status === 'done' ? new Date().toISOString() : null]
      );
    }
    res.json({ ok: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

router.get('/status', authenticate, async (req, res) => {
  const { phones } = req.query;
  if (!phones) return res.json({ statuses: {} });
  try {
    const phoneList = phones.split(',').map(p => p.trim()).filter(Boolean);
    const statuses = {};
    for (const phone of phoneList) {
      const record = await db.get(
        'SELECT pc.status, pc.contacted_by, u.name as contacted_by_name FROM phone_contacts pc LEFT JOIN users u ON u.id = pc.contacted_by WHERE pc.phone = $1 ORDER BY pc.created_at DESC LIMIT 1',
        [phone]
      );
      statuses[phone] = record ? { status: record.status, contacted_by_name: record.contacted_by_name || null } : { status: 'pending' };
    }
    res.json({ statuses });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

router.get('/pending', authenticate, async (req, res) => {
  try {
    const pending = await db.all(`
      SELECT DISTINCT pc.phone, pc.message_id, pc.created_at, m.content, m.sender_id,
        u.name as sender_name
      FROM phone_contacts pc
      LEFT JOIN messages m ON m.id = pc.message_id
      LEFT JOIN users u ON u.id = m.sender_id
      WHERE pc.status = 'pending'
      ORDER BY pc.created_at DESC
    `);
    res.json({ pending });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

module.exports = router;
