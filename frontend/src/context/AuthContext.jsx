/**
 * AuthContext — Authentification JWT (token en LocalStorage).
 */
import { createContext, useContext, useEffect, useMemo, useState, useCallback } from 'react';
import { authApi } from '../api/endpoints';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  // Restaure la session au démarrage.
  useEffect(() => {
    const token = localStorage.getItem('dss_token');
    if (!token) { setLoading(false); return; }
    authApi.me()
      .then((data) => setUser(data.user))
      .catch(() => localStorage.removeItem('dss_token'))
      .finally(() => setLoading(false));
  }, []);

  const login = useCallback(async (payload) => {
    const data = await authApi.login(payload);
    localStorage.setItem('dss_token', data.token);
    setUser(data.user);
    return data.user;
  }, []);

  const register = useCallback(async (payload) => {
    const data = await authApi.register(payload);
    localStorage.setItem('dss_token', data.token);
    setUser(data.user);
    return data.user;
  }, []);

  const logout = useCallback(() => {
    localStorage.removeItem('dss_token');
    setUser(null);
  }, []);

  const updateProfile = useCallback(async (payload) => {
    const data = await authApi.update(payload);
    setUser(data.user);
    return data.user;
  }, []);

  const value = useMemo(() => ({
    user, loading, isAuthenticated: !!user,
    login, register, logout, updateProfile
  }), [user, loading, login, register, logout, updateProfile]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth doit être utilisé dans AuthProvider');
  return ctx;
}
