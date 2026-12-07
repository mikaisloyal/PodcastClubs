import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { authApi } from '../api/auth';
import { setSessionExpiredHandler } from '../api/client';
import { setDataUser } from '../api/data';
import { tokens } from '../api/tokens';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [checking, setChecking] = useState(true);

  const signIn = useCallback((u) => { setDataUser(u); setUser(u); }, []);

  // On page load: if tokens are stored, ask Django who we are.
  useEffect(() => {
    setSessionExpiredHandler(() => setUser(null));
    if (!tokens.access && !tokens.refresh) { setChecking(false); return; }
    authApi.profile()
      .then(signIn)
      .catch(() => tokens.clear())
      .finally(() => setChecking(false));
  }, [signIn]);

  const value = useMemo(() => ({
    user,
    checking,
    login: async (email, password) => signIn(await authApi.login(email, password)),
    register: async (form) => signIn(await authApi.register(form)),
    logout: async () => { try { await authApi.logout(); } finally { setUser(null); } },
  }), [user, checking, signIn]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export const useAuth = () => useContext(AuthContext);
