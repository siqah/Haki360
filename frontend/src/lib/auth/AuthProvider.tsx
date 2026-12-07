"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";

import { getCurrentUser, login as loginRequest } from "@/lib/api/endpoints";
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
  const tokens = readStoredTokens();
  if (!tokens) return null;
  try {
    const { user } = await getCurrentUser(tokens.access_token);
    return { tokens, user };
  } catch {
    return null;
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<AuthStatus>("loading");
  const [user, setUser] = useState<UserRead | null>(null);
  const [tokens, setTokens] = useState<TokenPair | null>(null);

  const clearSession = useCallback(() => {
    window.sessionStorage.removeItem(STORAGE_KEY);
    setTokens(null);
    setUser(null);
    setStatus("unauthenticated");
  }, []);

  // Restore a session saved earlier in this tab. sessionStorage is only
  // available in the browser, so this runs after hydration.
  useEffect(() => {
    let cancelled = false;
    restoreSession().then((session) => {
      if (cancelled) return;
      if (session) {
        setTokens(session.tokens);
        setUser(session.user);
        setStatus("authenticated");
      } else {
        clearSession();
      }
    });
    return () => {
      cancelled = true;
    };
  }, [clearSession]);

  const login = useCallback(async (email: string, password: string) => {
    const pair = await loginRequest(email, password);
    const { user: me } = await getCurrentUser(pair.access_token);
    window.sessionStorage.setItem(STORAGE_KEY, JSON.stringify(pair));
    setTokens(pair);
    setUser(me);
    setStatus("authenticated");
    return me;
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      status,
      user,
      accessToken: tokens?.access_token ?? null,
      login,
      logout: clearSession,
    }),
    [status, user, tokens, login, clearSession],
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
