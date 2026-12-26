import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { api, ApiError, onSessionExpired, type LoginStep, type User } from "./api";

interface AuthState {
  user: User | null;
  loading: boolean;
  expired: boolean; // la sessió ha caducat amb la pàgina oberta: cal tornar a entrar sense perdre-la
  login: (usuari: string, clau: string) => Promise<LoginStep>;
  completeLogin: (user: User) => void;
  refreshUser: () => Promise<void>;
  logout: () => Promise<void>;
}

const Ctx = createContext<AuthState | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [expired, setExpired] = useState(false);
  const waiting = useRef<{ promise: Promise<void>; done: () => void } | null>(null);

  useEffect(() => {
    api.me()
      .then(setUser)
      .catch((e) => {
        if (!(e instanceof ApiError && e.status === 401)) console.error(e);
      })
      .finally(() => setLoading(false));
  }, []);

  // Qui entra amb l'enllaç del calendari no té clau: a ell se li ensenya l'error, com sempre.
  const canSignIn = !!user && !user.calendar_only;
  useEffect(() => {
    if (!canSignIn) return;
    onSessionExpired(() => {
      if (!waiting.current) {
        let done = () => {};
        const promise = new Promise<void>((resolve) => { done = resolve; });
        waiting.current = { promise, done };
        setExpired(true);
      }
      return waiting.current.promise;
    });
    return () => onSessionExpired(null);
  }, [canSignIn]);

  const login = useCallback(async (usuari: string, clau: string) => {
    const { status } = await api.login(usuari, clau);
    // Un servidor antic (sense MFA) respon amb l'usuari i no amb un estat.
    if (!status) throw new Error("El servidor no està actualitzat. Reinicia'l i torna-ho a provar.");
    return status;
  }, []);
  const userId = user?.id;
  const completeLogin = useCallback((u: User) => {
    // La pàgina que hi ha a sota és d'un altre usuari: es comença de nou.
    if (waiting.current && u.id !== userId) return window.location.assign("/");
    setUser(u);
    setExpired(false);
    waiting.current?.done();
    waiting.current = null;
  }, [userId]);
  const refreshUser = useCallback(async () => setUser(await api.me()), []);
  const logout = useCallback(async () => {
    await api.logout();
    setUser(null);
  }, []);

  const value = useMemo(
    () => ({ user, loading, expired, login, completeLogin, refreshUser, logout }),
    [user, loading, expired, login, completeLogin, refreshUser, logout],
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useAuth(): AuthState {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("useAuth fora d'AuthProvider");
  return ctx;
}
