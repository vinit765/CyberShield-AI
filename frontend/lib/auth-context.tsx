"use client";

import {
  createContext,
  useContext,
  useEffect,
  useState,
  type PropsWithChildren,
} from "react";

import { apiGet, apiPostJson, ApiError } from "@/lib/api";
import type { AuthResponse, Officer, SessionResponse } from "@/utils/types";

type SessionState = {
  officer: Officer | null;
  accessToken: string | null;
  expiresAt: string | null;
};

type AuthContextValue = SessionState & {
  ready: boolean;
  authenticated: boolean;
  login: (email: string, password: string) => Promise<void>;
  // Updated type definition to include role
  signup: (name: string, email: string, password: string, role: string) => Promise<void>;
  logout: () => Promise<void>;
};

const STORAGE_KEY = "cybershield-session";

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: PropsWithChildren) {
  const [session, setSession] = useState<SessionState>({
    officer: null,
    accessToken: null,
    expiresAt: null,
  });
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let active = true;

    async function restoreSession() {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) {
        if (active) {
          setReady(true);
        }
        return;
      }

      try {
        const stored = JSON.parse(raw) as SessionState;
        if (!stored.accessToken || !stored.expiresAt || new Date(stored.expiresAt).getTime() <= Date.now()) {
          window.localStorage.removeItem(STORAGE_KEY);
          if (active) {
            setReady(true);
          }
          return;
        }

        if (active) {
          setSession(stored);
          setReady(true);
        }

        const response = await apiGet<SessionResponse>("/api/auth/me");
        if (active) {
          const nextSession = { ...stored, officer: response.officer };
          setSession(nextSession);
          window.localStorage.setItem(STORAGE_KEY, JSON.stringify(nextSession));
        }
      } catch (error) {
        if (error instanceof ApiError && error.status === 401) {
          window.localStorage.removeItem(STORAGE_KEY);
          if (active) {
            setSession({ officer: null, accessToken: null, expiresAt: null });
          }
        }
        if (active) {
          setReady(true);
        }
      }
    }

    void restoreSession();

    const handleUnauthorized = () => {
      window.localStorage.removeItem(STORAGE_KEY);
      setSession({ officer: null, accessToken: null, expiresAt: null });
      setReady(true);
    };

    window.addEventListener("cybershield:unauthorized", handleUnauthorized);
    return () => {
      active = false;
      window.removeEventListener("cybershield:unauthorized", handleUnauthorized);
    };
  }, []);

  const persist = (nextSession: SessionState) => {
    setSession(nextSession);
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(nextSession));
  };

  const login = async (email: string, password: string) => {
    const response = await apiPostJson<AuthResponse>("/api/auth/login", { email, password });
    persist({
      officer: response.officer,
      accessToken: response.access_token,
      expiresAt: response.expires_at,
    });
  };

  // Updated function to accept and pass the role parameter
  const signup = async (name: string, email: string, password: string, role: string) => {
    const response = await apiPostJson<AuthResponse>("/api/auth/register", { name, email, password, role });
    persist({
      officer: response.officer,
      accessToken: response.access_token,
      expiresAt: response.expires_at,
    });
  };

  const logout = async () => {
    window.localStorage.removeItem(STORAGE_KEY);
    setSession({ officer: null, accessToken: null, expiresAt: null });
  };

  return (
    <AuthContext.Provider
      value={{
        ...session,
        ready,
        authenticated: Boolean(session.officer && session.accessToken),
        login,
        signup,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used inside AuthProvider");
  }
  return context;
}