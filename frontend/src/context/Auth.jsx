import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { api, getToken, setToken, setUnauthorizedHandler } from '../api.js';
import { useToast } from './Toast.jsx';

const Ctx = createContext(null);
export const useAuth = () => useContext(Ctx);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [ready, setReady] = useState(!getToken());
  const toast = useToast();

  const logout = useCallback(() => { setToken(null); setUser(null); }, []);

  useEffect(() => {
    setUnauthorizedHandler(() => { logout(); toast('Сессия истекла, войдите снова', 'error'); });
    if (!getToken()) return;
    api('/auth/me').then(setUser).catch(() => setToken(null)).then(() => setReady(true));
  }, []); // eslint-disable-line

  const login = async (phone, password) => {
    const r = await api('/auth/login', { method: 'POST', body: { phone, password } });
    setToken(r.token); setUser(r.user);
    return r.user;
  };
  const register = async (full_name, phone, password) => {
    const r = await api('/auth/register', { method: 'POST', body: { full_name, phone, password } });
    setToken(r.token); setUser(r.user);
    return r.user;
  };

  return <Ctx.Provider value={{ user, ready, login, register, logout }}>{children}</Ctx.Provider>;
}
