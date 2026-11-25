import { createContext, useContext, useEffect, useState, useRef } from 'react';
import { io } from 'socket.io-client';
import { useAuth } from './AuthContext';

const SocketContext = createContext(null);

export function SocketProvider({ children }) {
  const { user } = useAuth();
  const [socket, setSocket] = useState(null);
  const [onlineUsers, setOnlineUsers] = useState({});
  const [notifications, setNotifications] = useState([]);
  const [followupAlarms, setFollowupAlarms] = useState([]);
  const [dataVersion, setDataVersion] = useState(0);
  const socketRef = useRef(null);

  useEffect(() => {
    if (!user) {
      if (socketRef.current) {
        socketRef.current.disconnect();
        socketRef.current = null;
        setSocket(null);
      }
      return;
    }

    const token = localStorage.getItem('boulevard_token');
    const s = io(window.location.origin, { auth: { token } });
    socketRef.current = s;
    setSocket(s);

    s.on('user_status', ({ userId, isOnline }) => {
      setOnlineUsers(prev => ({ ...prev, [userId]: isOnline }));
    });

    s.on('new_message', (message) => {
      setNotifications(prev => [...prev, { type: 'message', data: message, id: Date.now() }]);
    });

    s.on('new_message_notification', (data) => {
      setNotifications(prev => [...prev, { type: 'message_notif', data, id: Date.now() }]);
    });

    s.on('followup_alarm', ({ followups, count }) => {
      setFollowupAlarms(followups);
      if (count > 0) {
        setNotifications(prev => [...prev, {
          type: 'followup',
          data: { count, followups },
          id: Date.now()
        }]);
      }
    });

    s.on('followup_alarm_all', (data) => {
      setNotifications(prev => [...prev, { type: 'followup_all', data, id: Date.now() }]);
    });

    s.on('data_changed', () => {
      setDataVersion(v => v + 1);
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

  const triggerRefresh = () => setDataVersion(v => v + 1);

  return (
    <SocketContext.Provider value={{
      socket, onlineUsers, notifications, followupAlarms, dataVersion, triggerRefresh,
      clearNotification, clearAllNotifications
    }}>
      {children}
    </SocketContext.Provider>
  );
}

export function useSocket() {
  return useContext(SocketContext);
}
