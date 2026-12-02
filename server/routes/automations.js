const express = require('express');
const db = require('../db');
const { authenticate } = require('../middleware/auth');

const router = express.Router();

router.get('/', authenticate, async (req, res) => {
  try {
    const rules = await db.all(`
      SELECT r.*,
        (SELECT COUNT(*) FROM automation_logs WHERE rule_id = r.id) as total_runs,
        (SELECT COUNT(*) FROM automation_logs WHERE rule_id = r.id AND created_at >= CURRENT_DATE) as runs_today,
        (SELECT MAX(created_at) FROM automation_logs WHERE rule_id = r.id) as last_run_at
      FROM automation_rules r
      ORDER BY r.id ASC
    `);
    res.json({ rules });
  } catch (err) {
    res.status(500).json({ error: 'خطأ في الخادم' });
  }
});

router.get('/stats', authenticate, async (req, res) => {
  try {
    const activeCount = await db.get('SELECT COUNT(*) as count FROM automation_rules WHERE is_active = TRUE');
    const todayRuns = await db.get('SELECT COUNT(*) as count FROM automation_logs WHERE created_at >= CURRENT_DATE');
    const lastRun = await db.get('SELECT MAX(created_at) as last_run_at FROM automation_logs');
    res.json({
      rules_active: activeCount.count,
      total_runs_today: todayRuns.count,
      last_run_at: lastRun.last_run_at,
    });
  } catch (err) {
    res.status(500).json({ error: 'خطأ في الخادم' });
  }
});

router.get('/logs', authenticate, async (req, res) => {
  try {
    const ruleId = req.query.rule_id ? parseInt(req.query.rule_id) : null;
    const limit = Math.min(parseInt(req.query.limit) || 50, 200);
    let query = `
      SELECT l.*, r.name as rule_name, r.name_ar as rule_name_ar
      FROM automation_logs l
      LEFT JOIN automation_rules r ON l.rule_id = r.id
    `;
    const params = [];
    if (ruleId) {
      query += ' WHERE l.rule_id = $1';
      params.push(ruleId);
    }
    query += ' ORDER BY l.created_at DESC LIMIT $' + (params.length + 1);
    params.push(limit);
    const logs = await db.all(query, params);
    res.json({ logs });
  } catch (err) {
    res.status(500).json({ error: 'خطأ في الخادم' });
  }
});

router.put('/:id/toggle', authenticate, async (req, res) => {
  try {
    if (req.user.role !== 'owner') return res.status(403).json({ error: 'غير مسموح' });
    const id = parseInt(req.params.id);
    const rule = await db.get('SELECT id, is_active FROM automation_rules WHERE id = $1', [id]);
    if (!rule) return res.status(404).json({ error: 'القاعدة غير موجودة' });
    await db.run('UPDATE automation_rules SET is_active = $1, updated_at = NOW() WHERE id = $2', [!rule.is_active, id]);
    res.json({ success: true, is_active: !rule.is_active });
  } catch (err) {
    res.status(500).json({ error: 'خطأ في الخادم' });
  }
});

router.put('/:id/config', authenticate, async (req, res) => {
  try {
    if (req.user.role !== 'owner') return res.status(403).json({ error: 'غير مسموح' });
    const id = parseInt(req.params.id);
    const { config } = req.body;
    if (!config || typeof config !== 'object') return res.status(400).json({ error: 'الإعدادات مطلوبة' });
    await db.run('UPDATE automation_rules SET config = $1::jsonb, updated_at = NOW() WHERE id = $2', [JSON.stringify(config), id]);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: 'خطأ في الخادم' });
  }
});

router.post('/run/:id', authenticate, async (req, res) => {
  try {
    if (req.user.role !== 'owner') return res.status(403).json({ error: 'غير مسموح' });
    const id = parseInt(req.params.id);
    const rule = await db.get('SELECT * FROM automation_rules WHERE id = $1', [id]);
    if (!rule) return res.status(404).json({ error: 'القاعدة غير موجودة' });

    const { runSingleRule } = require('../automations/engine');
    const result = await runSingleRule(rule, req.app.get('io'));
    res.json({ success: true, result });
  } catch (err) {
    console.error('Manual run error:', err);
    res.status(500).json({ error: 'خطأ في التشغيل' });
  }
});

module.exports = router;
