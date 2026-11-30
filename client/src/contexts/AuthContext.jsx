import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { api } from '../utils/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    try {
      const cached = localStorage.getItem('boulevard_user');
      return cached ? JSON.parse(cached) : null;
    } catch { return null; }
  });
  const [loading, setLoading] = useState(() => {
    return !localStorage.getItem('boulevard_user') && !!localStorage.getItem('boulevard_token');
  });

  useEffect(() => {
    const token = localStorage.getItem('boulevard_token');
    if (token) {
      api.get('/auth/me')
        .then(data => {
          setUser(data.user);
          try { localStorage.setItem('boulevard_user', JSON.stringify(data.user)); } catch {}
        })
        .catch(() => {
          localStorage.removeItem('boulevard_token');
          localStorage.removeItem('boulevard_user');
          setUser(null);
        })
        .finally(() => setLoading(false));
    } else {
      localStorage.removeItem('boulevard_user');
      setLoading(false);
    }
  }, []);

  const login = useCallback(async (email, password) => {
    const data = await api.post('/auth/login', { email, password });
    localStorage.setItem('boulevard_token', data.token);
    try { localStorage.setItem('boulevard_user', JSON.stringify(data.user)); } catch {}
    setUser(data.user);
    return data.user;
  }, []);

  const register = useCallback(async (name, email, password, phone, inviteCode) => {
    const data = await api.post('/auth/register', {
      name, email, password, phone, invite_code: inviteCode,
    });
    localStorage.setItem('boulevard_token', data.token);
    setUser(data.user);
    return data.user;
  }, []);

  const logout = useCallback(() => {
    localStorage.removeItem('boulevard_token');
    localStorage.removeItem('boulevard_user');
    setUser(null);
  }, []);

  const updateUser = useCallback((updates) => {
    setUser(prev => ({ ...prev, ...updates }));
  }, []);

  const setUserDirect = useCallback((userData) => {
    setUser(userData);
  }, []);

  return (
    <AuthContext.Provider value={{ user, loading, login, register, logout, updateUser, setUserDirect }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
