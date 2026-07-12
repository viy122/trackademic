import { createContext, useContext, useEffect, useMemo, useState } from 'react';

import { api, ApiError, setAuthToken } from '@/lib/api';
import * as SecureStorage from '@/lib/secure-storage';
import type { Role, User } from '@/lib/types';

const TOKEN_KEY = 'trackademic_token';

type AuthContextValue = {
  isLoading: boolean;
  token: string | null;
  role: Role | null;
  user: User | null;
  /** Kept for the student screens that render the profile header. */
  student: User | null;
  login: (username: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [isLoading, setIsLoading] = useState(true);
  const [token, setToken] = useState<string | null>(null);
  const [role, setRole] = useState<Role | null>(null);
  const [user, setUser] = useState<User | null>(null);

  useEffect(() => {
    (async () => {
      const storedToken = await SecureStorage.getItem(TOKEN_KEY);
      if (storedToken) {
        setAuthToken(storedToken);
        try {
          const data = await api.get('/api/auth/me');
          setToken(storedToken);
          setRole(data.role);
          setUser(data.user);
        } catch {
          await SecureStorage.deleteItem(TOKEN_KEY);
          setAuthToken(null);
        }
      }
      setIsLoading(false);
    })();
  }, []);

  const login = async (username: string, password: string) => {
    const data = await api.post('/api/auth/login', { username, password });
    await SecureStorage.setItem(TOKEN_KEY, data.token);
    setAuthToken(data.token);
    setToken(data.token);
    setRole(data.role);
    setUser(data.user);
  };

  const logout = async () => {
    await SecureStorage.deleteItem(TOKEN_KEY);
    setAuthToken(null);
    setToken(null);
    setRole(null);
    setUser(null);
  };

  const value = useMemo(
    () => ({ isLoading, token, role, user, student: role === 'student' ? user : null, login, logout }),
    [isLoading, token, role, user]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return ctx;
}

export { ApiError };
