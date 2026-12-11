const express = require('express');
const db = require('../db');
const { authenticate, requireRole } = require('../middleware/auth');
const { broadcastDataChanged, getIO } = require('../socket');

const router = express.Router();

const META_VERIFY_TOKEN = process.env.META_VERIFY_TOKEN || 'boulevard_verify_2024';

// Meta webhook verification
router.get('/webhook', (req, res) => {
  const mode = req.query['hub.mode'];
  const token = req.query['hub.verify_token'];
  const challenge = req.query['hub.challenge'];
  if (mode === 'subscribe' && token === META_VERIFY_TOKEN) {
    return res.status(200).send(challenge);
  }
  res.sendStatus(403);
});

// Meta webhook receive (WhatsApp, Messenger, Instagram)
router.post('/webhook', async (req, res) => {
  res.sendStatus(200);
  try {
    const body = req.body;
    if (body.object === 'whatsapp_business_account') {
      await handleWhatsApp(body);
    } else if (body.object === 'page') {
      await handleMessenger(body);
    } else if (body.object === 'instagram') {
      await handleInstagram(body);
    }
  } catch (err) {
    console.error('Webhook error:', err);
  }
});

async function handleWhatsApp(body) {
  for (const entry of body.entry || []) {
    for (const change of entry.changes || []) {
      if (change.field !== 'messages') continue;
      const val = change.value;
      for (const msg of val.messages || []) {
        const contact = (val.contacts || [])[0] || {};
        await saveIncomingMessage({
          platform: 'whatsapp',
          platformContactId: msg.from,
          contactName: contact.profile?.name || msg.from,
          contactPhone: msg.from,
          content: msg.text?.body || msg.caption || '[media]',
          messageType: msg.type || 'text',
          mediaUrl: null,
          platformMessageId: msg.id,
        });
      }
    }
  }
}

async function handleMessenger(body) {
  for (const entry of body.entry || []) {
    for (const event of entry.messaging || []) {
      if (!event.message) continue;
      const senderId = event.sender?.id;
      if (!senderId) continue;
      let contactName = senderId;
      try {
        const token = process.env.META_PAGE_ACCESS_TOKEN;
        if (token) {
          const resp = await fetch(`https://graph.facebook.com/${senderId}?fields=name,profile_pic&access_token=${token}`);
          if (resp.ok) {
            const data = await resp.json();
            contactName = data.name || senderId;
          }
        }
      } catch {}
      await saveIncomingMessage({
        platform: 'messenger',
        platformContactId: senderId,
        contactName,
        contactPhone: null,
        content: event.message.text || '[media]',
        messageType: event.message.attachments ? 'media' : 'text',
        mediaUrl: event.message.attachments?.[0]?.payload?.url || null,
        platformMessageId: event.message.mid,
      });
    }
  }
}

async function handleInstagram(body) {
  for (const entry of body.entry || []) {
    for (const event of entry.messaging || []) {
      if (!event.message) continue;
      const senderId = event.sender?.id;
      if (!senderId) continue;
      let contactName = senderId;
      try {
        const token = process.env.META_PAGE_ACCESS_TOKEN;
        if (token) {
          const resp = await fetch(`https://graph.facebook.com/${senderId}?fields=name,username,profile_pic&access_token=${token}`);
          if (resp.ok) {
            const data = await resp.json();
            contactName = data.name || data.username || senderId;
          }
        }
      } catch {}
      await saveIncomingMessage({
        platform: 'instagram',
        platformContactId: senderId,
        contactName,
        contactPhone: null,
        content: event.message.text || '[media]',
        messageType: event.message.attachments ? 'media' : 'text',
        mediaUrl: event.message.attachments?.[0]?.payload?.url || null,
        platformMessageId: event.message.mid,
      });
    }
  }
}

