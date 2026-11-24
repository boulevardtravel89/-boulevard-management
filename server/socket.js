const { Server } = require('socket.io');
const jwt = require('jsonwebtoken');
const db = require('./db');
const { JWT_SECRET } = require('./middleware/auth');

const onlineUsers = new Map();

function setupSocket(server) {
  const io = new Server(server, {
    cors: { origin: '*', methods: ['GET', 'POST'] }
  });

  io.use((socket, next) => {
    const token = socket.handshake.auth.token;
    if (!token) return next(new Error('Authentication required'));
    try {
      const decoded = jwt.verify(token, JWT_SECRET);
      const user = db.prepare('SELECT id, name, role, avatar_color FROM users WHERE id = ? AND is_active = 1').get(decoded.id);
      if (!user) return next(new Error('User not found'));
      socket.user = user;
      next();
    } catch (err) {
      next(new Error('Invalid token'));
    }
  });

  io.on('connection', (socket) => {
    const user = socket.user;
    onlineUsers.set(user.id, { socketId: socket.id, ...user });

    db.prepare('UPDATE users SET is_online = 1, last_seen = datetime(\'now\') WHERE id = ?').run(user.id);
    broadcastOnlineStatus(io);

    if (user.role !== 'owner') {
      const todayFollowups = db.prepare(`
        SELECT f.*, c.name as client_name, c.phone as client_phone, c.destination
        FROM follow_ups f
        JOIN clients c ON f.client_id = c.id
        WHERE f.user_id = ? AND f.follow_up_date = date('now') AND f.is_completed = 0
      `).all(user.id);

      if (todayFollowups.length > 0) {
        socket.emit('followup_alarm', {
          count: todayFollowups.length,
          followups: todayFollowups,
          message: `لديك ${todayFollowups.length} متابعات مطلوبة اليوم`
        });
      }
    }

    socket.on('send_message', (data) => {
      const { receiver_id, content } = data;
      if (!receiver_id || !content) return;

      const receiver = db.prepare('SELECT id, role FROM users WHERE id = ? AND is_active = 1').get(receiver_id);
      if (!receiver) return;

      const result = db.prepare('INSERT INTO messages (sender_id, receiver_id, content) VALUES (?, ?, ?)').run(
        user.id, receiver_id, content
      );

      const message = db.prepare(`
        SELECT m.*, s.name as sender_name, s.avatar_color as sender_color, r.name as receiver_name
        FROM messages m
        JOIN users s ON m.sender_id = s.id
        JOIN users r ON m.receiver_id = r.id
        WHERE m.id = ?
      `).get(result.lastInsertRowid);

      socket.emit('new_message', message);

      const receiverOnline = onlineUsers.get(receiver_id);
      if (receiverOnline) {
        io.to(receiverOnline.socketId).emit('new_message', message);
      }

      notifyOwner(io, 'new_message_activity', {
        from: user.name,
        to: receiver_id,
        type: 'message'
      }, user.id);
    });

    socket.on('mark_read', (data) => {
      const { sender_id } = data;
      if (!sender_id) return;
      db.prepare('UPDATE messages SET is_read = 1 WHERE sender_id = ? AND receiver_id = ? AND is_read = 0').run(sender_id, user.id);

      const senderOnline = onlineUsers.get(sender_id);
      if (senderOnline) {
        io.to(senderOnline.socketId).emit('messages_read', { reader_id: user.id });
      }
    });

    socket.on('typing', ({ receiver_id }) => {
      if (!receiver_id) return;
      const receiverOnline = onlineUsers.get(receiver_id);
      if (receiverOnline) {
        io.to(receiverOnline.socketId).emit('user_typing', { userId: user.id, name: user.name });
      }
    });

    socket.on('client_updated', (data) => {
      notifyOwner(io, 'client_activity', {
        user_name: user.name,
        user_id: user.id,
        action: data.action,
        client_name: data.client_name
      }, user.id);
    });

    socket.on('followup_completed', (data) => {
      notifyOwner(io, 'followup_activity', {
        user_name: user.name,
        user_id: user.id,
        client_name: data.client_name,
        type: 'completed'
      }, user.id);
    });

    socket.on('disconnect', () => {
      onlineUsers.delete(user.id);
      db.prepare('UPDATE users SET is_online = 0, last_seen = datetime(\'now\') WHERE id = ?').run(user.id);
      broadcastOnlineStatus(io);
    });
  });

  setInterval(() => {
    const now = new Date();
    const hours = now.getUTCHours();
    if (hours < 4 || hours > 22) return;

    const pendingFollowups = db.prepare(`
      SELECT f.user_id, COUNT(*) as count
      FROM follow_ups f
      WHERE f.follow_up_date = date('now') AND f.is_completed = 0
      GROUP BY f.user_id
    `).all();

    for (const item of pendingFollowups) {
      const userSocket = onlineUsers.get(item.user_id);
      if (userSocket) {
        const followups = db.prepare(`
          SELECT f.*, c.name as client_name, c.phone as client_phone, c.destination
          FROM follow_ups f
          JOIN clients c ON f.client_id = c.id
          WHERE f.user_id = ? AND f.follow_up_date = date('now') AND f.is_completed = 0
        `).all(item.user_id);

        io.to(userSocket.socketId).emit('followup_alarm', {
          count: item.count,
          followups,
          message: `تذكير: لديك ${item.count} متابعات مطلوبة اليوم`
        });
      }
    }

    const owners = db.prepare("SELECT id FROM users WHERE role = 'owner'").all();
    for (const owner of owners) {
      const ownerSocket = onlineUsers.get(owner.id);
      if (ownerSocket) {
        const allPending = db.prepare(`
          SELECT u.name as user_name, u.id as user_id, u.avatar_color,
            COUNT(f.id) as pending_count,
            SUM(CASE WHEN f.is_completed = 1 THEN 1 ELSE 0 END) as completed_count
          FROM users u
          LEFT JOIN follow_ups f ON f.user_id = u.id AND f.follow_up_date = date('now')
          WHERE u.role = 'sales' AND u.is_active = 1
          GROUP BY u.id
        `).all();

        io.to(ownerSocket.socketId).emit('owner_followup_summary', {
          summary: allPending,
          message: 'ملخص متابعات اليوم'
        });
      }
    }
  }, 60000);

  return io;
}

function broadcastOnlineStatus(io) {
  const owners = db.prepare("SELECT id FROM users WHERE role = 'owner'").all();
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
}

function notifyOwner(io, event, data, excludeUserId) {
  const owners = db.prepare("SELECT id FROM users WHERE role = 'owner'").all();
  for (const owner of owners) {
    if (owner.id === excludeUserId) continue;
    const ownerSocket = onlineUsers.get(owner.id);
    if (ownerSocket) {
      io.to(ownerSocket.socketId).emit(event, data);
    }
  }
}

module.exports = { setupSocket };
