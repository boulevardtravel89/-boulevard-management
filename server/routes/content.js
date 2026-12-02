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
    const { title, caption, platforms, media_type, media_url, file_name, scheduled_at } = req.body;
    if (!media_url || !scheduled_at) return res.status(400).json({ error: 'الملف والوقت مطلوبين' });

    const result = await db.run(
      `INSERT INTO scheduled_posts (title, caption, platforms, media_type, media_url, file_name, scheduled_at, created_by)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8) RETURNING *`,
      [title || null, caption || null, platforms || 'instagram', media_type || 'video', media_url, file_name || null, scheduled_at, req.user.id]
    );
    res.status(201).json({ post: result.rows[0] });
  } catch (err) {
    res.status(500).json({ error: 'خطأ في الجدولة' });
  }
});

router.get('/scheduled', authenticate, async (req, res) => {
  try {
    const { status } = req.query;
    let query = 'SELECT sp.*, u.name as created_by_name FROM scheduled_posts sp LEFT JOIN users u ON sp.created_by = u.id';
    const params = [];
    if (status) {
      query += ' WHERE sp.status = $1';
      params.push(status);
    }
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
    if (post.status !== 'scheduled') return res.status(400).json({ error: 'لا يمكن تعديل منشور تم نشره' });

    const { title, caption, platforms, scheduled_at } = req.body;
    await db.run(
      'UPDATE scheduled_posts SET title = COALESCE($1, title), caption = COALESCE($2, caption), platforms = COALESCE($3, platforms), scheduled_at = COALESCE($4, scheduled_at) WHERE id = $5',
      [title, caption, platforms, scheduled_at, id]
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

router.get('/stats', authenticate, async (req, res) => {
  try {
    const total = await db.get('SELECT COUNT(*) as count FROM scheduled_posts');
    const scheduled = await db.get("SELECT COUNT(*) as count FROM scheduled_posts WHERE status = 'scheduled'");
    const published = await db.get("SELECT COUNT(*) as count FROM scheduled_posts WHERE status = 'published'");
    const failed = await db.get("SELECT COUNT(*) as count FROM scheduled_posts WHERE status = 'failed'");
    const upcoming = await db.get("SELECT COUNT(*) as count FROM scheduled_posts WHERE status = 'scheduled' AND scheduled_at > NOW()");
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

module.exports = router;
