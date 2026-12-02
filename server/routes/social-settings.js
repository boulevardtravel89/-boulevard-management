const express = require('express');
const db = require('../db');
const { authenticate } = require('../middleware/auth');

const router = express.Router();

router.get('/', authenticate, async (req, res) => {
  try {
    if (req.user.role !== 'owner') return res.status(403).json({ error: 'غير مسموح' });
    const { channel } = req.query;
    let query = 'SELECT id, channel, platform, app_id, page_id, page_name, instagram_id, instagram_username, status, config, connected_at, updated_at FROM social_connections';
    const params = [];
    if (channel) {
      query += ' WHERE channel = $1';
      params.push(channel);
    }
    query += ' ORDER BY channel, platform';
    const connections = await db.all(query, params);
    res.json({ connections });
  } catch (err) {
    res.status(500).json({ error: 'خطأ في الخادم' });
  }
});

router.get('/:channel/:platform', authenticate, async (req, res) => {
  try {
    if (req.user.role !== 'owner') return res.status(403).json({ error: 'غير مسموح' });
    const conn = await db.get(
      'SELECT id, channel, platform, app_id, page_id, page_name, instagram_id, instagram_username, status, config, connected_at, updated_at FROM social_connections WHERE channel = $1 AND platform = $2',
      [req.params.channel, req.params.platform]
    );
    res.json({ connection: conn });
  } catch (err) {
    res.status(500).json({ error: 'خطأ في الخادم' });
  }
});

router.post('/', authenticate, async (req, res) => {
  try {
    if (req.user.role !== 'owner') return res.status(403).json({ error: 'غير مسموح' });
    const { channel, platform, app_id, app_secret, access_token, page_id, page_name, instagram_id, instagram_username, config } = req.body;
    if (!channel || !platform) return res.status(400).json({ error: 'القناة والمنصة مطلوبين' });

    const existing = await db.get(
      'SELECT id FROM social_connections WHERE channel = $1 AND platform = $2',
      [channel, platform]
    );

    if (existing) {
      await db.run(
        `UPDATE social_connections SET
          app_id = COALESCE($1, app_id),
          app_secret = COALESCE($2, app_secret),
          access_token = COALESCE($3, access_token),
          page_id = COALESCE($4, page_id),
          page_name = COALESCE($5, page_name),
          instagram_id = COALESCE($6, instagram_id),
          instagram_username = COALESCE($7, instagram_username),
          config = COALESCE($8, config),
          status = CASE WHEN $3 IS NOT NULL THEN 'connected' ELSE status END,
          connected_at = CASE WHEN $3 IS NOT NULL THEN NOW() ELSE connected_at END,
          updated_at = NOW()
        WHERE id = $9`,
        [app_id, app_secret, access_token, page_id, page_name, instagram_id, instagram_username, config ? JSON.stringify(config) : null, existing.id]
      );
      const updated = await db.get('SELECT id, channel, platform, app_id, page_id, page_name, instagram_id, instagram_username, status, config, connected_at, updated_at FROM social_connections WHERE id = $1', [existing.id]);
      return res.json({ connection: updated });
    }

    const result = await db.run(
      `INSERT INTO social_connections (channel, platform, app_id, app_secret, access_token, page_id, page_name, instagram_id, instagram_username, config, status, connected_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12) RETURNING id, channel, platform, app_id, page_id, page_name, instagram_id, instagram_username, status, config, connected_at, updated_at`,
      [channel, platform, app_id || null, app_secret || null, access_token || null, page_id || null, page_name || null, instagram_id || null, instagram_username || null, config ? JSON.stringify(config) : '{}', access_token ? 'connected' : 'disconnected', access_token ? new Date() : null]
    );
    res.status(201).json({ connection: result.rows[0] });
  } catch (err) {
    console.error('Social settings save error:', err);
    res.status(500).json({ error: 'خطأ في الحفظ' });
  }
});

router.delete('/:id', authenticate, async (req, res) => {
  try {
    if (req.user.role !== 'owner') return res.status(403).json({ error: 'غير مسموح' });
    const conn = await db.get('SELECT * FROM social_connections WHERE id = $1', [parseInt(req.params.id)]);
    if (!conn) return res.status(404).json({ error: 'الربط غير موجود' });
    await db.run('DELETE FROM social_connections WHERE id = $1', [parseInt(req.params.id)]);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: 'خطأ في الحذف' });
  }
});

router.post('/:id/disconnect', authenticate, async (req, res) => {
  try {
    if (req.user.role !== 'owner') return res.status(403).json({ error: 'غير مسموح' });
    await db.run(
      "UPDATE social_connections SET status = 'disconnected', access_token = NULL, connected_at = NULL, updated_at = NOW() WHERE id = $1",
      [parseInt(req.params.id)]
    );
    const updated = await db.get('SELECT id, channel, platform, app_id, page_id, page_name, instagram_id, instagram_username, status, config, connected_at, updated_at FROM social_connections WHERE id = $1', [parseInt(req.params.id)]);
    res.json({ connection: updated });
  } catch (err) {
    res.status(500).json({ error: 'خطأ في فصل الربط' });
  }
});

module.exports = router;