async function saveIncomingMessage({ platform, platformContactId, contactName, contactPhone, content, messageType, mediaUrl, platformMessageId }) {
  let conv = await db.get(
    'SELECT * FROM social_conversations WHERE platform = $1 AND platform_contact_id = $2',
    [platform, platformContactId]
  );
  if (!conv) {
    const result = await db.run(
      `INSERT INTO social_conversations (platform, platform_contact_id, contact_name, contact_phone, last_message, last_message_at, unread_count)
       VALUES ($1, $2, $3, $4, $5, NOW(), 1) RETURNING id`,
      [platform, platformContactId, contactName, contactPhone, content]
    );
    conv = { id: result.rows[0].id };
  } else {
    await db.run(
      'UPDATE social_conversations SET last_message = $1, last_message_at = NOW(), unread_count = unread_count + 1, contact_name = COALESCE($3, contact_name) WHERE id = $2',
      [content, conv.id, contactName]
    );
  }

  await db.run(
    `INSERT INTO social_messages (conversation_id, platform_message_id, direction, content, message_type, media_url)
     VALUES ($1, $2, 'incoming', $3, $4, $5)`,
    [conv.id, platformMessageId, content, messageType, mediaUrl]
  );

  broadcastDataChanged('social_message', 'create', null);

  const io = getIO();
  if (io) {
    io.emit('social_message', { contact_name: contactName, content, platform });
  }

  if (messageType === 'text' && content) {
    try {
      const autoReplies = await db.all("SELECT * FROM auto_replies WHERE is_active = TRUE");
      const lowerContent = content.toLowerCase();
      for (const rule of autoReplies) {
        if (!rule.platforms.includes(platform)) continue;
        const keywords = rule.keywords.split(',').map(k => k.trim().toLowerCase());
        const matched = keywords.some(kw => lowerContent.includes(kw));
        if (matched) {
          let sent = false;
          if (platform === 'whatsapp') sent = await sendWhatsApp(platformContactId, rule.response);
          else if (platform === 'messenger') sent = await sendMessenger(platformContactId, rule.response);
          else if (platform === 'instagram') sent = await sendInstagram(platformContactId, rule.response);
          if (sent) {
            await db.run(
              `INSERT INTO social_messages (conversation_id, direction, content, message_type)
               VALUES ($1, 'outgoing', $2, 'text')`,
              [conv.id, rule.response]
            );
            await db.run('UPDATE social_conversations SET last_message = $1, last_message_at = NOW() WHERE id = $2',
              [rule.response, conv.id]);
          }
          break;
        }
      }
    } catch (autoErr) { console.error('Auto-reply error:', autoErr); }
  }
}

// Get all conversations
router.get('/conversations', authenticate, async (req, res) => {
  try {
    const { platform, status, assigned_to } = req.query;
    let conditions = [];
    let params = [];
    let idx = 1;

    if (platform) { conditions.push(`sc.platform = $${idx++}`); params.push(platform); }
    if (status) { conditions.push(`sc.status = $${idx++}`); params.push(status); }
    if (assigned_to) { conditions.push(`sc.assigned_to = $${idx++}`); params.push(parseInt(assigned_to)); }

    if (req.user.role === 'sales') {
      conditions.push(`sc.assigned_to = $${idx++}`);
      params.push(req.user.id);
    }

    const where = conditions.length > 0 ? 'WHERE ' + conditions.join(' AND ') : '';

    const conversations = await db.all(`
      SELECT sc.*, u.name as assigned_to_name, c.name as client_name, c.phone as client_phone_saved
      FROM social_conversations sc
      LEFT JOIN users u ON sc.assigned_to = u.id
      LEFT JOIN clients c ON sc.client_id = c.id
      ${where}
      ORDER BY sc.last_message_at DESC NULLS LAST
    `, params);
    res.json({ conversations });
  } catch (err) {
    res.status(500).json({ error: 'خطأ في الخادم' });
  }
});

// Get messages for a conversation
router.get('/conversations/:id/messages', authenticate, async (req, res) => {
  try {
    const convId = parseInt(req.params.id);
    const messages = await db.all(`
      SELECT sm.*, u.name as sent_by_name
      FROM social_messages sm
      LEFT JOIN users u ON sm.sent_by = u.id
      WHERE sm.conversation_id = $1
      ORDER BY sm.created_at ASC
    `, [convId]);

    await db.run('UPDATE social_conversations SET unread_count = 0 WHERE id = $1', [convId]);

    res.json({ messages });
  } catch (err) {
    res.status(500).json({ error: 'خطأ في الخادم' });
  }
});

