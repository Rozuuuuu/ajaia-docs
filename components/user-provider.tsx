"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { apiFetch } from "@/lib/api-client";
import type { User } from "@/lib/types";

const STORAGE_KEY = "ajaia-docs:user-id";

interface UserContextValue {
  users: User[];
  currentUser: User | null;
  status: "loading" | "ready" | "error";
  error: string | null;
  selectUser: (id: number) => void;
  reload: () => void;
}

const UserContext = createContext<UserContextValue | null>(null);

export function UserProvider({ children }: { children: React.ReactNode }) {
  const [users, setUsers] = useState<User[]>([]);
  const [currentUserId, setCurrentUserId] = useState<number | null>(null);
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();

    apiFetch<{ users: User[] }>("/api/users", null, { signal: controller.signal })
      .then(({ users: loaded }) => {
        setUsers(loaded);

        // localStorage is read here rather than during render so the server and
        // client agree on the first paint.
        const stored = Number(window.localStorage.getItem(STORAGE_KEY));
        const restored = loaded.find((user) => user.id === stored);
        setCurrentUserId(restored?.id ?? loaded[0]?.id ?? null);
        setStatus("ready");
      })
      .catch((cause: unknown) => {
        if (cause instanceof DOMException && cause.name === "AbortError") return;
        setError(cause instanceof Error ? cause.message : "Could not load users.");
        setStatus("error");
      });

    return () => controller.abort();
  }, [attempt]);

  const selectUser = useCallback((id: number) => {
    setCurrentUserId(id);
    window.localStorage.setItem(STORAGE_KEY, String(id));
  }, []);

  const reload = useCallback(() => {
    setStatus("loading");
    setError(null);
    setAttempt((n) => n + 1);
  }, []);

  const value = useMemo<UserContextValue>(
    () => ({
      users,
      currentUser: users.find((user) => user.id === currentUserId) ?? null,
      status,
      error,
      selectUser,
      reload,
    }),
    [users, currentUserId, status, error, selectUser, reload]
  );

  return <UserContext.Provider value={value}>{children}</UserContext.Provider>;
}

export function useUser(): UserContextValue {
  const context = useContext(UserContext);
  if (!context) {
    throw new Error("useUser must be used inside <UserProvider>");
  }
  return context;
}

/**
 * Requests bound to the signed-in user, so no caller has to remember to pass
 * the id — and so a component cannot accidentally act as somebody else.
 */
export function useApi() {
  const { currentUser } = useUser();
  const userId = currentUser?.id ?? null;

  return useMemo(
    () => ({
      userId,
      get: <T,>(path: string, signal?: AbortSignal) =>
        apiFetch<T>(path, userId, { signal }),
      post: <T,>(path: string, body?: unknown) =>
        apiFetch<T>(path, userId, { method: "POST", body: body ?? {} }),
      patch: <T,>(path: string, body: unknown) =>
        apiFetch<T>(path, userId, { method: "PATCH", body }),
      remove: (path: string) =>
        apiFetch<void>(path, userId, { method: "DELETE" }),
      upload: <T,>(path: string, formData: FormData) =>
        apiFetch<T>(path, userId, { method: "POST", formData }),
    }),
    [userId]
  );
}
