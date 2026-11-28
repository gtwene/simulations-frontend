'use client';
import { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { api, setToken, getToken } from './api';
import { signInWithGooglePopup } from './firebase';

const AuthCtx = createContext(null);
export const useAuth = () => useContext(AuthCtx);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    if (!getToken()) { setUser(null); setLoading(false); return; }
    try { setUser((await api('/auth/me')).user); } catch { setToken(null); setUser(null); }
    setLoading(false);
  }, []);
  useEffect(() => { refresh(); }, [refresh]);

  const login = async (email, password, rememberMe = true) => {
    const d = await api('/auth/login', { method: 'POST', body: { email, password, rememberMe } });
    setToken(d.token, { remember: rememberMe });
    if (typeof window !== 'undefined') {
      if (rememberMe) localStorage.setItem('sgh_remember_email', email.trim());
      else localStorage.removeItem('sgh_remember_email');
    }
    setUser(d.user);
    return d.user;
  };
  const signup = async (payload) => {
    const d = await api('/auth/signup', { method: 'POST', body: payload });
    setToken(d.token); setUser(d.user); return d.user;
  };
  const loginWithGoogle = async ({ wantsToCreate = false, phone = '' } = {}) => {
    const { idToken } = await signInWithGooglePopup();
    const d = await api('/auth/google', {
      method: 'POST',
      body: { idToken, wantsToCreate, phone: phone.trim() || undefined }
    });
    setToken(d.token);
    setUser(d.user);
    return d.user;
  };
  const logout = () => { setToken(null); setUser(null); };

  return (
    <AuthCtx.Provider value={{ user, loading, login, signup, loginWithGoogle, logout, refresh }}>
      {children}
    </AuthCtx.Provider>
  );
}