// Send reply
router.post('/conversations/:id/reply', authenticate, async (req, res) => {
  try {
    const convId = parseInt(req.params.id);
    const { content } = req.body;
    if (!content) return res.status(400).json({ error: 'محتوى الرسالة مطلوب' });

    const conv = await db.get('SELECT * FROM social_conversations WHERE id = $1', [convId]);
    if (!conv) return res.status(404).json({ error: 'المحادثة غير موجودة' });

    let sent = false;
    try {
      if (conv.platform === 'whatsapp') {
        sent = await sendWhatsApp(conv.platform_contact_id, content);
      } else if (conv.platform === 'messenger') {
        sent = await sendMessenger(conv.platform_contact_id, content);
      } else if (conv.platform === 'instagram') {
        sent = await sendInstagram(conv.platform_contact_id, content);
      }
    } catch (sendErr) {
      console.error('Send error:', sendErr);
    }

    const result = await db.run(
      `INSERT INTO social_messages (conversation_id, direction, content, message_type, sent_by)
       VALUES ($1, 'outgoing', $2, 'text', $3) RETURNING id`,
      [convId, content, req.user.id]
    );

    await db.run(
      'UPDATE social_conversations SET last_message = $1, last_message_at = NOW() WHERE id = $2',
      [content, convId]
    );

    const message = await db.get(`
      SELECT sm.*, u.name as sent_by_name
      FROM social_messages sm LEFT JOIN users u ON sm.sent_by = u.id
      WHERE sm.id = $1
    `, [result.rows[0].id]);

    broadcastDataChanged('social_message', 'create', req.user.id);
    res.json({ message, sent });
  } catch (err) {
    res.status(500).json({ error: 'خطأ في الخادم' });
  }
});

// Assign conversation to employee
router.patch('/conversations/:id/assign', authenticate, async (req, res) => {
  try {
    if (req.user.role !== 'owner' && req.user.role !== 'moderator') {
      return res.status(403).json({ error: 'غير مصرح لك' });
    }
    const convId = parseInt(req.params.id);
    const { assigned_to } = req.body;
    await db.run(
      "UPDATE social_conversations SET assigned_to = $1, status = 'assigned' WHERE id = $2",
      [assigned_to ? parseInt(assigned_to) : null, convId]
    );
    broadcastDataChanged('social_conversations', 'update', req.user.id);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: 'خطأ في الخادم' });
  }
});

// Convert conversation to client
router.post('/conversations/:id/convert', authenticate, async (req, res) => {
  try {
    const convId = parseInt(req.params.id);
    const { name, phone, governorate, destination, service_type, notes } = req.body;
    const conv = await db.get('SELECT * FROM social_conversations WHERE id = $1', [convId]);
    if (!conv) return res.status(404).json({ error: 'المحادثة غير موجودة' });

    const assignTo = conv.assigned_to || req.user.id;
    const clientPhone = (phone || conv.contact_phone || '').replace(/[\s\- ]/g, '');

    if (clientPhone) {
      const existing = await db.get(`
        SELECT r.*, u.name as registered_by_name, a.name as assigned_to_name
        FROM client_registry r
        LEFT JOIN users u ON r.registered_by = u.id
        LEFT JOIN users a ON r.assigned_to = a.id
        WHERE r.phone = $1
      `, [clientPhone]);
      if (existing && req.user.role !== 'owner') {
        return res.status(409).json({
          error: 'duplicate_phone',
          message: `الرقم ده متسجل قبل كده تبع ${existing.assigned_to_name || existing.registered_by_name || 'موظف'}`,
          registry: {
            name: existing.name,
            phone: existing.phone,
            registered_by_name: existing.registered_by_name,
            assigned_to_name: existing.assigned_to_name,
            registered_at: existing.registered_at,
          }
        });
      }
    }

    const result = await db.run(
      `INSERT INTO clients (name, phone, governorate, destination, service_type, status, notes, assigned_to, created_by)
       VALUES ($1, $2, $3, $4, $5, 'new', $6, $7, $8) RETURNING id`,
      [name || conv.contact_name, clientPhone, governorate || null, destination || null, service_type || null, notes || null, assignTo, req.user.id]
    );
    const clientId = result.rows[0].id;

    if (clientPhone) {
      try {
        await db.run(
          `INSERT INTO client_registry (client_id, name, phone, governorate, destination, service_type, registered_by, assigned_to, notes)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
           ON CONFLICT (phone) DO UPDATE SET client_id = $1, name = $2, assigned_to = $8`,
          [clientId, name || conv.contact_name, clientPhone, governorate || null, destination || null, service_type || null, req.user.id, assignTo, notes || null]
        );
      } catch(e) { console.error('Registry log:', e.message); }
    }

    await db.run('UPDATE social_conversations SET client_id = $1 WHERE id = $2', [clientId, convId]);

    await db.run('INSERT INTO activity_log (user_id, action, entity_type, entity_id, details) VALUES ($1, $2, $3, $4, $5)',
      [req.user.id, 'convert_social', 'client', clientId, `تحويل محادثة ${conv.platform} إلى عميل: ${name || conv.contact_name}`]);

    broadcastDataChanged('clients', 'create', req.user.id);
    res.json({ client_id: clientId });
  } catch (err) {
    res.status(500).json({ error: 'خطأ في الخادم' });
  }
});

