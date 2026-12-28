"use client";

import { useEffect, useRef, useState } from "react";
import { bnNum } from "@/lib/bn";
import { getSentences } from "@/lib/api";
import type { Sentence } from "@/lib/types";

export type Current<T> = { n: number; sentence: Sentence; data: T };

/**
 * Loads the example sentences from lesson 1 up to a chosen lesson and deals them one
 * at a time, avoiding recent repeats. `prepare` builds per-sentence data (like
 * shuffled tiles); it only runs in callbacks, never during render.
 */
export function useSentenceDeck<T>(initialUpTo: number, prepare: (s: Sentence) => T) {
  const [upTo, setUpTo] = useState(initialUpTo);
  const [list, setList] = useState<Sentence[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [current, setCurrent] = useState<Current<T> | null>(null);
  const recent = useRef<string[]>([]);

  function show(sentence: Sentence) {
    const data = prepare(sentence);
    setCurrent((c) => ({ n: (c?.n ?? 0) + 1, sentence, data }));
  }

  function pick(from: Sentence[]) {
    if (from.length === 0) return setCurrent(null);
    const fresh = from.filter((s) => !recent.current.includes(s.en));
    const pool = fresh.length ? fresh : from;
    const sentence = pool[Math.floor(Math.random() * pool.length)];
    recent.current = [...recent.current, sentence.en].slice(-Math.min(15, Math.floor(from.length / 2)));
    show(sentence);
  }

  useEffect(() => {
    let cancelled = false;
    getSentences(upTo)
      .then((r) => {
        if (cancelled) return;
        setList(r.sentences);
        setError(null);
        pick(r.sentences);
      })
      .catch((e: unknown) => !cancelled && setError(e instanceof Error ? e.message : "লোড হয়নি"));
    return () => {
      cancelled = true;
    };
    // pick/prepare are stable in behaviour; refetch only when the range moves.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [upTo]);

  return {
    upTo,
    setUpTo,
    count: list?.length ?? 0,
    loaded: list !== null,
    error,
    current,
    next: () => list && pick(list),
    redo: () => current && show(current.sentence),
  };
}

export function DayRangePicker({
  upTo,
  setUpTo,
  count,
  children,
}: {
  upTo: number;
  setUpTo: (n: number) => void;
  count: number;
  children?: React.ReactNode;
}) {
  return (
    <div className="card flex flex-wrap items-center gap-3 py-4 sm:py-4">
      <label className="flex items-center gap-2">
        <span className="text-sm text-muted">বাক্য আসবে পাঠ ১ থেকে</span>
        <select
          value={upTo}
          onChange={(e) => setUpTo(Number(e.target.value))}
          className="rounded-xl border border-line bg-white px-3 py-1.5"
        >
          {Array.from({ length: 45 }, (_, i) => i + 1).map((d) => (
            <option key={d} value={d}>
              পাঠ {bnNum(d)}
            </option>
          ))}
        </select>
        <span className="text-sm text-muted">পর্যন্ত ({bnNum(count)}টা বাক্য)</span>
      </label>
      <div className="ml-auto flex gap-2">{children}</div>
    </div>
  );
}
