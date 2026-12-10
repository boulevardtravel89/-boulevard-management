const express = require('express');
const db = require('../db');
const { authenticate, requireRole } = require('../middleware/auth');

const router = express.Router();

router.get('/unread-count', authenticate, async (req, res) => {
  try {
    const result = await db.get('SELECT COUNT(*) as count FROM messages WHERE receiver_id = $1 AND is_read = FALSE', [req.user.id]);
    res.json({ count: result.count });
  } catch (err) {
    res.status(500).json({ error: 'خطأ في الخادم' });
  }
});

router.get('/conversations', authenticate, async (req, res) => {
  try {
    const userId = req.user.id;
    const conversations = await db.all(`
      SELECT
        u.id as user_id, u.name, u.role, u.avatar_color, u.is_online, u.last_seen,
        (SELECT content FROM messages WHERE
          (sender_id = u.id AND receiver_id = $1) OR (sender_id = $1 AND receiver_id = u.id)
          ORDER BY created_at DESC LIMIT 1
        ) as last_message,
        (SELECT created_at FROM messages WHERE
          (sender_id = u.id AND receiver_id = $1) OR (sender_id = $1 AND receiver_id = u.id)
          ORDER BY created_at DESC LIMIT 1
        ) as last_message_at,
        (SELECT COUNT(*) FROM messages WHERE sender_id = u.id AND receiver_id = $1 AND is_read = FALSE) as unread_count
      FROM users u
      WHERE u.id != $1 AND u.is_active = TRUE
        AND (
          ($2 = 'owner') OR
          ($2 = 'moderator' AND u.role IN ('sales', 'owner')) OR
          ($2 = 'sales' AND u.role IN ('moderator', 'owner'))
        )
      ORDER BY CASE WHEN u.role = 'moderator' THEN 1 ELSE 0 END ASC, last_message_at DESC NULLS LAST, u.name ASC
    `, [userId, req.user.role]);

    res.json({ conversations });
  } catch (err) {
    res.status(500).json({ error: 'خطأ في الخادم' });
  }
});

router.get('/group', authenticate, async (req, res) => {
  try {
    const messages = await db.all(`
      SELECT m.*, u.name as sender_name, u.avatar_color as sender_color
      FROM messages m
      JOIN users u ON m.sender_id = u.id
      WHERE m.receiver_id IS NULL
        ${req.user.role !== 'owner' ? "AND m.content NOT LIKE '%التقرير اليومي%'" : ''}
      ORDER BY m.created_at ASC
      LIMIT 200
    `);

    const msgIds = messages.map(m => m.id);
    let readMap = {};
    if (msgIds.length > 0) {
      const reads = await db.all(`
        SELECT message_id, array_agg(user_id) as reader_ids
        FROM group_message_reads
        WHERE message_id = ANY($1::int[])
        GROUP BY message_id
      `, [msgIds]);
      reads.forEach(r => { readMap[r.message_id] = r.reader_ids; });
    }

    const totalUsers = await db.get("SELECT COUNT(*) as cnt FROM users WHERE is_active = TRUE");
    const totalCount = parseInt(totalUsers.cnt) || 1;

    const enriched = messages.map(m => ({
      ...m,
      read_by_ids: readMap[m.id] || [],
      read_by_all: (readMap[m.id] || []).length >= totalCount - 1,
    }));

    const unreadMsgIds = messages
      .filter(m => m.sender_id !== req.user.id && !(readMap[m.id] || []).includes(req.user.id))
      .map(m => m.id);

    if (unreadMsgIds.length > 0) {
      for (const msgId of unreadMsgIds) {
        await db.run(
          'INSERT INTO group_message_reads (message_id, user_id) VALUES ($1, $2) ON CONFLICT (message_id, user_id) DO NOTHING',
          [msgId, req.user.id]
        );
      }
    }

    res.json({ messages: enriched });
  } catch (err) {
    console.error('group messages error:', err);
    res.status(500).json({ error: 'خطأ في الخادم' });
  }
});

router.post('/group', authenticate, async (req, res) => {
  try {
    const { content } = req.body;
    if (!content) return res.status(400).json({ error: 'المحتوى مطلوب' });

    const result = await db.run(
      'INSERT INTO messages (sender_id, receiver_id, content) VALUES ($1, NULL, $2) RETURNING id',
      [req.user.id, content]
    );
    const newId = result.rows[0].id;

    const message = await db.get(`
      SELECT m.*, u.name as sender_name, u.avatar_color as sender_color
      FROM messages m JOIN users u ON m.sender_id = u.id
      WHERE m.id = $1
    `, [newId]);

    res.status(201).json({ message });
  } catch (err) {
    res.status(500).json({ error: 'خطأ في الخادم' });
  }
});

