'use client';

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { QueryClient, QueryClientProvider, useQueryClient } from '@tanstack/react-query';
import { authStorage } from '@/lib/auth-storage';
import { authService } from '@/services/auth.service';

const AuthContext = createContext(null);

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth harus digunakan di dalam AppProviders.');
  }
  return ctx;
}

function AuthProvider({ children }) {
  const queryClient = useQueryClient();
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  const hydrate = useCallback(async () => {
    const savedToken = authStorage.getToken();
    const savedUser = authStorage.getUser();

    if (!savedToken) {
      setUser(null);
      setToken(null);
      setIsLoading(false);
      return;
    }

    setToken(savedToken);
    if (savedUser) {
      setUser(savedUser);
    }

    try {
      const res = await authService.getMe();
      if (res?.data) {
        setUser(res.data);
        authStorage.setSession(savedToken, res.data);
      }
    } catch {
      authStorage.clearSession();
      setToken(null);
      setUser(null);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    hydrate();
  }, [hydrate]);

  const setSession = useCallback(
    (nextToken, nextUser) => {
      setIsLoggingOut(false);
      authStorage.setSession(nextToken, nextUser);
      setToken(nextToken);
      setUser(nextUser);
      queryClient.clear();
    },
    [queryClient],
  );

  const logout = useCallback(async () => {
    setIsLoggingOut(true);
    try {
      await authService.logout();
    } catch {
      // Tetap bersihkan sesi lokal walau server tidak merespons
    } finally {
      authStorage.clearSession();
      setToken(null);
      setUser(null);
      queryClient.clear();
      setTimeout(() => setIsLoggingOut(false), 300);
    }
  }, [queryClient]);

  const value = useMemo(
    () => ({
      user,
      token,
      isLoading,
      isLoggingOut,
      isAuthenticated: Boolean(token && user),
      setSession,
      refreshUser: hydrate,
      logout,
    }),
    [user, token, isLoading, isLoggingOut, setSession, hydrate, logout],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export default function AppProviders({ children }) {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            staleTime: 30 * 1000,
            retry: 1,
            refetchOnWindowFocus: false,
          },
        },
      }),
  );

  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>{children}</AuthProvider>
    </QueryClientProvider>
  );
}
