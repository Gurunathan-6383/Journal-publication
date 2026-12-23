import { createContext, useContext, useEffect, useState } from 'react';
import api from '../api/client';
const AuthContext = createContext(null);
function readStoredUser() {
  try {
    const raw = localStorage.getItem('s3_admin_user');
    if (raw === null || raw === undefined) return null;
    const trimmed = String(raw).trim();
    if (!trimmed || trimmed === 'undefined' || trimmed === 'null') return null;
    try {
      const parsed = JSON.parse(trimmed);
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
        return parsed;
      }
      localStorage.removeItem('s3_admin_user');
      return null;
    } catch {
      localStorage.removeItem('s3_admin_user');
      return null;
    }
  } catch {
    return null;
  }
}
export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => readStoredUser());
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    let token = null;
    try {
      token = localStorage.getItem('s3_admin_token');
    } catch {
      token = null;
    }
    if (!token || token === 'undefined' || token === 'null' || String(token).trim() === '') {
      setLoading(false);
      return;
    }
    api.get('/auth/me')
      .then((res) => {
        const nextUser = res?.data?.user;
        if (nextUser && typeof nextUser === 'object') {
          setUser(nextUser);
          try {
            localStorage.setItem('s3_admin_user', JSON.stringify(nextUser));
          } catch{
          }
        } else {
          setUser(null);
        }
      })
      .catch(() => {
        let tokenStillPresent = null;
        try { tokenStillPresent = localStorage.getItem('s3_admin_token'); } catch { tokenStillPresent = null; }
        if (!tokenStillPresent) {
          setUser(null);
          try { localStorage.removeItem('s3_admin_user'); } catch {}
          return;
        }
        setUser((prev) => prev || readStoredUser());
      })
      .finally(() => setLoading(false));
  }, []);
  const login = async (email, password) => {
    const res = await api.post('/auth/login', { email, password });
    const nextUser = res?.data?.user ?? null;
    const token = res?.data?.token;
    try {
      if (token) localStorage.setItem('s3_admin_token', token);
      if (nextUser && typeof nextUser === 'object') {
        localStorage.setItem('s3_admin_user', JSON.stringify(nextUser));
      } else {
        localStorage.removeItem('s3_admin_user');
      }
    } catch {
    }
    setUser(nextUser);
    return nextUser;
  };
  const logout = () => {
    try {
      localStorage.removeItem('s3_admin_token');
      localStorage.removeItem('s3_admin_user');
    } catch {
    }
    setUser(null);
  };
  return (
    <AuthContext.Provider value={{ user, setUser, loading, login, logout, isAuthenticated: !!user }}>
      {children}
    </AuthContext.Provider>
  );
}
export function useAuth() {
  return useContext(AuthContext);
}
