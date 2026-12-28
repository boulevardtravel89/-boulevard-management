import { createContext, useContext, useState, useEffect } from 'react';

const AuthContext = createContext();

const STORAGE_KEY = 'boulevard-user';
const USERS_KEY = 'boulevard-users';
const ADMIN_PIN = '2027';

function getStoredUser() {
  try {
    const data = localStorage.getItem(STORAGE_KEY);
    return data ? JSON.parse(data) : null;
  } catch { return null; }
}

function getUsers() {
  try {
    const data = localStorage.getItem(USERS_KEY);
    return data ? JSON.parse(data) : [];
  } catch { return []; }
}

function saveUsers(users) {
  localStorage.setItem(USERS_KEY, JSON.stringify(users));
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(getStoredUser);

  useEffect(() => {
    if (user) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(user));
    } else {
      localStorage.removeItem(STORAGE_KEY);
    }
  }, [user]);

  function register(userData) {
    const users = getUsers();
    const exists = users.find(u => u.email === userData.email);
    if (exists) return { success: false, error: 'exists' };

    const isFirstUser = users.length === 0;
    const newUser = {
      ...userData,
      id: Date.now().toString(),
      createdAt: new Date().toISOString(),
      role: isFirstUser ? 'admin' : 'customer',
    };
    delete newUser.password;

    users.push({ ...newUser, password: userData.password });
    saveUsers(users);
    setUser(newUser);
    return { success: true };
  }

  function login(email, password) {
    const users = getUsers();
    const found = users.find(u => u.email === email && u.password === password);
    if (!found) return { success: false, error: 'invalid' };

    const { password: _, ...userData } = found;
    setUser(userData);
    return { success: true };
  }

  function verifyAdmin(pin) {
    if (pin === ADMIN_PIN && user) {
      const updated = { ...user, role: 'admin' };
      setUser(updated);
      const users = getUsers();
      const idx = users.findIndex(u => u.id === user.id);
      if (idx >= 0) { users[idx].role = 'admin'; saveUsers(users); }
      return true;
    }
    return false;
  }

  function logout() {
    setUser(null);
  }

  const isAdmin = user?.role === 'admin';

  return (
    <AuthContext.Provider value={{ user, login, register, logout, verifyAdmin, isLoggedIn: !!user, isAdmin }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
