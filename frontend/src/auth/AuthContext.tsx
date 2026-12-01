import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { api, setUnauthorizedHandler, tokenStore } from '../api/client';

interface AuthValue {
  isAdmin: boolean;
  login: (password: string) => Promise<void>;
  logout: () => void;
}

const AuthContext = createContext<AuthValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [token, setToken] = useState<string | null>(() => tokenStore.get());

  const logout = useCallback(() => {
    tokenStore.set(null);
    setToken(null);
  }, []);

  const login = useCallback(async (password: string) => {
    const { token: received } = await api.login(password);
    tokenStore.set(received);
    setToken(received);
  }, []);

  // Si l'API refuse le jeton (expiré), on déconnecte : l'utilisateur est renvoyé vers la page de connexion.
  useEffect(() => setUnauthorizedHandler(logout), [logout]);

  const value = useMemo(() => ({ isAdmin: Boolean(token), login, logout }), [token, login, logout]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthValue {
  const value = useContext(AuthContext);
  if (!value) throw new Error('useAuth doit être utilisé dans <AuthProvider>.');
  return value;
}