// Close conversation
router.patch('/conversations/:id/close', authenticate, async (req, res) => {
  try {
    await db.run("UPDATE social_conversations SET status = 'closed' WHERE id = $1", [parseInt(req.params.id)]);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: 'خطأ في الخادم' });
  }
});

// Reopen conversation
router.patch('/conversations/:id/reopen', authenticate, async (req, res) => {
  try {
    await db.run("UPDATE social_conversations SET status = 'open' WHERE id = $1", [parseInt(req.params.id)]);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: 'خطأ في الخادم' });
  }
});

// Quick replies CRUD
router.get('/quick-replies', authenticate, async (req, res) => {
  try {
    const replies = await db.all('SELECT * FROM quick_replies ORDER BY category, title');
    res.json({ replies });
  } catch (err) {
    res.status(500).json({ error: 'خطأ في الخادم' });
  }
});

router.post('/quick-replies', authenticate, async (req, res) => {
  try {
    const { title, content, category } = req.body;
    const result = await db.run(
      'INSERT INTO quick_replies (title, content, category, created_by) VALUES ($1, $2, $3, $4) RETURNING *',
      [title, content, category || 'general', req.user.id]
    );
    res.status(201).json({ reply: result.rows[0] });
  } catch (err) {
    res.status(500).json({ error: 'خطأ في الخادم' });
  }
});

router.delete('/quick-replies/:id', authenticate, async (req, res) => {
  try {
    await db.run('DELETE FROM quick_replies WHERE id = $1', [parseInt(req.params.id)]);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: 'خطأ في الخادم' });
  }
});

// Stats
router.get('/stats', authenticate, async (req, res) => {
  try {
    const total = await db.get('SELECT COUNT(*) as count FROM social_conversations');
    const unread = await db.get('SELECT COUNT(*) as count FROM social_conversations WHERE unread_count > 0');
    const byPlatform = await db.all('SELECT platform, COUNT(*) as count FROM social_conversations GROUP BY platform');
    const unassigned = await db.get("SELECT COUNT(*) as count FROM social_conversations WHERE status = 'open' AND assigned_to IS NULL");
    res.json({ stats: { total: total.count, unread: unread.count, unassigned: unassigned.count, by_platform: byPlatform } });
  } catch (err) {
    res.status(500).json({ error: 'خطأ في الخادم' });
  }
});

