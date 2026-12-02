import { useState, useEffect, useRef, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { useSocket } from '../contexts/SocketContext';
import { useLanguage } from '../contexts/LanguageContext';
import { api } from '../utils/api';
import { formatTime, timeAgo } from '../utils/constants';
import { Send, MessageCircle, Users, Check, CheckCheck, ArrowRight, ArrowLeft } from 'lucide-react';
import PhoneActions from '../components/PhoneActions';

export default function Chat() {
  const { userId } = useParams();
  const { user } = useAuth();
  const { socket, onlineUsers, notifications, markChatRead } = useSocket();
  const { t, lang, isRTL } = useLanguage();
  const navigate = useNavigate();
  const [conversations, setConversations] = useState([]);
  const [messages, setMessages] = useState([]);
  const [newMessage, setNewMessage] = useState('');
  const [selectedUser, setSelectedUser] = useState(null);
  const [sending, setSending] = useState(false);
  const [groupLastMsg, setGroupLastMsg] = useState(null);
  const messagesEndRef = useRef(null);
  const chatLayoutRef = useRef(null);
  const isGroup = userId === 'group';

  useEffect(() => {
    const html = document.documentElement;
    const body = document.body;
    body.style.overflow = 'hidden';
    body.style.position = 'fixed';
    body.style.width = '100%';
    body.style.height = '100%';
    html.style.overflow = 'hidden';
    html.style.overscrollBehavior = 'none';

    let startY = 0;

    function onTouchStart(e) {
      startY = e.touches[0].clientY;
    }

    function onTouchMove(e) {
      const y = e.touches[0].clientY;
      const deltaY = y - startY;

      let scrollable = null;
      let el = e.target;
      while (el && el !== body) {
        if (el.classList && (el.classList.contains('chat-messages') || el.classList.contains('chat-list'))) {
          scrollable = el;
          break;
        }
        el = el.parentElement;
      }

      if (scrollable) {
        const { scrollTop, scrollHeight, clientHeight } = scrollable;
        if (deltaY > 0 && scrollTop <= 0) {
          e.preventDefault();
          return;
        }
        if (deltaY < 0 && scrollTop + clientHeight >= scrollHeight - 1) {
          e.preventDefault();
          return;
        }
        return;
      }

      e.preventDefault();
    }

    document.addEventListener('touchstart', onTouchStart, { passive: true });
    document.addEventListener('touchmove', onTouchMove, { passive: false });

    return () => {
      body.style.overflow = '';
      body.style.position = '';
      body.style.width = '';
      body.style.height = '';
      html.style.overflow = '';
      html.style.overscrollBehavior = '';
      document.removeEventListener('touchstart', onTouchStart);
      document.removeEventListener('touchmove', onTouchMove);
    };
  }, []);

  useEffect(() => { loadConversations(); markChatRead(); }, []);

  useEffect(() => {
    if (isGroup) {
      loadGroupMessages();
      setSelectedUser({ name: lang === 'ar' ? 'جروب الفريق' : 'Team Group', isGroup: true });
    } else if (userId) {
      loadMessages(parseInt(userId));
    }
  }, [userId]);

  useEffect(() => {
    const msgNotifs = notifications.filter(n => n.type === 'message');
    if (msgNotifs.length > 0) {
      loadConversations();
      const lastMsg = msgNotifs[msgNotifs.length - 1];
      if (userId && !isGroup && lastMsg.data.sender_id === parseInt(userId)) {
        setMessages(prev => [...prev, lastMsg.data]);
      }
    }
    const groupNotifs = notifications.filter(n => n.type === 'group_message');
    if (groupNotifs.length > 0) {
      const lastGrp = groupNotifs[groupNotifs.length - 1];
      setGroupLastMsg(lastGrp.data.content);
      if (isGroup) {
        setMessages(prev => {
          if (prev.find(m => m.id === lastGrp.data.id)) return prev;
          return [...prev, lastGrp.data];
        });
      }
    }
  }, [notifications]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  async function loadConversations() {
    try {
      const data = await api.get('/messages/conversations');
      setConversations(data.conversations);
      try {
        const grpData = await api.get('/messages/group');
        if (grpData.messages?.length > 0) {
          setGroupLastMsg(grpData.messages[grpData.messages.length - 1].content);
        }
      } catch {}
    } catch (err) {
      console.error(err);
    }
  }

  async function loadMessages(uid) {
    try {
      const data = await api.get(`/messages/${uid}`);
      setMessages(data.messages);
      let conv = conversations.find(c => c.user_id === uid);
      if (!conv) {
        const cData = await api.get('/messages/conversations');
        conv = cData.conversations.find(c => c.user_id === uid);
      }
      setSelectedUser(conv || { user_id: uid });
      if (socket) {
        socket.emit('mark_read', { sender_id: uid });
      }
    } catch (err) {
      console.error(err);
    }
  }

  async function loadGroupMessages() {
    try {
      const data = await api.get('/messages/group');
      setMessages(data.messages);
    } catch (err) {
      console.error(err);
    }
  }

  async function sendMessage(e) {
    e.preventDefault();
    if (!newMessage.trim() || !userId) return;
    setSending(true);
    try {
      if (isGroup) {
        if (socket) {
          socket.emit('send_group_message', { content: newMessage.trim() });
        } else {
          await api.post('/messages/group', { content: newMessage.trim() });
          loadGroupMessages();
        }
        setNewMessage('');
      } else {
        if (socket) {
          socket.emit('send_message', { receiver_id: parseInt(userId), content: newMessage.trim() });
        } else {
          await api.post('/messages', { receiver_id: parseInt(userId), content: newMessage.trim() });
        }
        setMessages(prev => [...prev, {
          id: Date.now(),
          sender_id: user.id,
          receiver_id: parseInt(userId),
          content: newMessage.trim(),
          sender_name: user.name,
          sender_color: user.avatar_color,
          created_at: new Date().toISOString(),
        }]);
        setNewMessage('');
        loadConversations();
      }
    } catch (err) {
      console.error(err);
    } finally {
      setSending(false);
    }
  }

  useEffect(() => {
    if (!socket) return;
    const handler = (msg) => {
      if (userId && !isGroup && msg.sender_id === parseInt(userId)) {
        setMessages(prev => [...prev, msg]);
        socket.emit('mark_read', { sender_id: parseInt(userId) });
      }
      loadConversations();
    };
    socket.on('new_message', handler);

    const groupHandler = (msg) => {
      setGroupLastMsg(msg.content);
      if (isGroup) {
        setMessages(prev => {
          if (prev.find(m => m.id === msg.id)) return prev;
          return [...prev, msg];
        });
        if (msg.sender_id !== user.id) {
          socket.emit('mark_group_read', { message_ids: [msg.id] });
        }
      }
    };
    socket.on('group_message', groupHandler);

    const readHandler = ({ reader_id }) => {
      if (userId && !isGroup && reader_id === parseInt(userId)) {
        setMessages(prev => prev.map(m =>
          m.sender_id === user.id && !m.is_read ? { ...m, is_read: true, read_at: new Date().toISOString() } : m
        ));
      }
    };
    socket.on('messages_read', readHandler);

    const groupReadHandler = ({ reader_id, message_ids }) => {
      if (isGroup) {
        setMessages(prev => prev.map(m => {
          if (message_ids.includes(m.id)) {
            const existing = m.read_by_ids || [];
            if (!existing.includes(reader_id)) {
              return { ...m, read_by_ids: [...existing, reader_id] };
            }
          }
          return m;
        }));
      }
    };
    socket.on('group_messages_read', groupReadHandler);

    return () => {
      socket.off('new_message', handler);
      socket.off('group_message', groupHandler);
      socket.off('messages_read', readHandler);
      socket.off('group_messages_read', groupReadHandler);
    };
  }, [socket, userId, isGroup, user.id]);

  const selectConversation = (uid) => {
    navigate(`/chat/${uid}`);
  };

  function ReadReceipt({ message }) {
    if (message.sender_id !== user.id) return null;

    const isRead = isGroup
      ? (message.read_by_ids || []).length > 0
      : !!message.is_read;

    const recipientOnline = !isGroup && userId && onlineUsers[parseInt(userId)];

    if (isRead) {
      return <CheckCheck size={14} color="#34b7f1" style={{ flexShrink: 0 }} />;
    }
    if (recipientOnline) {
      return <CheckCheck size={14} color="#999" style={{ flexShrink: 0 }} />;
    }
    return <Check size={14} color="#999" style={{ flexShrink: 0 }} />;
  }

  const initials = (name) => name?.split(' ').map(w => w[0]).join('').slice(0, 2) || '?';
  const roleLabel = (role) => role === 'moderator' ? t('moderator') : role === 'owner' ? t('owner') : t('sales');

  const phoneRegex = /(\+?[\d٠-٩۰-۹][\d٠-٩۰-۹\s\-]{7,15}[\d٠-٩۰-۹])/g;
  function hasPhone(content) {
    phoneRegex.lastIndex = 0;
    const result = phoneRegex.test(content);
    phoneRegex.lastIndex = 0;
    return result;
  }
  function renderMessageContent(content, messageId, chatUserId) {
    const parts = content.split(phoneRegex);
    if (parts.length === 1) return content;
    return parts.map((part, i) => {
      if (phoneRegex.test(part)) {
        phoneRegex.lastIndex = 0;
        return (
          <div key={i} style={{ margin: '6px 0' }}>
            <PhoneActions phone={part.trim()} messageId={messageId} chatUserId={chatUserId} size="small" />
          </div>
        );
      }
      phoneRegex.lastIndex = 0;
      return part;
    });
  }

  return (
    <div ref={chatLayoutRef} className={`chat-layout${userId ? ' has-thread' : ''}`} style={{ margin: '-24px -28px' }}>
      <div className="chat-list">
        <div style={{ padding: '16px', borderBottom: '1px solid var(--border-light)' }}>
          <h3 style={{ fontSize: 16, fontWeight: 600 }}>{t('conversations')}</h3>
        </div>

        {/* Group Chat Entry */}
        <div
          className={`chat-item ${isGroup ? 'active' : ''}`}
          onClick={() => selectConversation('group')}
          style={{ borderBottom: '2px solid var(--border-light)' }}
        >
          <div style={{ position: 'relative' }}>
            <div className="avatar" style={{ background: 'linear-gradient(135deg, #10b981, #059669)' }}>
              <Users size={20} color="#fff" />
            </div>
          </div>
          <div className="chat-item-info">
            <div className="chat-item-name">
              {lang === 'ar' ? 'جروب الفريق' : 'Team Group'}
              <span style={{ fontSize: 11, color: 'var(--text-lighter)', fontWeight: 400, marginInlineStart: 6 }}>
                {lang === 'ar' ? 'الكل' : 'Everyone'}
              </span>
            </div>
            {groupLastMsg && <div className="chat-item-preview">{groupLastMsg}</div>}
          </div>
        </div>

        {conversations.length === 0 ? (
          <div className="empty-state" style={{ padding: 32 }}>
            <MessageCircle size={32} />
            <p>{t('no_conversations')}</p>
          </div>
        ) : (
          conversations.map(c => (
            <div key={c.user_id} className={`chat-item ${parseInt(userId) === c.user_id ? 'active' : ''}`} onClick={() => selectConversation(c.user_id)}>
              <div style={{ position: 'relative' }}>
                <div className="avatar" style={{ background: c.avatar_color || '#6366f1' }}>{initials(c.name)}</div>
                <span style={{ position: 'absolute', bottom: 0, [isRTL ? 'right' : 'left']: 0, width: 10, height: 10, borderRadius: '50%', border: '2px solid #fff', background: onlineUsers[c.user_id] || c.is_online ? '#22c55e' : '#d1d5db' }} />
              </div>
              <div className="chat-item-info">
                <div className="chat-item-name">
                  {c.name}
                  <span style={{ fontSize: 11, color: 'var(--text-lighter)', fontWeight: 400, marginInlineStart: 6 }}>
                    {roleLabel(c.role)}
                  </span>
                </div>
                {c.last_message && <div className="chat-item-preview">{c.last_message}</div>}
                {!onlineUsers[c.user_id] && !c.is_online && c.last_seen && (
                  <div style={{ fontSize: 10, color: 'var(--text-lighter)', marginTop: 1 }}>
                    {lang === 'ar' ? 'آخر ظهور' : 'Last seen'} {timeAgo(c.last_seen, lang)}
                  </div>
                )}
              </div>
              {c.unread_count > 0 && <span className="badge" style={{ background: 'var(--danger)', color: '#fff', padding: '2px 8px', borderRadius: 20, fontSize: 11, fontWeight: 700 }}>{c.unread_count}</span>}
            </div>
          ))
        )}
      </div>

      <div className="chat-thread">
        {!userId ? (
          <div className="empty-state" style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
            <MessageCircle size={48} />
            <h3>{t('choose_conversation')}</h3>
            <p>{t('choose_person')}</p>
          </div>
        ) : (
          <>
            <div style={{ padding: '12px 20px', borderBottom: '1px solid var(--border-light)', background: 'var(--bg-card)', display: 'flex', alignItems: 'center', gap: 10 }}>
              <button className="chat-back-btn" onClick={() => navigate('/chat')} style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 4, display: 'none', alignItems: 'center', color: 'var(--primary)' }}>
                {isRTL ? <ArrowRight size={22} /> : <ArrowLeft size={22} />}
              </button>
              {isGroup ? (
                <>
                  <div className="avatar avatar-sm" style={{ background: 'linear-gradient(135deg, #10b981, #059669)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <Users size={16} color="#fff" />
                  </div>
                  <div>
                    <div style={{ fontWeight: 600, fontSize: 14 }}>{lang === 'ar' ? 'جروب الفريق' : 'Team Group'}</div>
                    <div style={{ fontSize: 11, color: 'var(--text-lighter)' }}>{lang === 'ar' ? 'رسالة للجميع' : 'Message to everyone'}</div>
                  </div>
                </>
              ) : selectedUser && (
                <>
                  <div style={{ position: 'relative' }}>
                    <div className="avatar avatar-sm" style={{ background: selectedUser.avatar_color || '#6366f1' }}>{initials(selectedUser.name)}</div>
                    <span style={{ position: 'absolute', bottom: -1, [isRTL ? 'right' : 'left']: -1, width: 10, height: 10, borderRadius: '50%', border: '2px solid var(--bg-card, #fff)', background: onlineUsers[parseInt(userId)] ? '#22c55e' : '#d1d5db' }} />
                  </div>
                  <div>
                    <div style={{ fontWeight: 600, fontSize: 14 }}>{selectedUser.name}</div>
                    {!onlineUsers[parseInt(userId)] && selectedUser.last_seen && (
                      <div style={{ fontSize: 11, color: 'var(--text-lighter)' }}>
                        {lang === 'ar' ? 'آخر ظهور' : 'Last seen'} {timeAgo(selectedUser.last_seen, lang)}
                      </div>
                    )}
                  </div>
                </>
              )}
            </div>
            <div className="chat-messages">
              {messages.map((m, i) => {
                const isSent = m.sender_id === user.id;
                return (
                  <div key={m.id || i} style={{ display: 'flex', flexDirection: 'column', alignItems: isSent ? (isRTL ? 'flex-start' : 'flex-end') : (isRTL ? 'flex-end' : 'flex-start') }}>
                    {isGroup && !isSent && (
                      <div style={{ display: 'flex', alignItems: 'center', gap: 4, marginBottom: 2, paddingInlineStart: 4 }}>
                        <div style={{ width: 18, height: 18, borderRadius: 9, background: m.sender_color || '#6366f1', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 8, fontWeight: 700, color: '#fff' }}>
                          {initials(m.sender_name)}
                        </div>
                        <span style={{ fontSize: 11, fontWeight: 600, color: m.sender_color || 'var(--primary)' }}>{m.sender_name}</span>
                      </div>
                    )}
                    <div className={`message-bubble ${isSent ? 'sent' : 'received'}`}
                      style={hasPhone(m.content) ? {
                        background: 'transparent',
                        color: 'var(--text)',
                        border: 'none',
                        padding: '4px 0',
                      } : undefined}
                    >
                      {renderMessageContent(m.content, m.id, isGroup ? null : parseInt(userId))}
                    </div>
                    <div className="message-time" style={{ display: 'flex', alignItems: 'center', gap: 3 }}>
                      {formatTime(m.created_at, lang)}
                      <ReadReceipt message={m} />
                    </div>
                  </div>
                );
              })}
              <div ref={messagesEndRef} />
            </div>
            <form className="chat-input-area" onSubmit={sendMessage}>
              <textarea value={newMessage} onChange={e => setNewMessage(e.target.value)} placeholder={isGroup ? (lang === 'ar' ? 'اكتب رسالة للجميع...' : 'Message everyone...') : t('type_message')} rows={1}
                onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendMessage(e); }}} />
              <button type="submit" className="btn btn-primary btn-icon" disabled={!newMessage.trim() || sending}>
                <Send size={20} />
              </button>
            </form>
          </>
        )}
      </div>
    </div>
  );
}
