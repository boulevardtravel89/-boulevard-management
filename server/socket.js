const { Server } = require('socket.io');
const jwt = require('jsonwebtoken');
const db = require('./db');
const { JWT_SECRET } = require('./middleware/auth');

const onlineUsers = new Map();

function setupSocket(server) {
  const io = new Server(server, {
    cors: { origin: '*', methods: ['GET', 'POST'] }
  });

  io.use(async (socket, next) => {
    const token = socket.handshake.auth.token;
    if (!token) return next(new Error('Authentication required'));
    try {
      const decoded = jwt.verify(token, JWT_SECRET);
      const user = await db.get('SELECT id, name, role, avatar_color FROM users WHERE id = $1 AND is_active = TRUE', [decoded.id]);
      if (!user) return next(new Error('User not found'));
      socket.user = user;
      next();
    } catch (err) {
      next(new Error('Invalid token'));
    }
  });

  io.on('connection', async (socket) => {
    const user = socket.user;
    onlineUsers.set(user.id, { socketId: socket.id, ...user });

    await db.run('UPDATE users SET is_online = TRUE, last_seen = NOW() WHERE id = $1', [user.id]);
    await broadcastOnlineStatus(io);

    if (user.role !== 'owner') {
      const todayFollowups = await db.all(`
        SELECT f.*, c.name as client_name, c.phone as client_phone, c.destination
        FROM follow_ups f
        JOIN clients c ON f.client_id = c.id
        WHERE f.user_id = $1 AND f.follow_up_date = CURRENT_DATE AND f.is_completed = FALSE
      `, [user.id]);

      if (todayFollowups.length > 0) {
        socket.emit('followup_alarm', {
          count: todayFollowups.length,
          followups: todayFollowups,
          message: `لديك ${todayFollowups.length} متابعات مطلوبة اليوم`
        });
      }
    }

    socket.on('send_message', async (data) => {
      try {
        const { receiver_id, content } = data;
        if (!receiver_id || !content) return;

        const receiver = await db.get('SELECT id, role FROM users WHERE id = $1 AND is_active = TRUE', [receiver_id]);
        if (!receiver) return;

        const result = await db.run('INSERT INTO messages (sender_id, receiver_id, content) VALUES ($1, $2, $3) RETURNING id', [user.id, receiver_id, content]);
        const newId = result.rows[0].id;

        const message = await db.get(`
          SELECT m.*, s.name as sender_name, s.avatar_color as sender_color, r.name as receiver_name
          FROM messages m
          JOIN users s ON m.sender_id = s.id
          JOIN users r ON m.receiver_id = r.id
          WHERE m.id = $1
        `, [newId]);

        socket.emit('new_message', message);

        const receiverOnline = onlineUsers.get(receiver_id);
        if (receiverOnline) {
          io.to(receiverOnline.socketId).emit('new_message', message);
        }

        await notifyOwner(io, 'new_message_activity', {
          from: user.name,
          to: receiver_id,
          type: 'message'
        }, user.id);
      } catch (err) {
        console.error('send_message error:', err);
      }
    });

    socket.on('send_group_message', async (data) => {
      try {
        const { content } = data;
        if (!content) return;

        const result = await db.run(
          'INSERT INTO messages (sender_id, receiver_id, content) VALUES ($1, NULL, $2) RETURNING id',
          [user.id, content]
        );
        const newId = result.rows[0].id;

        const message = await db.get(`
          SELECT m.*, s.name as sender_name, s.avatar_color as sender_color
          FROM messages m JOIN users s ON m.sender_id = s.id
          WHERE m.id = $1
        `, [newId]);

        for (const [userId, userData] of onlineUsers) {
          io.to(userData.socketId).emit('group_message', message);
        }
      } catch (err) {
        console.error('send_group_message error:', err);
      }
    });

    socket.on('mark_read', async (data) => {
      try {
        const { sender_id } = data;
        if (!sender_id) return;
        await db.run('UPDATE messages SET is_read = TRUE, read_at = NOW() WHERE sender_id = $1 AND receiver_id = $2 AND is_read = FALSE', [sender_id, user.id]);

        const senderOnline = onlineUsers.get(sender_id);
        if (senderOnline) {
          io.to(senderOnline.socketId).emit('messages_read', { reader_id: user.id });
        }
      } catch (err) {
        console.error('mark_read error:', err);
      }
    });

    socket.on('mark_group_read', async (data) => {
      try {
        const { message_ids } = data;
        if (!message_ids || !message_ids.length) return;
        for (const msgId of message_ids) {
          await db.run(
            'INSERT INTO group_message_reads (message_id, user_id) VALUES ($1, $2) ON CONFLICT (message_id, user_id) DO NOTHING',
            [msgId, user.id]
          );
        }
        for (const [userId, userData] of onlineUsers) {
          io.to(userData.socketId).emit('group_messages_read', { reader_id: user.id, reader_name: user.name, message_ids });
        }
      } catch (err) {
        console.error('mark_group_read error:', err);
      }
    });

    socket.on('typing', ({ receiver_id }) => {
      if (!receiver_id) return;
      const receiverOnline = onlineUsers.get(receiver_id);
      if (receiverOnline) {
        io.to(receiverOnline.socketId).emit('user_typing', { userId: user.id, name: user.name });
      }
    });

    socket.on('client_updated', async (data) => {
      await notifyOwner(io, 'client_activity', {
        user_name: user.name,
        user_id: user.id,
        action: data.action,
        client_name: data.client_name
      }, user.id);
    });

    socket.on('followup_completed', async (data) => {
      await notifyOwner(io, 'followup_activity', {
        user_name: user.name,
        user_id: user.id,
        client_name: data.client_name,
        type: 'completed'
      }, user.id);
    });

    socket.on('disconnect', async () => {
      onlineUsers.delete(user.id);
      try {
        await db.run('UPDATE users SET is_online = FALSE, last_seen = NOW() WHERE id = $1', [user.id]);
        await broadcastOnlineStatus(io);
      } catch (err) {
        console.error('disconnect error:', err);
      }
    });
  });

  setInterval(async () => {
    const now = new Date();
    const hours = now.getUTCHours();
    if (hours < 4 || hours > 22) return;

    try {
      const pendingFollowups = await db.all(`
        SELECT f.user_id, COUNT(*) as count
        FROM follow_ups f
        WHERE f.follow_up_date = CURRENT_DATE AND f.is_completed = FALSE
        GROUP BY f.user_id
      `);

      for (const item of pendingFollowups) {
        const userSocket = onlineUsers.get(item.user_id);
        if (userSocket) {
          const followups = await db.all(`
            SELECT f.*, c.name as client_name, c.phone as client_phone, c.destination
            FROM follow_ups f
            JOIN clients c ON f.client_id = c.id
            WHERE f.user_id = $1 AND f.follow_up_date = CURRENT_DATE AND f.is_completed = FALSE
          `, [item.user_id]);

          io.to(userSocket.socketId).emit('followup_alarm', {
            count: item.count,
            followups,
            message: `تذكير: لديك ${item.count} متابعات مطلوبة اليوم`
          });
        }
      }

      const owners = await db.all("SELECT id FROM users WHERE role = 'owner'");
      for (const owner of owners) {
        const ownerSocket = onlineUsers.get(owner.id);
        if (ownerSocket) {
          const allPending = await db.all(`
            SELECT u.name as user_name, u.id as user_id, u.avatar_color,
              COUNT(f.id) as pending_count,
              SUM(CASE WHEN f.is_completed = TRUE THEN 1 ELSE 0 END) as completed_count
            FROM users u
            LEFT JOIN follow_ups f ON f.user_id = u.id AND f.follow_up_date = CURRENT_DATE
            WHERE u.role = 'sales' AND u.is_active = TRUE
            GROUP BY u.id, u.name, u.avatar_color
          `);

          io.to(ownerSocket.socketId).emit('owner_followup_summary', {
            summary: allPending,
            message: 'ملخص متابعات اليوم'
          });
        }
      }
    } catch (err) {
      console.error('Follow-up reminder error:', err);
    }
  }, 60000);

  return io;
}

