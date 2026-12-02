import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { authApi, usersApi } from '../api/endpoints';
import { ApiError, getAuthToken, setAuthToken, setUnauthorizedHandler } from '../api/client';
import type { User } from '../types/api';
import { useAccessibility } from './AccessibilityContext';
import { useToast } from './ToastContext';

interface AuthContextValue {
  user: User | null;
  isAuthenticated: boolean;
  authReady: boolean;
  login: (email: string, password: string) => Promise<User>;
  register: (payload: {
    fullName: string;
    email: string;
    password: string;
    city?: string;
  }) => Promise<User>;
  logout: () => void;
  refreshMe: () => Promise<User | null>;
  updateUserLocal: (user: User) => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const { hydrateFromServer } = useAccessibility();
  const { showToast } = useToast();

  useEffect(() => {
    setUnauthorizedHandler(() => {
      setUser((prev) => {
        if (prev) {
          showToast('Your session expired. Please sign in again.', 'info');
        }
        return null;
      });
    });
    return () => {
      setUnauthorizedHandler(null);
    };
  }, [showToast]);

  useEffect(() => {
    let active = true;
    const token = getAuthToken();
    if (!token) {
      setAuthReady(true);
      return;
    }
    usersApi
      .getMe()
      .then((res) => {
        if (!active) return;
        setUser(res.user);
        hydrateFromServer(res.user.accessibility);
      })
      .catch((err) => {
        if (!active) return;
        // Preserve valid auth token if the user launched offline or backend had a transient 5xx
        if (err instanceof ApiError && err.status === 401) {
          setAuthToken(null);
          setUser(null);
        }
      })
      .finally(() => {
        if (active) setAuthReady(true);
      });
    return () => {
      active = false;
    };
  }, [hydrateFromServer]);

  const login = useCallback(
    async (email: string, password: string) => {
      const res = await authApi.login({ email, password });
      setAuthToken(res.accessToken);
      setUser(res.user);
      hydrateFromServer(res.user.accessibility);
      return res.user;
    },
    [hydrateFromServer],
  );

  const register = useCallback(
    async (payload: { fullName: string; email: string; password: string; city?: string }) => {
      const res = await authApi.register(payload);
      setAuthToken(res.accessToken);
      setUser(res.user);
      hydrateFromServer(res.user.accessibility);
      return res.user;
    },
    [hydrateFromServer],
  );

  const logout = useCallback(() => {
    setAuthToken(null);
    setUser(null);
  }, []);

  const refreshMe = useCallback(async () => {
    try {
      const res = await usersApi.getMe();
      setUser(res.user);
      return res.user;
    } catch {
      return null;
    }
  }, []);

  const updateUserLocal = useCallback((nextUser: User) => {
    setUser(nextUser);
  }, []);

  const value = useMemo(
    () => ({
      user,
      isAuthenticated: Boolean(user),
      authReady,
      login,
      register,
      logout,
      refreshMe,
      updateUserLocal,
    }),
    [user, authReady, login, register, logout, refreshMe, updateUserLocal],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
