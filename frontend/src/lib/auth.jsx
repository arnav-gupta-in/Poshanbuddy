import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { api, getToken, setToken, setUnauthorizedHandler } from './api.js';

const AuthContext = createContext(null);
export const useAuth = () => useContext(AuthContext);

/** Where each role lands after logging in. */
export function homePathFor(user) {
  switch (user?.role) {
    case 'child': return user.child_id ? `/child/${user.child_id}` : '/';
    case 'parent': return '/parent';
    case 'worker': return '/worker';
    case 'admin': return '/admin';
    default: return '/';
  }
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    try { return JSON.parse(localStorage.getItem('pb_user')); } catch { return null; }
  });
  const [ready, setReady] = useState(!getToken());

  const logout = useCallback(() => {
    setToken(null);
    localStorage.removeItem('pb_user');
    setUser(null);
  }, []);

  const startSession = useCallback((data) => {
    setToken(data.token);
    localStorage.setItem('pb_user', JSON.stringify(data.user));
    setUser(data.user);
    return data.user;
  }, []);

  // Validate any stored token on app start.
  useEffect(() => {
    setUnauthorizedHandler(logout);
    if (!getToken()) return;
    api.get('/auth/me')
      .then(({ user: u }) => { localStorage.setItem('pb_user', JSON.stringify(u)); setUser(u); })
      .catch(() => {})
      .finally(() => setReady(true));
  }, [logout]);

  const login = useCallback(async (identifier, password) => startSession(await api.post('/auth/login', { identifier, password })), [startSession]);
  const register = useCallback(async (payload) => startSession(await api.post('/auth/register', payload)), [startSession]);

  const value = useMemo(() => ({ user, ready, login, register, logout }), [user, ready, login, register, logout]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
