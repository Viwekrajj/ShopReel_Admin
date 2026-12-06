import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import { registerUnauthorizedHandler, TOKEN_STORAGE_KEY, USER_STORAGE_KEY } from '@/api/client';
import type { AdminMeDto, AdminRole } from '@/api/types';

interface AuthContextValue {
  user: AdminMeDto | null;
  token: string | null;
  login: (token: string, user: AdminMeDto) => void;
  logout: () => void;
  hasRole: (roles: AdminRole[]) => boolean;
  canEdit: boolean;
  canManageAdmins: boolean;
}

const AuthContext = createContext<AuthContextValue | null>(null);

function readUser(): AdminMeDto | null {
  try {
    const raw = sessionStorage.getItem(USER_STORAGE_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as AdminMeDto;
  } catch {
    return null;
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [token, setToken] = useState<string | null>(() => sessionStorage.getItem(TOKEN_STORAGE_KEY));
  const [user, setUser] = useState<AdminMeDto | null>(() => readUser());

  const login = useCallback((nextToken: string, nextUser: AdminMeDto) => {
    sessionStorage.setItem(TOKEN_STORAGE_KEY, nextToken);
    sessionStorage.setItem(USER_STORAGE_KEY, JSON.stringify(nextUser));
    setToken(nextToken);
    setUser(nextUser);
  }, []);

  const logout = useCallback(() => {
    sessionStorage.removeItem(TOKEN_STORAGE_KEY);
    sessionStorage.removeItem(USER_STORAGE_KEY);
    setToken(null);
    setUser(null);
  }, []);

  useEffect(() => {
    registerUnauthorizedHandler(() => {
      setToken(null);
      setUser(null);
    });
  }, []);

  const value = useMemo<AuthContextValue>(() => {
    const hasRole = (roles: AdminRole[]) => !!user && roles.includes(user.role);
    return {
      user,
      token,
      login,
      logout,
      hasRole,
      canEdit: hasRole(['SUPERADMIN', 'EDITOR']),
      canManageAdmins: hasRole(['SUPERADMIN']),
    };
  }, [user, token, login, logout]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
