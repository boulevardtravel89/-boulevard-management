const express = require('express');
const db = require('../db');
const { authenticate } = require('../middleware/auth');
const multer = require('multer');
const path = require('path');
const fs = require('fs');

const router = express.Router();

const uploadDir = path.join(__dirname, '..', 'uploads');
if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir, { recursive: true });

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, uploadDir),
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname);
    cb(null, `content_${Date.now()}_${Math.random().toString(36).slice(2, 8)}${ext}`);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 100 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    const allowed = /\.(mp4|mov|avi|mkv|jpg|jpeg|png|gif|webp)$/i;
    if (allowed.test(path.extname(file.originalname))) {
      cb(null, true);
    } else {
      cb(new Error('نوع الملف غير مسموح'));
    }
  },
});

router.post('/upload', authenticate, upload.single('media'), async (req, res) => {
  try {
    if (req.user.role !== 'owner') return res.status(403).json({ error: 'غير مسموح' });
    if (!req.file) return res.status(400).json({ error: 'الملف مطلوب' });
    const mediaUrl = `/api/content/media/${req.file.filename}`;
    const isVideo = /\.(mp4|mov|avi|mkv)$/i.test(req.file.originalname);
    res.json({
      url: mediaUrl,
      filename: req.file.filename,
      originalName: req.file.originalname,
      size: req.file.size,
      mediaType: isVideo ? 'video' : 'image',
    });
  } catch (err) {
    res.status(500).json({ error: 'خطأ في رفع الملف' });
  }
});

router.get('/media/:filename', (req, res) => {
  const filePath = path.join(uploadDir, req.params.filename);
  if (!fs.existsSync(filePath)) return res.status(404).json({ error: 'الملف غير موجود' });
  res.sendFile(filePath);
});

router.post('/schedule', authenticate, async (req, res) => {
  try {
    if (req.user.role !== 'owner') return res.status(403).json({ error: 'غير مسموح' });
    const { title, caption, platforms, media_type, media_url, file_name, scheduled_at, channel } = req.body;
    if (!media_url || !scheduled_at) return res.status(400).json({ error: 'الملف والوقت مطلوبين' });
    const ch = (channel === 'business') ? 'business' : 'personal';

    const result = await db.run(
      `INSERT INTO scheduled_posts (title, caption, platforms, media_type, media_url, file_name, scheduled_at, created_by, channel)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9) RETURNING *`,
      [title || null, caption || null, platforms || 'instagram', media_type || 'video', media_url, file_name || null, scheduled_at, req.user.id, ch]
    );
    res.status(201).json({ post: result.rows[0] });
  } catch (err) {
    res.status(500).json({ error: 'خطأ في الجدولة' });
  }
});

router.get('/scheduled', authenticate, async (req, res) => {
  try {
    const { status, channel } = req.query;
    let query = 'SELECT sp.*, u.name as created_by_name FROM scheduled_posts sp LEFT JOIN users u ON sp.created_by = u.id';
    const conditions = [];
    const params = [];
    if (channel) {
      params.push(channel);
      conditions.push(`sp.channel = $${params.length}`);
    }
    if (status) {
      params.push(status);
      conditions.push(`sp.status = $${params.length}`);
    }
    if (conditions.length > 0) query += ' WHERE ' + conditions.join(' AND ');
    query += ' ORDER BY sp.scheduled_at ASC';
    const posts = await db.all(query, params);
    res.json({ posts });
  } catch (err) {
    res.status(500).json({ error: 'خطأ في الخادم' });
  }
});

router.get('/scheduled/:id', authenticate, async (req, res) => {
  try {
    const post = await db.get('SELECT sp.*, u.name as created_by_name FROM scheduled_posts sp LEFT JOIN users u ON sp.created_by = u.id WHERE sp.id = $1', [parseInt(req.params.id)]);
    if (!post) return res.status(404).json({ error: 'المنشور غير موجود' });
    res.json({ post });
  } catch (err) {
    res.status(500).json({ error: 'خطأ في الخادم' });
  }
});

router.put('/scheduled/:id', authenticate, async (req, res) => {
  try {
    if (req.user.role !== 'owner') return res.status(403).json({ error: 'غير مسموح' });
    const id = parseInt(req.params.id);
    const post = await db.get('SELECT * FROM scheduled_posts WHERE id = $1', [id]);
    if (!post) return res.status(404).json({ error: 'المنشور غير موجود' });
    if (post.status !== 'scheduled' && post.status !== 'ready') return res.status(400).json({ error: 'لا يمكن تعديل منشور تم نشره' });

    const { title, caption, platforms, scheduled_at, channel } = req.body;
    await db.run(
      'UPDATE scheduled_posts SET title = COALESCE($1, title), caption = COALESCE($2, caption), platforms = COALESCE($3, platforms), scheduled_at = COALESCE($4, scheduled_at), channel = COALESCE($5, channel) WHERE id = $6',
      [title, caption, platforms, scheduled_at, channel, id]
    );
    const updated = await db.get('SELECT * FROM scheduled_posts WHERE id = $1', [id]);
    res.json({ post: updated });
  } catch (err) {
    res.status(500).json({ error: 'خطأ في التحديث' });
  }
});

