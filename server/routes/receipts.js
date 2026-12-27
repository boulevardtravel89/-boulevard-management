const express = require('express');
const db = require('../db');
const { authenticate, requireRole } = require('../middleware/auth');

const router = express.Router();

router.post('/', authenticate, async (req, res) => {
  try {
    const { client_id, amount, image_data, payment_method, client_name } = req.body;

    if (!image_data) {
      return res.status(400).json({ error: 'صورة الإيصال مطلوبة' });
    }

    const result = await db.run(
      `INSERT INTO receipts (client_id, amount, image_data, payment_method, uploaded_by, client_name)
       VALUES ($1, $2, $3, $4, $5, $6) RETURNING id`,
      [client_id || null, parseFloat(amount) || 0, image_data, payment_method || null, req.user.id, client_name || null]
    );

    res.status(201).json({ receipt: { id: result.rows[0].id } });
  } catch (err) {
    console.error('Upload receipt error:', err.message);
    res.status(500).json({ error: 'خطأ في رفع الإيصال' });
  }
});

router.get('/daily', authenticate, requireRole('owner'), async (req, res) => {
  try {
    const { date } = req.query;
    let dateFilter = '';
    let params = [];

    if (date) {
      dateFilter = 'WHERE r.created_at::date = $1';
      params = [date];
    }

    const receipts = await db.all(`
      SELECT r.id, r.client_id, r.amount, r.payment_method, r.client_name,
        r.created_at, u.name as uploaded_by_name, u.avatar_color,
        c.name as linked_client_name, c.phone as client_phone
      FROM receipts r
      LEFT JOIN users u ON r.uploaded_by = u.id
      LEFT JOIN clients c ON r.client_id = c.id
      ${dateFilter}
      ORDER BY r.created_at DESC
    `, params);

    const grouped = {};
    for (const r of receipts) {
      const day = r.created_at.toISOString().split('T')[0];
      if (!grouped[day]) grouped[day] = [];
      grouped[day].push(r);
    }

    res.json({ receipts, grouped });
  } catch (err) {
    console.error('Daily receipts error:', err.message);
    res.status(500).json({ error: 'خطأ في جلب الإيصالات' });
  }
});

router.get('/:id/image', authenticate, async (req, res) => {
  try {
    const receipt = await db.get('SELECT image_data FROM receipts WHERE id = $1', [parseInt(req.params.id)]);
    if (!receipt) {
      return res.status(404).json({ error: 'الإيصال غير موجود' });
    }
    res.json({ image_data: receipt.image_data });
  } catch (err) {
    res.status(500).json({ error: 'خطأ في جلب الصورة' });
  }
});

router.delete('/:id', authenticate, requireRole('owner'), async (req, res) => {
  try {
    await db.run('DELETE FROM receipts WHERE id = $1', [parseInt(req.params.id)]);
    res.json({ message: 'تم حذف الإيصال' });
  } catch (err) {
    res.status(500).json({ error: 'خطأ في حذف الإيصال' });
  }
});

module.exports = router;
