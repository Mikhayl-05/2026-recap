import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { flushSync } from 'react-dom';
import type { Profile, ThemePreference } from '../types/archive';

interface ThemeToggleOrigin {
  x?: number;
  y?: number;
}

interface AuthStatusResponse {
  authenticated: boolean;
  needs_claim: boolean;
  uses_env_passcode: boolean;
  backend_mode: 'supabase' | 'local-sqlite';
  profile: Profile | null;
}

interface ArchiveContextValue {
  theme: 'light' | 'dark';
  themePreference: ThemePreference;
  setTheme: (next: 'light' | 'dark') => void;
  toggleTheme: (origin?: ThemeToggleOrigin) => void;
  applyRouteDefaultTheme: (routeTheme: 'light' | 'dark') => void;
  authToken: string | null;
  authStatus: AuthStatusResponse | null;
  refreshAuthStatus: (tokenOverride?: string | null) => Promise<void>;
  setSessionToken: (token: string | null, profile?: Profile | null) => void;
  logout: () => Promise<void>;
  apiFetch: (url: string, init?: RequestInit) => Promise<Response>;
}

const ArchiveContext = createContext<ArchiveContextValue | null>(null);

export function ArchiveProvider({ children }: { children: React.ReactNode }) {
  // Token kept strictly in React memory (never localStorage/sessionStorage per security rules)
  const [authToken, setAuthToken] = useState<string | null>(null);
  const [authStatus, setAuthStatus] = useState<AuthStatusResponse | null>(null);
  const [manualTheme, setManualTheme] = useState<'light' | 'dark' | null>(null);
  const [routeTheme, setRouteTheme] = useState<'light' | 'dark'>('light');

  const activeTheme = manualTheme ?? routeTheme;

  useEffect(() => {
    const root = document.documentElement;
    if (activeTheme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [activeTheme]);

  const setTheme = useCallback((next: 'light' | 'dark') => {
    setManualTheme(next);
  }, []);

  const toggleTheme = useCallback(
    (origin?: ThemeToggleOrigin) => {
      const nextTheme: 'light' | 'dark' = activeTheme === 'dark' ? 'light' : 'dark';
      const prefersReduced =
        typeof window !== 'undefined' &&
        window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      const docWithTransition = document as Document & {
        startViewTransition?: (cb: () => void) => { finished: Promise<void> };
      };

      if (prefersReduced || typeof docWithTransition.startViewTransition !== 'function') {
        setManualTheme(nextTheme);
        return;
      }

      const x = typeof origin?.x === 'number' && origin.x > 0 ? origin.x : window.innerWidth / 2;
      const y = typeof origin?.y === 'number' && origin.y > 0 ? origin.y : window.innerHeight / 2;
      const maxRadius = Math.hypot(
        Math.max(x, window.innerWidth - x),
        Math.max(y, window.innerHeight - y)
      );

      const root = document.documentElement;
      root.style.setProperty('--vt-x', `${x}px`);
      root.style.setProperty('--vt-y', `${y}px`);
      root.style.setProperty('--vt-r', `${Math.ceil(maxRadius)}px`);

      docWithTransition.startViewTransition(() => {
        flushSync(() => {
          setManualTheme(nextTheme);
        });
        root.classList.toggle('dark', nextTheme === 'dark');
      });
    },
    [activeTheme]
  );

  const applyRouteDefaultTheme = useCallback((nextRouteTheme: 'light' | 'dark') => {
    setRouteTheme(nextRouteTheme);
  }, []);

  const refreshAuthStatus = useCallback(
    async (tokenOverride?: string | null) => {
      const tok = tokenOverride !== undefined ? tokenOverride : authToken;
      const headers: Record<string, string> = {};
      if (tok) headers.Authorization = `Bearer ${tok}`;
      try {
        const res = await fetch('/api/auth/status', { headers });
        const contentType = res.headers.get('content-type') || '';
        if (res.ok && contentType.includes('application/json')) {
          const data = (await res.json()) as AuthStatusResponse;
          setAuthStatus(data);
          if (!data.authenticated && tok) {
            setAuthToken(null);
          }
          return;
        }
      } catch {
        // Fallback below if auth endpoint is temporarily unavailable
      }
      setAuthStatus({
        authenticated: false,
        needs_claim: true,
        uses_env_passcode: false,
        backend_mode: 'local-sqlite',
        profile: null,
      });
    },
    [authToken]
  );

  useEffect(() => {
    void refreshAuthStatus(null);
  }, []);

  const setSessionToken = useCallback(
    (token: string | null, profile?: Profile | null) => {
      setAuthToken(token);
      if (token && profile) {
        setAuthStatus((prev) => ({
          authenticated: true,
          needs_claim: false,
          uses_env_passcode: prev?.uses_env_passcode ?? false,
          backend_mode: prev?.backend_mode ?? 'local-sqlite',
          profile,
        }));
      } else {
        void refreshAuthStatus(token);
      }
    },
    [refreshAuthStatus]
  );

  const logout = useCallback(async () => {
    await fetch('/api/auth/logout', { method: 'POST' });
    setAuthToken(null);
    await refreshAuthStatus(null);
  }, [refreshAuthStatus]);

  const apiFetch = useCallback(
    async (url: string, init: RequestInit = {}) => {
      const headers = new Headers(init.headers || {});
      if (authToken && !headers.has('Authorization')) {
        headers.set('Authorization', `Bearer ${authToken}`);
      }
      return fetch(url, { ...init, headers });
    },
    [authToken]
  );

  return (
    <ArchiveContext.Provider
      value={{
        theme: activeTheme,
        themePreference: manualTheme ?? 'mixed',
        setTheme,
        toggleTheme,
        applyRouteDefaultTheme,
        authToken,
        authStatus,
        refreshAuthStatus,
        setSessionToken,
        logout,
        apiFetch,
      }}
    >
      {children}
    </ArchiveContext.Provider>
  );
}

export function useArchiveSession() {
  const ctx = useContext(ArchiveContext);
  if (!ctx) throw new Error('useArchiveSession harus dipakai di dalam ArchiveProvider');
  return ctx;
}
