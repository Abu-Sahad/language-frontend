"use client";

import { useEffect, useState } from "react";
import { getWords } from "@/lib/api";
import { bnNum as bn } from "@/lib/bn";
import type { User, Word } from "@/lib/types";
import { Switch } from "./Controls";
import { Flashcards } from "./Flashcards";
import { Icon } from "./Icon";
import { useLearner } from "./LearnerProvider";

const SESSION_SIZE = 20;

/** The last full lesson (1–45) the learner has touched: practice goes up to its words and sentences. */
export function lastStudiedDay(user: User | null) {
  if (!user) return 7;
  const days = Object.entries(user.progress)
    .filter(([, p]) => p.status !== "not_started")
    .map(([d]) => Number(d));
  return days.length ? Math.max(...days) : 1;
}

function sample(words: Word[], size: number) {
  const a = [...words];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a.slice(0, size);
}

/** Up to which full lesson the words or sentences come from. */
export function LessonRange({ value, onChange }: { value: number; onChange: (n: number) => void }) {
  return (
    <label className="inline-flex items-center gap-2 font-bold">
      পাঠ ১ থেকে
      <select value={value} onChange={(e) => onChange(Number(e.target.value))} className="rounded-lg border-[1.5px] border-edge bg-white px-2 py-1">
        {Array.from({ length: 45 }, (_, i) => i + 1).map((d) => (
          <option key={d} value={d}>
            {bn(d)}
          </option>
        ))}
      </select>
      পর্যন্ত
    </label>
  );
}

export function WordPractice() {
  const { user, loading } = useLearner();
  if (loading) return <div className="h-64 animate-pulse rounded-2xl bg-paper" aria-busy="true" />;
  // Remount when the learner changes so the default range follows them.
  return <Practice key={user?.id ?? "guest"} initialUpTo={lastStudiedDay(user)} />;
}

const poolFor = (all: Word[], onlyLast: boolean, upTo: number) => (onlyLast ? all.filter((w) => w.day === upTo) : all);

function Practice({ initialUpTo }: { initialUpTo: number }) {
  const [upTo, setUpTo] = useState(initialUpTo);
  const [all, setAll] = useState<Word[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [onlyLast, setOnlyLast] = useState(false);
  // Each new deck gets a new key so the cards start over.
  const [deck, setDeck] = useState<{ key: number; words: Word[] } | null>(null);

  function deal(words: Word[], only: boolean, day: number) {
    setDeck((d) => ({ key: (d?.key ?? 0) + 1, words: sample(poolFor(words, only, day), SESSION_SIZE) }));
  }

  useEffect(() => {
    let cancelled = false;
    getWords(upTo).then(
      (r) => {
        if (cancelled) return;
        setAll(r.words);
        setError(null);
        setDeck((d) => ({ key: (d?.key ?? 0) + 1, words: sample(poolFor(r.words, onlyLast, upTo), SESSION_SIZE) }));
      },
      (e: unknown) => !cancelled && setError(e instanceof Error ? e.message : "আসেনি, পাতাটা আবার খুলুন।")
    );
    return () => {
      cancelled = true;
    };
    // onlyLast changes re-deal in its own handler; refetch only when the range moves.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [upTo]);

  const pool = all ? poolFor(all, onlyLast, upTo) : [];

  return (
    <div className="max-w-2xl space-y-7">
      <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
        <LessonRange value={upTo} onChange={setUpTo} />
        <Switch
          on={onlyLast}
          onChange={(on) => {
            setOnlyLast(on);
            if (all) deal(all, on, upTo);
          }}
        >
          শুধু পাঠ {bn(upTo)}-এর শব্দ
        </Switch>
        <button type="button" className="btn-ghost" disabled={!all} onClick={() => all && deal(all, onlyLast, upTo)}>
          <Icon name="shuffle" />
          অন্য শব্দ দিন
        </button>
      </div>
      {error ? <p className="font-bold text-bad">{error}</p> : null}
      {deck && deck.words.length > 0 ? (
        <Flashcards key={deck.key} words={deck.words} title={`${bn(pool.length)}টা থেকে ${bn(deck.words.length)}টা`} />
      ) : all && pool.length === 0 ? (
        <p>পাঠ {bn(upTo)} একটা রিভিশন পাঠ, এতে নতুন শব্দ নেই। অন্য পাঠ বেছে নিন।</p>
      ) : null}
    </div>
  );
}
