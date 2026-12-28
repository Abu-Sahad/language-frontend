"use client";

import { useState } from "react";
import { bnNum } from "@/lib/bn";
import { logPractice } from "@/lib/api";
import type { Sentence } from "@/lib/types";
import { useLearner } from "./LearnerProvider";
import { DayRangePicker, useSentenceDeck } from "./sentenceDeck";
import { SpeakButton, speak } from "./SpeakButton";
import { lastStudiedDay } from "./WordPractice";

type Tile = { id: number; text: string };

function shuffledTiles(sentence: Sentence): Tile[] {
  const tiles = sentence.en.split(/\s+/).map((text, id) => ({ id, text }));
  if (tiles.length < 2) return tiles;
  const a = [...tiles];
  // Shuffle until the order differs from the answer.
  do {
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
  } while (a.every((t, i) => t.id === i));
  return a;
}

export function SentenceBuilder() {
  const { user, loading } = useLearner();
  if (loading) return <div className="card h-64 animate-pulse" aria-busy="true" />;
  return <Builder key={user?.id ?? "guest"} initialUpTo={lastStudiedDay(user)} />;
}

function Builder({ initialUpTo }: { initialUpTo: number }) {
  const deck = useSentenceDeck(initialUpTo, shuffledTiles);
  const [score, setScore] = useState({ right: 0, total: 0 });

  if (deck.error) return <p className="card text-bad">{deck.error}</p>;
  if (!deck.loaded || !deck.current) return <div className="card h-64 animate-pulse" aria-busy="true" />;

  return (
    <div className="space-y-4">
      <DayRangePicker upTo={deck.upTo} setUpTo={deck.setUpTo} count={deck.count}>
        <span className="chip bg-good-soft text-good">
          ✓ {bnNum(score.right)}/{bnNum(score.total)}
        </span>
      </DayRangePicker>
      <Round
        key={deck.current.n}
        sentence={deck.current.sentence}
        tiles={deck.current.data}
        onChecked={(ok) => setScore((s) => ({ right: s.right + (ok ? 1 : 0), total: s.total + 1 }))}
        onNext={deck.next}
        onRedo={deck.redo}
      />
    </div>
  );
}

/** Tap the shuffled words into the right order to rebuild the sentence. */
function Round({
  sentence,
  tiles,
  onChecked,
  onNext,
  onRedo,
}: {
  sentence: Sentence;
  tiles: Tile[];
  onChecked: (ok: boolean) => void;
  onNext: () => void;
  onRedo: () => void;
}) {
  const { user, refresh } = useLearner();
  const [picked, setPicked] = useState<Tile[]>([]);
  const [checked, setChecked] = useState<null | boolean>(null);
  const pool = tiles.filter((t) => !picked.some((p) => p.id === t.id));

  function check() {
    const ok = picked.map((t) => t.text).join(" ") === sentence.en;
    setChecked(ok);
    onChecked(ok);
    speak(sentence.en);
    if (ok && user) void logPractice(user.id, "sentence").then(refresh, () => {});
  }

  return (
    <div className="card">
      <p className="text-sm text-muted">বাংলা বাক্যটা ইংরেজিতে সাজান · পাঠ {bnNum(sentence.day)}</p>
      <p className="bn mt-1 text-2xl font-semibold">{sentence.bn}</p>

      <div
        className={`mt-5 flex min-h-16 flex-wrap items-center gap-2 rounded-2xl border-2 border-dashed p-3 transition ${
          checked === true ? "border-good bg-good-soft" : checked === false ? "border-bad bg-bad-soft" : "border-line bg-paper"
        }`}
        aria-label="আপনার বাক্য"
        aria-live="polite"
      >
        {picked.length === 0 ? <span className="text-muted">নিচের শব্দে চাপ দিয়ে এখানে আনুন…</span> : null}
        {picked.map((t) => (
          <button
            key={t.id}
            type="button"
            disabled={checked !== null}
            onClick={() => setPicked(picked.filter((p) => p.id !== t.id))}
            className="animate-pop rounded-xl border border-brand/30 bg-white px-3 py-2 text-lg font-semibold shadow-sm"
          >
            {t.text}
          </button>
        ))}
      </div>

      <div className="mt-4 flex min-h-14 flex-wrap gap-2">
        {pool.map((t) => (
          <button
            key={t.id}
            type="button"
            disabled={checked !== null}
            onClick={() => setPicked([...picked, t])}
            className="rounded-xl border border-line bg-white px-3 py-2 text-lg font-semibold shadow-sm transition hover:-translate-y-0.5 hover:border-brand"
          >
            {t.text}
          </button>
        ))}
      </div>

      {checked === null ? (
        <div className="mt-5 flex flex-wrap gap-3">
          <button type="button" disabled={pool.length > 0} onClick={check} className="btn-primary">
            যাচাই করুন
          </button>
          <button type="button" onClick={onRedo} className="btn-ghost">
            আবার সাজাই
          </button>
          <button type="button" onClick={onNext} className="btn-ghost">
            বাদ দিন
          </button>
        </div>
      ) : (
        <div className="animate-pop mt-5">
          <p className={`text-lg font-semibold ${checked ? "text-good" : "text-bad"}`}>
            {checked ? "✓ একদম ঠিক! এবার জোরে একবার বলুন।" : "✗ হয়নি। সঠিক বাক্য:"}
          </p>
          <div className="mt-1 flex flex-wrap items-center gap-1">
            <p className="text-xl font-semibold">{sentence.en}</p>
            <SpeakButton text={sentence.en} />
            <SpeakButton text={sentence.en} slow />
          </div>
          <button type="button" onClick={onNext} className="btn-primary mt-4">
            পরের বাক্য →
          </button>
        </div>
      )}
    </div>
  );
}