router.delete('/scheduled/:id', authenticate, async (req, res) => {
  try {
    if (req.user.role !== 'owner') return res.status(403).json({ error: 'غير مسموح' });
    const post = await db.get('SELECT * FROM scheduled_posts WHERE id = $1', [parseInt(req.params.id)]);
    if (!post) return res.status(404).json({ error: 'المنشور غير موجود' });

    if (post.media_url) {
      const filename = post.media_url.split('/').pop();
      const filePath = path.join(uploadDir, filename);
      try { fs.unlinkSync(filePath); } catch {}
    }

    await db.run('DELETE FROM scheduled_posts WHERE id = $1', [parseInt(req.params.id)]);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: 'خطأ في الحذف' });
  }
});

router.post('/scheduled/:id/status', authenticate, async (req, res) => {
  try {
    if (req.user.role !== 'owner') return res.status(403).json({ error: 'غير مسموح' });
    const id = parseInt(req.params.id);
    const { status } = req.body;
    if (!['scheduled', 'published', 'failed'].includes(status)) {
      return res.status(400).json({ error: 'حالة غير صالحة' });
    }
    const post = await db.get('SELECT * FROM scheduled_posts WHERE id = $1', [id]);
    if (!post) return res.status(404).json({ error: 'المنشور غير موجود' });

    const updates = ['status = $1'];
    const params = [status];
    if (status === 'published') {
      updates.push('published_at = NOW()');
    }
    params.push(id);
    await db.run(`UPDATE scheduled_posts SET ${updates.join(', ')} WHERE id = $${params.length}`, params);
    const updated = await db.get('SELECT * FROM scheduled_posts WHERE id = $1', [id]);
    res.json({ post: updated });
  } catch (err) {
    res.status(500).json({ error: 'خطأ في تحديث الحالة' });
  }
});

router.get('/due', authenticate, async (req, res) => {
  try {
    const { channel } = req.query;
    let query = "SELECT * FROM scheduled_posts WHERE status = 'scheduled' AND scheduled_at <= NOW()";
    const params = [];
    if (channel) {
      params.push(channel);
      query += ` AND channel = $${params.length}`;
    }
    query += ' ORDER BY scheduled_at ASC';
    const posts = await db.all(query, params);
    res.json({ posts });
  } catch (err) {
    res.status(500).json({ error: 'خطأ في الخادم' });
  }
});

router.get('/stats', authenticate, async (req, res) => {
  try {
    const { channel } = req.query;
    const channelFilter = channel ? ' AND channel = $1' : '';
    const params = channel ? [channel] : [];
    const total = await db.get(`SELECT COUNT(*) as count FROM scheduled_posts WHERE 1=1${channelFilter}`, params);
    const scheduled = await db.get(`SELECT COUNT(*) as count FROM scheduled_posts WHERE status IN ('scheduled', 'ready')${channelFilter}`, params);
    const published = await db.get(`SELECT COUNT(*) as count FROM scheduled_posts WHERE status = 'published'${channelFilter}`, params);
    const failed = await db.get(`SELECT COUNT(*) as count FROM scheduled_posts WHERE status = 'failed'${channelFilter}`, params);
    const upcoming = await db.get(`SELECT COUNT(*) as count FROM scheduled_posts WHERE status = 'scheduled' AND scheduled_at > NOW()${channelFilter}`, params);
    res.json({
      total: total.count,
      scheduled: scheduled.count,
      published: published.count,
      failed: failed.count,
      upcoming: upcoming.count,
    });
  } catch (err) {
    res.status(500).json({ error: 'خطأ في الخادم' });
  }
});

function startContentNotifier(io) {
  setInterval(async () => {
    try {
      const duePosts = await db.all(
        "SELECT * FROM scheduled_posts WHERE status = 'scheduled' AND scheduled_at <= NOW()"
      );
      for (const post of duePosts) {
        await db.run("UPDATE scheduled_posts SET status = 'ready' WHERE id = $1", [post.id]);
        io.emit('content_due', {
          id: post.id,
          title: post.title,
          caption: post.caption,
          channel: post.channel,
          platforms: post.platforms,
          media_url: post.media_url,
          file_name: post.file_name,
          scheduled_at: post.scheduled_at,
        });
      }
    } catch (err) {
      console.error('Content notifier error:', err.message);
    }
  }, 60000);
}

module.exports = { router, startContentNotifier };
