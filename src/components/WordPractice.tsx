"use client";

import { useEffect, useState } from "react";
import { bnNum } from "@/lib/bn";
import { getWords } from "@/lib/api";
import type { User, Word } from "@/lib/types";
import { Flashcards } from "./Flashcards";
import { useLearner } from "./LearnerProvider";

const SESSION_SIZE = 20;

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

export function WordPractice() {
  const { user, loading } = useLearner();
  if (loading) return <div className="card h-40 animate-pulse" aria-busy="true" />;
  // Remount when the learner changes so the default range follows them.
  return <Practice key={user?.id ?? "guest"} initialUpTo={lastStudiedDay(user)} />;
}

type Deck = { key: number; words: Word[] };

function poolFor(all: Word[], onlyLast: boolean, upTo: number) {
  return onlyLast ? all.filter((w) => w.day === upTo) : all;
}

function Practice({ initialUpTo }: { initialUpTo: number }) {
  const [upTo, setUpTo] = useState(initialUpTo);
  const [all, setAll] = useState<Word[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [onlyLast, setOnlyLast] = useState(false);
  // Each new deck gets a new key so the Flashcards component starts over.
  const [deck, setDeck] = useState<Deck | null>(null);

  function deal(words: Word[], only: boolean, day: number) {
    setDeck((d) => ({ key: (d?.key ?? 0) + 1, words: sample(poolFor(words, only, day), SESSION_SIZE) }));
  }

  useEffect(() => {
    let cancelled = false;
    getWords(upTo)
      .then((r) => {
        if (cancelled) return;
        setAll(r.words);
        setError(null);
        setDeck((d) => ({ key: (d?.key ?? 0) + 1, words: sample(poolFor(r.words, onlyLast, upTo), SESSION_SIZE) }));
      })
      .catch((e: unknown) => {
        if (!cancelled) setError(e instanceof Error ? e.message : "লোড হয়নি");
      });
    return () => {
      cancelled = true;
    };
    // onlyLast changes re-deal in its own handler; refetch only when the range moves.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [upTo]);

  const pool = all ? poolFor(all, onlyLast, upTo) : [];

  return (
    <div className="space-y-6">
      <div className="card flex flex-wrap items-end gap-4">
        <label className="block">
          <span className="text-sm font-medium text-muted">পাঠ ১ থেকে যে পাঠ পর্যন্ত</span>
          <select
            value={upTo}
            onChange={(e) => setUpTo(Number(e.target.value))}
            className="mt-1 block rounded-xl border border-line bg-white px-3 py-2"
          >
            {Array.from({ length: 45 }, (_, i) => i + 1).map((d) => (
              <option key={d} value={d}>
                পাঠ {bnNum(d)}
              </option>
            ))}
          </select>
        </label>
        <label className="flex items-center gap-2 pb-2">
          <input
            type="checkbox"
            checked={onlyLast}
            onChange={(e) => {
              setOnlyLast(e.target.checked);
              if (all) deal(all, e.target.checked, upTo);
            }}
            className="h-5 w-5 accent-brand"
          />
          শুধু পাঠ {bnNum(upTo)}-এর শব্দ
        </label>
        <button type="button" className="btn-ghost" disabled={!all} onClick={() => all && deal(all, onlyLast, upTo)}>
          নতুন {bnNum(SESSION_SIZE)}টা শব্দ
        </button>
        {all ? <span className="pb-2 text-sm text-muted">মোট {bnNum(pool.length)}টা শব্দ থেকে</span> : null}
      </div>

      {error ? <p className="card text-bad">{error}</p> : null}
      {deck && deck.words.length > 0 ? (
        <Flashcards key={deck.key} words={deck.words} title="Flashcards" />
      ) : all && pool.length === 0 ? (
        <p className="card text-muted">পাঠ {bnNum(upTo)} একটা রিভিশন পাঠ, এতে নতুন শব্দ নেই। অন্য পাঠ বেছে নিন।</p>
      ) : null}
    </div>
  );
}
