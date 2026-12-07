"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";

import { ApiError, apiFetch, type RequestOptions } from "@/lib/api/client";
import { getCurrentUser, login as loginRequest, refreshSession } from "@/lib/api/endpoints";
import type { StaffRequest } from "@/lib/api/staff";
import type { TokenPair, UserRead } from "@/lib/api/types";

/**
 * Hackathon-grade session handling: tokens live in sessionStorage so they are
 * cleared when the tab closes. For production, move them into httpOnly cookies
 * set by a Next.js route handler (see docs/INTEGRATION.md section 4.3).
 */
const STORAGE_KEY = "haki360.session";

type AuthStatus = "loading" | "authenticated" | "unauthenticated";

interface AuthContextValue {
  status: AuthStatus;
  user: UserRead | null;
  accessToken: string | null;
  request: StaffRequest;
  login: (email: string, password: string) => Promise<UserRead>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

function readStoredTokens(): TokenPair | null {
  try {
    const raw = window.sessionStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as TokenPair) : null;
  } catch {
    return null;
  }
}

async function restoreSession(): Promise<{ tokens: TokenPair; user: UserRead } | null> {
  let tokens = readStoredTokens();
  if (!tokens) return null;
  try {
    try {
      const { user } = await getCurrentUser(tokens.access_token);
      return { tokens, user };
    } catch (error) {
      if (!isUnauthorized(error)) throw error;
      tokens = await refreshSession(tokens.refresh_token);
      const { user } = await getCurrentUser(tokens.access_token);
      return { tokens, user };
    }
  } catch {
    return null;
  }
}

function isUnauthorized(error: unknown) {
  return error instanceof ApiError && error.status === 401;
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<AuthStatus>("loading");
  const [user, setUser] = useState<UserRead | null>(null);
  const [tokens, setTokens] = useState<TokenPair | null>(null);
  const current = useRef<TokenPair | null>(null);
  const version = useRef(0);
  const refreshing = useRef<Promise<TokenPair> | null>(null);

  const saveTokens = useCallback((pair: TokenPair) => {
    current.current = pair;
    window.sessionStorage.setItem(STORAGE_KEY, JSON.stringify(pair));
    setTokens(pair);
  }, []);

  const clearSession = useCallback(() => {
    version.current++;
    current.current = null;
    refreshing.current = null;
    window.sessionStorage.removeItem(STORAGE_KEY);
    setTokens(null);
    setUser(null);
    setStatus("unauthenticated");
  }, []);

  // Restore a session saved earlier in this tab. sessionStorage is only
  // available in the browser, so this runs after hydration.
  useEffect(() => {
    let cancelled = false;
    const restoringVersion = version.current;
    restoreSession().then((session) => {
      if (cancelled || restoringVersion !== version.current) return;
      if (session) {
        saveTokens(session.tokens);
        setUser(session.user);
        setStatus("authenticated");
      } else {
        clearSession();
      }
    });
    return () => {
      cancelled = true;
    };
  }, [clearSession, saveTokens]);

  const login = useCallback(async (email: string, password: string) => {
    const loginVersion = ++version.current;
    refreshing.current = null;
    const pair = await loginRequest(email, password);
    const { user: me } = await getCurrentUser(pair.access_token);
    if (version.current !== loginVersion) throw new Error("Sign-in was interrupted.");
    saveTokens(pair);
    setUser(me);
    setStatus("authenticated");
    return me;
  }, [saveTokens]);

  const request = useCallback(async function request<T>(
    path: string,
    options: Omit<RequestOptions, "token"> = {},
  ): Promise<T> {
    const pair = current.current;
    const requestVersion = version.current;
    if (!pair) throw new ApiError(401, "unauthorized", "Please sign in to continue.");
    try {
      return await apiFetch<T>(path, { ...options, token: pair.access_token });
    } catch (error) {
      if (!isUnauthorized(error) || version.current !== requestVersion) throw error;
      try {
        let next = current.current;
        if (next === pair) {
          if (!refreshing.current) {
            const refresh = refreshSession(pair.refresh_token).then((updated) => {
              if (version.current === requestVersion) saveTokens(updated);
              return updated;
            }).finally(() => {
              if (refreshing.current === refresh) refreshing.current = null;
            });
            refreshing.current = refresh;
          }
          next = await refreshing.current;
        }
        if (!next || version.current !== requestVersion) throw error;
        return await apiFetch<T>(path, { ...options, token: next.access_token });
      } catch (retryError) {
        if (version.current === requestVersion && (isUnauthorized(retryError) || current.current === pair)) {
          clearSession();
        }
        throw retryError;
      }
    }
  }, [clearSession, saveTokens]);

  const value = useMemo<AuthContextValue>(
    () => ({
      status,
      user,
      accessToken: tokens?.access_token ?? null,
      request,
      login,
      logout: clearSession,
    }),
    [status, user, tokens, request, login, clearSession],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used inside <AuthProvider>");
  }
  return context;
}