async function broadcastOnlineStatus(io) {
  try {
    const owners = await db.all("SELECT id FROM users WHERE role = 'owner'");
    const onlineList = Array.from(onlineUsers.values()).map(u => ({
      id: u.id,
      name: u.name,
      role: u.role,
      avatar_color: u.avatar_color
    }));

    for (const owner of owners) {
      const ownerSocket = onlineUsers.get(owner.id);
      if (ownerSocket) {
        io.to(ownerSocket.socketId).emit('online_users', onlineList);
      }
    }

    for (const [userId, userData] of onlineUsers) {
      io.to(userData.socketId).emit('user_status_change', {
        online_ids: Array.from(onlineUsers.keys())
      });
    }
  } catch (err) {
    console.error('broadcastOnlineStatus error:', err);
  }
}

async function notifyOwner(io, event, data, excludeUserId) {
  try {
    const owners = await db.all("SELECT id FROM users WHERE role = 'owner'");
    for (const owner of owners) {
      if (owner.id === excludeUserId) continue;
      const ownerSocket = onlineUsers.get(owner.id);
      if (ownerSocket) {
        io.to(ownerSocket.socketId).emit(event, data);
      }
    }
  } catch (err) {
    console.error('notifyOwner error:', err);
  }
}

let ioInstance = null;

function getIO() {
  return ioInstance;
}

const originalSetup = setupSocket;
function setupSocketWrapper(server) {
  ioInstance = originalSetup(server);
  return ioInstance;
}

function broadcastDataChanged(entity, action, excludeUserId) {
  if (!ioInstance) return;
  for (const [userId, userData] of onlineUsers) {
    if (userId !== excludeUserId) {
      ioInstance.to(userData.socketId).emit('data_changed', { entity, action });
    }
  }
}

module.exports = { setupSocket: setupSocketWrapper, getIO, broadcastDataChanged };
