import { createContext, useContext, useEffect, useState, useRef, useCallback } from 'react';
import { io } from 'socket.io-client';
import { useAuth } from './AuthContext';
import { api } from '../utils/api';
import { playNotificationSound } from '../components/ToastNotification';

const SocketContext = createContext(null);

export function SocketProvider({ children }) {
  const { user } = useAuth();
  const [socket, setSocket] = useState(null);
  const [onlineUsers, setOnlineUsers] = useState({});
  const [notifications, setNotifications] = useState([]);
  const [followupAlarms, setFollowupAlarms] = useState([]);
  const [dataVersion, setDataVersion] = useState(0);
  const [toasts, setToasts] = useState([]);
  const [unreadCounts, setUnreadCounts] = useState({ chat: 0, inbox: 0, followups: 0 });
  const socketRef = useRef(null);
  const toastIdRef = useRef(1);
  const [readNotifIds, setReadNotifIds] = useState(new Set());

  const addToast = useCallback((toast) => {
    const id = toastIdRef.current++;
    setToasts(prev => [...prev.slice(-4), { ...toast, id }]);
    playNotificationSound();
    return id;
  }, []);

  const markNotifRead = useCallback((id) => {
    setReadNotifIds(prev => {
      const next = new Set(prev);
      next.add(id);
      return next;
    });
  }, []);

  const dismissToast = useCallback((id) => {
    setToasts(prev => prev.filter(t => t.id !== id));
  }, []);

  const refreshUnreadCounts = useCallback(async () => {
    if (!user) return;
    try {
      const [chatData, inboxData] = await Promise.all([
        api.get('/messages/unread-count').catch(() => ({ count: 0 })),
        api.get('/social/stats').catch(() => ({ stats: { unread: 0 } })),
      ]);
      setUnreadCounts(prev => ({
        ...prev,
        chat: chatData.count || 0,
        inbox: inboxData.stats?.unread || 0,
      }));
    } catch {}
  }, [user]);

  useEffect(() => {
    if (!user) {
      if (socketRef.current) {
        socketRef.current.disconnect();
        socketRef.current = null;
        setSocket(null);
      }
      setUnreadCounts({ chat: 0, inbox: 0, followups: 0 });
      return;
    }

    refreshUnreadCounts();

    const token = localStorage.getItem('boulevard_token');
    const s = io(window.location.origin, { auth: { token } });
    socketRef.current = s;
    setSocket(s);

    s.on('user_status', ({ userId, isOnline }) => {
      setOnlineUsers(prev => ({ ...prev, [userId]: isOnline }));
    });

    if ('Notification' in window && Notification.permission === 'default') {
      Notification.requestPermission();
    }

    s.on('new_message', (message) => {
      setNotifications(prev => [...prev, { type: 'message', data: message, id: Date.now() }]);
      setUnreadCounts(prev => ({ ...prev, chat: prev.chat + 1 }));

      if (message.sender_id !== user.id) {
        addToast({
          type: 'chat',
          title: message.sender_name || 'رسالة جديدة',
          body: message.content,
          avatar: message.sender_name?.split(' ').map(w => w[0]).join('').slice(0, 2),
          avatarColor: message.sender_color || '#4F7CAC',
          path: `/chat/${message.sender_id}`,
          canReply: true,
          replyTo: message.sender_id,
        });

        if ('Notification' in window && Notification.permission === 'granted') {
          try { new Notification(message.sender_name || 'رسالة جديدة', { body: message.content, icon: '/logo.png', tag: `msg-${message.id}` }); } catch(e) {}
        }
      }
    });

    s.on('group_message', (message) => {
      setNotifications(prev => [...prev, { type: 'group_message', data: message, id: Date.now() }]);
      setUnreadCounts(prev => ({ ...prev, chat: prev.chat + 1 }));

      if (message.sender_id !== user.id) {
        addToast({
          type: 'chat',
          title: message.sender_name || 'رسالة جديدة',
          body: `[جروب] ${message.content}`,
          avatar: message.sender_name?.split(' ').map(w => w[0]).join('').slice(0, 2),
          avatarColor: message.sender_color || '#10b981',
          path: '/chat/group',
          canReply: false,
        });

        if ('Notification' in window && Notification.permission === 'granted') {
          try { new Notification(`${message.sender_name} - جروب`, { body: message.content, icon: '/logo.png', tag: `grp-${message.id}` }); } catch(e) {}
        }
      }
    });

    s.on('new_message_notification', (data) => {
      setNotifications(prev => [...prev, { type: 'message_notif', data, id: Date.now() }]);
      setUnreadCounts(prev => ({ ...prev, chat: prev.chat + 1 }));

      addToast({
        type: 'chat',
        title: data.from || 'رسالة جديدة',
        body: data.content || data.message || 'لديك رسالة جديدة',
        path: '/chat',
        canReply: false,
      });

      if ('Notification' in window && Notification.permission === 'granted') {
        try { new Notification(data.from || 'رسالة جديدة', { body: data.content || 'لديك رسالة جديدة', icon: '/logo.png', tag: `notif-${Date.now()}` }); } catch(e) {}
      }
    });

    s.on('followup_alarm', ({ followups, count }) => {
      setFollowupAlarms(followups);
      setUnreadCounts(prev => ({ ...prev, followups: count }));
      if (count > 0) {
        setNotifications(prev => [...prev, {
          type: 'followup', data: { count, followups }, id: Date.now()
        }]);
        addToast({
          type: 'followup',
          title: 'تذكير المتابعات',
          body: `لديك ${count} متابعات مطلوبة اليوم`,
          path: '/followups',
          canReply: false,
        });
      }
    });

    s.on('followup_alarm_all', (data) => {
      setNotifications(prev => [...prev, { type: 'followup_all', data, id: Date.now() }]);
    });

    s.on('data_changed', () => {
      setDataVersion(v => v + 1);
      refreshUnreadCounts();
    });

    s.on('user_status_change', ({ online_ids }) => {
      const map = {};
      online_ids.forEach(id => { map[id] = true; });
      setOnlineUsers(map);
    });

    s.on('social_message', (data) => {
      setUnreadCounts(prev => ({ ...prev, inbox: prev.inbox + 1 }));
      addToast({
        type: 'message',
        title: data.contact_name || 'رسالة جديدة',
        body: data.content || 'رسالة واردة جديدة',
        path: '/inbox',
        canReply: false,
      });
    });

    s.on('recognition', (data) => {
      addToast({
        type: 'recognition',
        title: data.title || 'تهنئة!',
        body: data.message || 'تم تكريم موظف متميز',
        canReply: false,
      });
    });

    return () => {
      s.disconnect();
      socketRef.current = null;
    };
  }, [user]);

  const clearNotification = (id) => {
    setNotifications(prev => prev.filter(n => n.id !== id));
  };

  const clearAllNotifications = () => setNotifications([]);

  const triggerRefresh = () => {
    setDataVersion(v => v + 1);
    refreshUnreadCounts();
  };

  const markChatRead = () => setUnreadCounts(prev => ({ ...prev, chat: 0 }));
  const markInboxRead = () => setUnreadCounts(prev => ({ ...prev, inbox: 0 }));
  const markFollowupsRead = () => setUnreadCounts(prev => ({ ...prev, followups: 0 }));

  const sendReply = useCallback(async (toast, text) => {
    if (!socketRef.current || !toast.replyTo) return;
    socketRef.current.emit('send_message', { receiver_id: toast.replyTo, content: text });
  }, []);

  return (
    <SocketContext.Provider value={{
      socket, onlineUsers, notifications, followupAlarms, dataVersion, triggerRefresh,
      clearNotification, clearAllNotifications,
      toasts, addToast, dismissToast, sendReply,
      unreadCounts, markChatRead, markInboxRead, markFollowupsRead, refreshUnreadCounts,
      readNotifIds, markNotifRead,
    }}>
      {children}
    </SocketContext.Provider>
  );
}

export function useSocket() {
  return useContext(SocketContext);
}
