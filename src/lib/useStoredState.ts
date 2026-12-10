"use client";

import { useCallback, useMemo, useSyncExternalStore } from "react";

// State that survives a page reload: kept as JSON in localStorage under
// "english45.<key>". The server render and the first client render use the
// initial value; the stored value takes over right after hydration.

const PREFIX = "english45.";
const listeners = new Map<string, Set<() => void>>();

function notify(key: string) {
  listeners.get(key)?.forEach((cb) => cb());
}

function subscribe(key: string, cb: () => void) {
  let set = listeners.get(key);
  if (!set) listeners.set(key, (set = new Set()));
  set.add(cb);
  const onStorage = (e: StorageEvent) => {
    if (e.key === key) cb();
  };
  window.addEventListener("storage", onStorage);
  return () => {
    set.delete(cb);
    window.removeEventListener("storage", onStorage);
  };
}

function read(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null; // storage blocked (private mode, full disk)
  }
}

function parse(raw: string | null): unknown {
  if (raw === null) return undefined;
  try {
    return JSON.parse(raw);
  } catch {
    return undefined;
  }
}

/** Writes (or with `undefined`, removes) a stored value and updates every hook using it. */
export function writeStored(key: string, value: unknown) {
  const full = PREFIX + key;
  try {
    if (value === undefined) localStorage.removeItem(full);
    else localStorage.setItem(full, JSON.stringify(value));
  } catch {
    // Storage full or blocked: the value just won't survive a reload.
  }
  notify(full);
}

/**
 * Like useState, but saved in this browser. `valid` rejects stored data that
 * no longer fits (for example answers for a quiz whose questions changed).
 * Returns [value, set, clear].
 */
export function useStoredState<T>(
  key: string,
  initial: T,
  valid: (v: unknown) => v is T = (v): v is T => v !== undefined
): [T, (next: T | ((prev: T) => T)) => void, () => void] {
  const full = PREFIX + key;
  const raw = useSyncExternalStore(
    useCallback((cb: () => void) => subscribe(full, cb), [full]),
    () => read(full),
    () => null
  );
  const parsed = useMemo(() => parse(raw), [raw]);
  const value = valid(parsed) ? parsed : initial;

  const set = useCallback(
    (next: T | ((prev: T) => T)) => {
      const stored = parse(read(full));
      const prev = valid(stored) ? stored : initial;
      const v = typeof next === "function" ? (next as (p: T) => T)(prev) : next;
      writeStored(key, v);
    },
    [full, key, initial, valid]
  );
  const clear = useCallback(() => writeStored(key, undefined), [key]);

  return [value, set, clear];
}
