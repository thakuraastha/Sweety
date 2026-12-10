import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { api, getStoredAuth, storeAuth } from '../api/client';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [auth, setAuth] = useState(getStoredAuth);

  const saveAuth = useCallback((value) => {
    storeAuth(value);
    setAuth(value);
  }, []);

  const login = useCallback(async (credentials) => saveAuth(await api.login(credentials)), [saveAuth]);
  const register = useCallback(async (details) => saveAuth(await api.register(details)), [saveAuth]);
  const logout = useCallback(() => saveAuth(null), [saveAuth]);

  // The API client fires this event when the server says the token is no longer valid.
  useEffect(() => {
    window.addEventListener('sweety:unauthorized', logout);
    return () => window.removeEventListener('sweety:unauthorized', logout);
  }, [logout]);

  const value = useMemo(
    () => ({
      user: auth?.user ?? null,
      // Accounts created before roles existed are patients
      role: auth?.user?.role ?? 'patient',
      isLoggedIn: Boolean(auth?.token),
      login,
      register,
      logout,
    }),
    [auth, login, register, logout]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

// Where each role lands after logging in
export function homePath(role) {
  return role === 'doctor' ? '/patients' : '/';
}

export function useAuth() {
  return useContext(AuthContext);
}
