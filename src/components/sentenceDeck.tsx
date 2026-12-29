"use client";

import { useEffect, useRef, useState } from "react";
import { getSentences } from "@/lib/api";
import type { Sentence } from "@/lib/types";
import { LessonRange } from "./WordPractice";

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
      .catch((e: unknown) => !cancelled && setError(e instanceof Error ? e.message : "আসেনি, পাতাটা আবার খুলুন।"));
    return () => {
      cancelled = true;
    };
    // pick/prepare are stable in behaviour; refetch only when the range moves.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [upTo]);

  return { upTo, setUpTo, loaded: list !== null, error, current, next: () => list && pick(list) };
}

/** Which lessons the sentences come from, and how it is going. */
export function DeckBar({ upTo, setUpTo, children }: { upTo: number; setUpTo: (n: number) => void; children?: React.ReactNode }) {
  return (
    <div className="mb-5 flex flex-wrap items-center justify-between gap-x-6 gap-y-2">
      <LessonRange value={upTo} onChange={setUpTo} />
      <span className="font-bold">{children}</span>
    </div>
  );
}