// Send functions
async function sendWhatsApp(to, text) {
  const token = process.env.WHATSAPP_ACCESS_TOKEN;
  const phoneId = process.env.WHATSAPP_PHONE_NUMBER_ID;
  if (!token || !phoneId) return false;
  const resp = await fetch(`https://graph.facebook.com/v18.0/${phoneId}/messages`, {
    method: 'POST',
    headers: { 'Authorization': `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ messaging_product: 'whatsapp', to, type: 'text', text: { body: text } }),
  });
  return resp.ok;
}

async function sendMessenger(recipientId, text) {
  const token = process.env.META_PAGE_ACCESS_TOKEN;
  if (!token) return false;
  const resp = await fetch(`https://graph.facebook.com/v18.0/me/messages?access_token=${token}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ recipient: { id: recipientId }, message: { text } }),
  });
  return resp.ok;
}

async function sendInstagram(recipientId, text) {
  const token = process.env.META_PAGE_ACCESS_TOKEN;
  if (!token) return false;
  const resp = await fetch(`https://graph.facebook.com/v18.0/me/messages?access_token=${token}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ recipient: { id: recipientId }, message: { text } }),
  });
  return resp.ok;
}

// Auto-replies CRUD
router.get('/auto-replies', authenticate, async (req, res) => {
  try {
    const replies = await db.all('SELECT * FROM auto_replies ORDER BY created_at DESC');
    res.json({ replies });
  } catch (err) { res.status(500).json({ error: 'خطأ في الخادم' }); }
});

router.post('/auto-replies', authenticate, requireRole('owner', 'moderator'), async (req, res) => {
  try {
    const { keywords, response, destination, platforms } = req.body;
    if (!keywords || !response) return res.status(400).json({ error: 'الكلمات المفتاحية والرد مطلوبين' });
    const result = await db.run(
      'INSERT INTO auto_replies (keywords, response, destination, platforms, created_by) VALUES ($1, $2, $3, $4, $5) RETURNING *',
      [keywords, response, destination || null, platforms || 'whatsapp,messenger,instagram', req.user.id]
    );
    res.status(201).json({ reply: result.rows[0] });
  } catch (err) { res.status(500).json({ error: 'خطأ في الخادم' }); }
});

router.patch('/auto-replies/:id', authenticate, requireRole('owner', 'moderator'), async (req, res) => {
  try {
    const { keywords, response, destination, platforms, is_active } = req.body;
    const fields = []; const vals = []; let idx = 1;
    if (keywords !== undefined) { fields.push(`keywords = $${idx++}`); vals.push(keywords); }
    if (response !== undefined) { fields.push(`response = $${idx++}`); vals.push(response); }
    if (destination !== undefined) { fields.push(`destination = $${idx++}`); vals.push(destination); }
    if (platforms !== undefined) { fields.push(`platforms = $${idx++}`); vals.push(platforms); }
    if (is_active !== undefined) { fields.push(`is_active = $${idx++}`); vals.push(is_active); }
    vals.push(parseInt(req.params.id));
    await db.run(`UPDATE auto_replies SET ${fields.join(', ')} WHERE id = $${idx}`, vals);
    res.json({ success: true });
  } catch (err) { res.status(500).json({ error: 'خطأ في الخادم' }); }
});

router.delete('/auto-replies/:id', authenticate, requireRole('owner', 'moderator'), async (req, res) => {
  try {
    await db.run('DELETE FROM auto_replies WHERE id = $1', [parseInt(req.params.id)]);
    res.json({ success: true });
  } catch (err) { res.status(500).json({ error: 'خطأ في الخادم' }); }
});

// WhatsApp numbers management
router.get('/whatsapp-numbers', authenticate, async (req, res) => {
  try {
    const numbers = await db.all(`
      SELECT wn.*, u.name as employee_name
      FROM whatsapp_numbers wn
      LEFT JOIN users u ON wn.employee_id = u.id
      ORDER BY wn.created_at DESC
    `);
    res.json({ numbers });
  } catch (err) { res.status(500).json({ error: 'خطأ في الخادم' }); }
});

router.post('/whatsapp-numbers', authenticate, requireRole('owner'), async (req, res) => {
  try {
    const { phone_number, label, employee_id, phone_number_id, access_token } = req.body;
    if (!phone_number || !label) return res.status(400).json({ error: 'الرقم والاسم مطلوبين' });
    const result = await db.run(
      'INSERT INTO whatsapp_numbers (phone_number, label, employee_id, phone_number_id, access_token) VALUES ($1, $2, $3, $4, $5) RETURNING *',
      [phone_number, label, employee_id || null, phone_number_id || null, access_token || null]
    );
    res.status(201).json({ number: result.rows[0] });
  } catch (err) {
    if (err.code === '23505') return res.status(400).json({ error: 'الرقم مسجل بالفعل' });
    res.status(500).json({ error: 'خطأ في الخادم' });
  }
});

router.patch('/whatsapp-numbers/:id', authenticate, requireRole('owner'), async (req, res) => {
  try {
    const { label, employee_id, phone_number_id, access_token, is_active } = req.body;
    const fields = []; const vals = []; let idx = 1;
    if (label !== undefined) { fields.push(`label = $${idx++}`); vals.push(label); }
    if (employee_id !== undefined) { fields.push(`employee_id = $${idx++}`); vals.push(employee_id || null); }
    if (phone_number_id !== undefined) { fields.push(`phone_number_id = $${idx++}`); vals.push(phone_number_id); }
    if (access_token !== undefined) { fields.push(`access_token = $${idx++}`); vals.push(access_token); }
    if (is_active !== undefined) { fields.push(`is_active = $${idx++}`); vals.push(is_active); }
    vals.push(parseInt(req.params.id));
    await db.run(`UPDATE whatsapp_numbers SET ${fields.join(', ')} WHERE id = $${idx}`, vals);
    res.json({ success: true });
  } catch (err) { res.status(500).json({ error: 'خطأ في الخادم' }); }
});

router.delete('/whatsapp-numbers/:id', authenticate, requireRole('owner'), async (req, res) => {
  try {
    await db.run('DELETE FROM whatsapp_numbers WHERE id = $1', [parseInt(req.params.id)]);
    res.json({ success: true });
  } catch (err) { res.status(500).json({ error: 'خطأ في الخادم' }); }
});

module.exports = router;
