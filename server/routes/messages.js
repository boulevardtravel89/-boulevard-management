const express = require('express');
const db = require('../db');
const { authenticate } = require('../middleware/auth');

const router = express.Router();

router.get('/unread-count', authenticate, (req, res) => {
  try {
    const result = db.prepare(
      'SELECT COUNT(*) as count FROM messages WHERE receiver_id = ? AND is_read = 0'
    ).get(req.user.id);
    res.json({ count: result.count });
  } catch (err) {
    res.status(500).json({ error: 'خطأ في الخادم' });
  }
});

router.get('/conversations', authenticate, (req, res) => {
  try {
    const userId = req.user.id;
    const conversations = db.prepare(`
      SELECT 
        u.id as user_id, u.name, u.role, u.avatar_color, u.is_online,
        (SELECT content FROM messages WHERE 
          (sender_id = u.id AND receiver_id = ?) OR (sender_id = ? AND receiver_id = u.id)
          ORDER BY created_at DESC LIMIT 1
        ) as last_message,
        (SELECT created_at FROM messages WHERE 
          (sender_id = u.id AND receiver_id = ?) OR (sender_id = ? AND receiver_id = u.id)
          ORDER BY created_at DESC LIMIT 1
        ) as last_message_at,
        (SELECT COUNT(*) FROM messages WHERE sender_id = u.id AND receiver_id = ? AND is_read = 0) as unread_count
      FROM users u
      WHERE u.id != ? AND u.is_active = 1
        AND (
          (? = 'owner') OR
          (? = 'moderator' AND u.role = 'sales') OR
          (? = 'sales' AND u.role IN ('moderator', 'owner'))
        )
      ORDER BY last_message_at DESC NULLS LAST, u.name ASC
    `).all(userId, userId, userId, userId, userId, userId, req.user.role, req.user.role, req.user.role);

    res.json({ conversations });
  } catch (err) {
    res.status(500).json({ error: 'خطأ في الخادم' });
  }
});

router.get('/:userId', authenticate, (req, res) => {
  try {
    const otherUserId = parseInt(req.params.userId);
    const userId = req.user.id;

    const messages = db.prepare(`
      SELECT m.*, u.name as sender_name, u.avatar_color as sender_color
      FROM messages m
      JOIN users u ON m.sender_id = u.id
      WHERE (m.sender_id = ? AND m.receiver_id = ?) OR (m.sender_id = ? AND m.receiver_id = ?)
      ORDER BY m.created_at ASC
      LIMIT 200
    `).all(userId, otherUserId, otherUserId, userId);

    db.prepare('UPDATE messages SET is_read = 1 WHERE sender_id = ? AND receiver_id = ? AND is_read = 0')
      .run(otherUserId, userId);

    res.json({ messages });
  } catch (err) {
    res.status(500).json({ error: 'خطأ في الخادم' });
  }
});

router.post('/', authenticate, (req, res) => {
  try {
    const { receiver_id, content } = req.body;
    if (!receiver_id || !content) {
      return res.status(400).json({ error: 'المستلم والمحتوى مطلوبان' });
    }

    const receiver = db.prepare('SELECT id, role FROM users WHERE id = ? AND is_active = 1').get(receiver_id);
    if (!receiver) {
      return res.status(404).json({ error: 'المستلم غير موجود' });
    }

    const result = db.prepare(
      'INSERT INTO messages (sender_id, receiver_id, content) VALUES (?, ?, ?)'
    ).run(req.user.id, receiver_id, content);

    const message = db.prepare(`
      SELECT m.*, u.name as sender_name, u.avatar_color as sender_color
      FROM messages m JOIN users u ON m.sender_id = u.id
      WHERE m.id = ?
    `).get(result.lastInsertRowid);

    res.status(201).json({ message });
  } catch (err) {
    res.status(500).json({ error: 'خطأ في الخادم' });
  }
});

module.exports = router;
