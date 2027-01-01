const express = require('express');
const db = require('../db');
const { authenticate, requireRole } = require('../middleware/auth');

const router = express.Router();

router.get('/', authenticate, requireRole('owner'), async (req, res) => {
  try {
    const { month, type, category, year } = req.query;
    let conditions = ['user_id = $1'];
    let params = [req.user.id];
    let idx = 2;

    if (year && !month) {
      conditions.push(`EXTRACT(YEAR FROM entry_date) = $${idx++}`);
      params.push(parseInt(year));
    }

    if (month) {
      conditions.push(`TO_CHAR(entry_date, 'YYYY-MM') = $${idx++}`);
      params.push(month);
    }
    if (type) {
      conditions.push(`type = $${idx++}`);
      params.push(type);
    }
    if (category) {
      conditions.push(`category = $${idx++}`);
      params.push(category);
    }

    const where = conditions.length ? 'WHERE ' + conditions.join(' AND ') : '';
    const entries = await db.all(`SELECT * FROM cashier_entries ${where} ORDER BY entry_date DESC, created_at DESC`, params);
    res.json({ entries });
  } catch (err) {
    res.status(500).json({ error: 'خطأ في الخادم' });
  }
});

router.get('/summary', authenticate, requireRole('owner'), async (req, res) => {
  try {
    const { month, year } = req.query;
    let extraFilter = '';
    const params = [req.user.id];
    let idx = 2;
    if (month) {
      extraFilter += ` AND TO_CHAR(entry_date, 'YYYY-MM') = $${idx++}`;
      params.push(month);
    } else if (year) {
      extraFilter += ` AND EXTRACT(YEAR FROM entry_date) = $${idx++}`;
      params.push(parseInt(year));
    }
    const monthFilter = extraFilter;

    const totals = await db.get(`
      SELECT
        COALESCE(SUM(CASE WHEN type = 'income' THEN amount ELSE 0 END), 0) as total_income,
        COALESCE(SUM(CASE WHEN type = 'expense' THEN amount ELSE 0 END), 0) as total_expense
      FROM cashier_entries WHERE user_id = $1 ${monthFilter}
    `, params);

    const byCategory = await db.all(`
      SELECT type, category, SUM(amount) as total, COUNT(*) as count
      FROM cashier_entries WHERE user_id = $1 ${monthFilter}
      GROUP BY type, category ORDER BY total DESC
    `, params);

    const byDay = await db.all(`
      SELECT entry_date, type, SUM(amount) as total
      FROM cashier_entries WHERE user_id = $1 ${monthFilter}
      GROUP BY entry_date, type ORDER BY entry_date DESC
    `, params);

    const months = await db.all(`
      SELECT TO_CHAR(entry_date, 'YYYY-MM') as month,
        COALESCE(SUM(CASE WHEN type = 'income' THEN amount ELSE 0 END), 0) as income,
        COALESCE(SUM(CASE WHEN type = 'expense' THEN amount ELSE 0 END), 0) as expense
      FROM cashier_entries WHERE user_id = $1
      GROUP BY TO_CHAR(entry_date, 'YYYY-MM')
      ORDER BY month DESC LIMIT 12
    `, [req.user.id]);

    res.json({
      totals: { income: totals.total_income, expense: totals.total_expense, balance: totals.total_income - totals.total_expense },
      byCategory,
      byDay,
      months,
    });
  } catch (err) {
    res.status(500).json({ error: 'خطأ في الخادم' });
  }
});

router.get('/suggestions', authenticate, requireRole('owner'), async (req, res) => {
  try {
    const { category } = req.query;
    let query, params;
    if (category) {
      query = `SELECT DISTINCT description FROM cashier_entries WHERE user_id = $1 AND category = $2 AND description IS NOT NULL AND description != '' ORDER BY description`;
      params = [req.user.id, category];
    } else {
      query = `SELECT DISTINCT description FROM cashier_entries WHERE user_id = $1 AND description IS NOT NULL AND description != '' ORDER BY description`;
      params = [req.user.id];
    }
    const rows = await db.all(query, params);
    res.json({ suggestions: rows.map(r => r.description) });
  } catch (err) {
    res.status(500).json({ error: 'خطأ في الخادم' });
  }
});

router.post('/', authenticate, requireRole('owner'), async (req, res) => {
  try {
    const { type, category, amount, description, entry_date } = req.body;
    if (!type || !category || !amount || parseFloat(amount) <= 0) {
      return res.status(400).json({ error: 'بيانات ناقصة' });
    }
    const result = await db.run(
      'INSERT INTO cashier_entries (user_id, type, category, amount, description, entry_date) VALUES ($1, $2, $3, $4, $5, $6) RETURNING *',
      [req.user.id, type, category, parseFloat(amount), description || null, entry_date || new Date().toISOString().split('T')[0]]
    );
    res.status(201).json({ entry: result.rows[0] });
  } catch (err) {
    res.status(500).json({ error: 'خطأ في الخادم' });
  }
});

router.put('/:id', authenticate, requireRole('owner'), async (req, res) => {
  try {
    const entry = await db.get('SELECT * FROM cashier_entries WHERE id = $1 AND user_id = $2', [req.params.id, req.user.id]);
    if (!entry) return res.status(404).json({ error: 'غير موجود' });
    const { amount, description, category } = req.body;
    const newAmount = amount !== undefined ? parseFloat(amount) : entry.amount;
    const newDesc = description !== undefined ? (description || null) : entry.description;
    const newCat = category || entry.category;
    if (newAmount <= 0) return res.status(400).json({ error: 'مبلغ غير صحيح' });
    const updated = await db.run(
      'UPDATE cashier_entries SET amount = $1, description = $2, category = $3 WHERE id = $4 RETURNING *',
      [newAmount, newDesc, newCat, req.params.id]
    );
    res.json({ entry: updated.rows[0] });
  } catch (err) {
    res.status(500).json({ error: 'خطأ في الخادم' });
  }
});

router.delete('/:id', authenticate, requireRole('owner'), async (req, res) => {
  try {
    const entry = await db.get('SELECT * FROM cashier_entries WHERE id = $1 AND user_id = $2', [req.params.id, req.user.id]);
    if (!entry) return res.status(404).json({ error: 'غير موجود' });
    await db.run('DELETE FROM cashier_entries WHERE id = $1', [req.params.id]);
    res.json({ message: 'تم الحذف' });
  } catch (err) {
    res.status(500).json({ error: 'خطأ في الخادم' });
  }
});

module.exports = router;