router.get('/spy/conversations/:employeeId', authenticate, requireRole('owner'), async (req, res) => {
  try {
    const empId = parseInt(req.params.employeeId);
    const emp = await db.get('SELECT id, name, role FROM users WHERE id = $1', [empId]);
    if (!emp) return res.status(404).json({ error: 'Employee not found' });

    const conversations = await db.all(`
      SELECT
        u.id as user_id, u.name, u.role, u.avatar_color, u.is_online, u.last_seen,
        (SELECT content FROM messages WHERE
          (sender_id = u.id AND receiver_id = $1) OR (sender_id = $1 AND receiver_id = u.id)
          ORDER BY created_at DESC LIMIT 1
        ) as last_message,
        (SELECT created_at FROM messages WHERE
          (sender_id = u.id AND receiver_id = $1) OR (sender_id = $1 AND receiver_id = u.id)
          ORDER BY created_at DESC LIMIT 1
        ) as last_message_at
      FROM users u
      WHERE u.id != $1 AND u.is_active = TRUE
        AND EXISTS (
          SELECT 1 FROM messages WHERE
            (sender_id = u.id AND receiver_id = $1) OR (sender_id = $1 AND receiver_id = u.id)
        )
      ORDER BY last_message_at DESC NULLS LAST
    `, [empId]);

    res.json({ employee: emp, conversations });
  } catch (err) {
    console.error('spy conversations error:', err);
    res.status(500).json({ error: 'Server error' });
  }
});

router.get('/spy/messages/:employeeId/:otherUserId', authenticate, requireRole('owner'), async (req, res) => {
  try {
    const empId = parseInt(req.params.employeeId);
    const otherId = parseInt(req.params.otherUserId);

    const messages = await db.all(`
      SELECT m.*, u.name as sender_name, u.avatar_color as sender_color
      FROM messages m
      JOIN users u ON m.sender_id = u.id
      WHERE (m.sender_id = $1 AND m.receiver_id = $2) OR (m.sender_id = $2 AND m.receiver_id = $1)
      ORDER BY m.created_at ASC
      LIMIT 500
    `, [empId, otherId]);

    const otherUser = await db.get('SELECT id, name, role, avatar_color FROM users WHERE id = $1', [otherId]);
    const employee = await db.get('SELECT id, name, role, avatar_color FROM users WHERE id = $1', [empId]);

    res.json({ messages, otherUser, employee });
  } catch (err) {
    console.error('spy messages error:', err);
    res.status(500).json({ error: 'Server error' });
  }
});

router.get('/:userId', authenticate, async (req, res) => {
  try {
    const otherUserId = parseInt(req.params.userId);
    const userId = req.user.id;

    const messages = await db.all(`
      SELECT m.*, u.name as sender_name, u.avatar_color as sender_color
      FROM messages m
      JOIN users u ON m.sender_id = u.id
      WHERE (m.sender_id = $1 AND m.receiver_id = $2) OR (m.sender_id = $2 AND m.receiver_id = $1)
      ORDER BY m.created_at ASC
      LIMIT 200
    `, [userId, otherUserId]);

    await db.run('UPDATE messages SET is_read = TRUE, read_at = NOW() WHERE sender_id = $1 AND receiver_id = $2 AND is_read = FALSE', [otherUserId, userId]);

    res.json({ messages });
  } catch (err) {
    res.status(500).json({ error: 'خطأ في الخادم' });
  }
});

router.post('/', authenticate, async (req, res) => {
  try {
    const { receiver_id, content } = req.body;
    if (!receiver_id || !content) {
      return res.status(400).json({ error: 'المستلم والمحتوى مطلوبان' });
    }

    const receiver = await db.get('SELECT id, role FROM users WHERE id = $1 AND is_active = TRUE', [receiver_id]);
    if (!receiver) {
      return res.status(404).json({ error: 'المستلم غير موجود' });
    }

    const result = await db.run('INSERT INTO messages (sender_id, receiver_id, content) VALUES ($1, $2, $3) RETURNING id', [req.user.id, receiver_id, content]);
    const newId = result.rows[0].id;

    const message = await db.get(`
      SELECT m.*, u.name as sender_name, u.avatar_color as sender_color
      FROM messages m JOIN users u ON m.sender_id = u.id
      WHERE m.id = $1
    `, [newId]);

    res.status(201).json({ message });
  } catch (err) {
    res.status(500).json({ error: 'خطأ في الخادم' });
  }
});

module.exports = router;
