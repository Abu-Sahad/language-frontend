"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  useSyncExternalStore,
} from "react";
import { ApiError, createUser, getUser, setChapter } from "@/lib/api";
import type { DayProgress, TestResult, User } from "@/lib/types";
import { useStoredState, writeStored } from "@/lib/useStoredState";

const KEY = "english45.learnerId";
/** Last profile seen from the server, so a reload shows it at once (and offline). */
const CACHE = "userCache";
const RETRY_MS = 3000;

/** A profile cached by an older version of the site has no `path`: wait for the server's. */
const isUser = (v: unknown): v is User =>
  typeof v === "object" && v !== null && typeof (v as User).id === "string" && typeof (v as User).stats === "object" && typeof (v as User).path === "object";
const listeners = new Set<() => void>();

function subscribe(cb: () => void) {
  listeners.add(cb);
  window.addEventListener("storage", cb);
  return () => {
    listeners.delete(cb);
    window.removeEventListener("storage", cb);
  };
}

function setStoredId(id: string | null) {
  if (id) localStorage.setItem(KEY, id);
  else localStorage.removeItem(KEY);
  listeners.forEach((cb) => cb());
}

type LearnerState = {
  /** true until we know whether this browser has a profile */
  loading: boolean;
  user: User | null;
  /** The profile's id, known before the profile has loaded: what to save results with, so nothing is lost on a slow line. */
  learnerId: string | null;
  error: string | null;
  signUp: (name: string) => Promise<void>;
  signInWithCode: (code: string) => Promise<void>;
  signOut: () => void;
  setDayProgress: (day: number, progress: DayProgress) => void;
  setTestResult: (testId: number, result: TestResult) => void;
  /** Makes this the learner's chapter: the daily lessons go on from here. */
  goToChapter: (n: number) => Promise<void>;
  /** Re-reads the profile (XP, streak, word counts) after an activity. */
  refresh: () => void;
};

const LearnerContext = createContext<LearnerState | null>(null);

export function LearnerProvider({ children }: { children: React.ReactNode }) {
  // undefined = not read yet (server render), null = no profile on this browser
  const storedId = useSyncExternalStore<string | null | undefined>(
    subscribe,
    () => localStorage.getItem(KEY),
    () => undefined
  );
  const [user, setUser] = useState<User | null>(null);
  const [cached] = useStoredState<User | null>(CACHE, null, isUser);
  const [error, setError] = useState<string | null>(null);
  const [version, setVersion] = useState(0);

  useEffect(() => {
    if (!storedId) return;
    let cancelled = false;
    let retry: ReturnType<typeof setTimeout> | undefined;
    getUser(storedId)
      .then((u) => {
        if (cancelled) return;
        setUser(u);
        setError(null);
        writeStored(CACHE, u);
      })
      .catch((e: unknown) => {
        if (cancelled) return;
        if (e instanceof ApiError && e.status === 404) {
          writeStored(CACHE, undefined);
          setStoredId(null);
          return;
        }
        // Server restarting or offline: keep showing the cached profile and try again.
        setError(e instanceof Error ? e.message : "Unknown error");
        retry = setTimeout(() => setVersion((v) => v + 1), RETRY_MS);
      });
    return () => {
      cancelled = true;
      clearTimeout(retry);
    };
  }, [storedId, version]);

  const current = !storedId ? null : user?.id === storedId ? user : cached?.id === storedId ? cached : null;
  const loading = storedId === undefined || (!!storedId && !current && !error);

  const signUp = useCallback(async (name: string) => {
    const u = await createUser(name);
    setUser(u);
    writeStored(CACHE, u);
    setStoredId(u.id);
  }, []);

  const signInWithCode = useCallback(async (code: string) => {
    const u = await getUser(code.trim());
    setUser(u);
    writeStored(CACHE, u);
    setStoredId(u.id);
  }, []);

  const goToChapter = useCallback(
    async (n: number) => {
      if (!storedId) return;
      const u = await setChapter(storedId, n);
      setUser(u);
      writeStored(CACHE, u);
    },
    [storedId]
  );

  const signOut = useCallback(() => {
    setUser(null);
    writeStored(CACHE, undefined);
    setStoredId(null);
  }, []);

  const refresh = useCallback(() => setVersion((v) => v + 1), []);

  const setDayProgress = useCallback((day: number, progress: DayProgress) => {
    setUser((u) => (u ? { ...u, progress: { ...u.progress, [day]: progress } } : u));
    setVersion((v) => v + 1);
  }, []);

  const setTestResult = useCallback((testId: number, result: TestResult) => {
    setUser((u) => (u ? { ...u, tests: { ...u.tests, [testId]: result } } : u));
    setVersion((v) => v + 1);
  }, []);

  const value = useMemo(
    () => ({
      loading,
      user: current,
      learnerId: storedId ?? null,
      error: storedId ? error : null,
      signUp,
      signInWithCode,
      signOut,
      setDayProgress,
      setTestResult,
      goToChapter,
      refresh,
    }),
    [loading, current, storedId, error, signUp, signInWithCode, signOut, setDayProgress, setTestResult, goToChapter, refresh]
  );

  return <LearnerContext value={value}>{children}</LearnerContext>;
}

export function useLearner() {
  const ctx = useContext(LearnerContext);
  if (!ctx) throw new Error("useLearner must be used inside <LearnerProvider>");
  return ctx;
}
