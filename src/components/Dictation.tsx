"use client";

import { useState } from "react";
import { bnNum } from "@/lib/bn";
import { logPractice } from "@/lib/api";
import { compareWords } from "@/lib/compare";
import type { Sentence } from "@/lib/types";
import { useLearner } from "./LearnerProvider";
import { DayRangePicker, useSentenceDeck } from "./sentenceDeck";
import { SpeakButton, speak } from "./SpeakButton";
import { lastStudiedDay } from "./WordPractice";

const PASS = 80;
const none = () => null;

export function Dictation() {
  const { user, loading } = useLearner();
  if (loading) return <div className="card h-64 animate-pulse" aria-busy="true" />;
  return <Listen key={user?.id ?? "guest"} initialUpTo={lastStudiedDay(user)} />;
}

function Listen({ initialUpTo }: { initialUpTo: number }) {
  const deck = useSentenceDeck(initialUpTo, none);
  const [scores, setScores] = useState<number[]>([]);

  if (deck.error) return <p className="card text-bad">{deck.error}</p>;
  if (!deck.loaded || !deck.current) return <div className="card h-64 animate-pulse" aria-busy="true" />;

  const avg = scores.length ? Math.round(scores.reduce((a, b) => a + b, 0) / scores.length) : null;

  return (
    <div className="space-y-4">
      <DayRangePicker upTo={deck.upTo} setUpTo={deck.setUpTo} count={deck.count}>
        {avg !== null ? (
          <span className="chip bg-brand-soft text-brand">
            গড় {bnNum(avg)}% · {bnNum(scores.length)}টা
          </span>
        ) : null}
      </DayRangePicker>
      <Round
        key={deck.current.n}
        sentence={deck.current.sentence}
        onScored={(s) => setScores((list) => [...list, s])}
        onNext={deck.next}
      />
    </div>
  );
}

/** Hear a sentence, type it, and see which words were caught. */
function Round({
  sentence,
  onScored,
  onNext,
}: {
  sentence: Sentence;
  onScored: (score: number) => void;
  onNext: () => void;
}) {
  const { user, refresh } = useLearner();
  const [typed, setTyped] = useState("");
  const [plays, setPlays] = useState(0);
  const [result, setResult] = useState<ReturnType<typeof compareWords> | null>(null);

  function play(slow = false) {
    speak(sentence.en, slow ? 0.6 : 0.85);
    setPlays((p) => p + 1);
  }

  function check() {
    const r = compareWords(sentence.en, typed);
    setResult(r);
    onScored(r.score);
    if (r.score >= PASS && user) void logPractice(user.id, "dictation").then(refresh, () => {});
  }

  return (
    <div className="card">
      <p className="text-sm text-muted">বাক্যটা শুনুন, তারপর যা শুনলেন ইংরেজিতে লিখুন · পাঠ {bnNum(sentence.day)}</p>
      <div className="mt-4 flex flex-wrap gap-3">
        <button type="button" onClick={() => play()} className="btn-primary px-6 py-3 text-lg">
          ▶ {plays === 0 ? "শুনুন" : "আবার শুনুন"}
        </button>
        <button type="button" onClick={() => play(true)} className="btn-ghost py-3">
          🐢 ধীরে শুনুন
        </button>
      </div>

      <form
        className="mt-5"
        onSubmit={(e) => {
          e.preventDefault();
          if (typed.trim() && !result) check();
        }}
      >
        <label className="block">
          <span className="sr-only">যা শুনলেন</span>
          <input
            value={typed}
            onChange={(e) => setTyped(e.target.value)}
            disabled={!!result}
            autoComplete="off"
            autoCapitalize="off"
            spellCheck={false}
            placeholder="এখানে ইংরেজিতে লিখুন…"
            className="w-full rounded-xl border border-line px-4 py-3 text-xl disabled:bg-paper"
          />
        </label>
        {!result ? (
          <div className="mt-3 flex flex-wrap gap-3">
            <button type="submit" disabled={!typed.trim() || plays === 0} className="btn-primary">
              যাচাই করুন
            </button>
            <button type="button" onClick={onNext} className="btn-ghost">
              বাদ দিন
            </button>
            {plays === 0 ? <span className="self-center text-sm text-muted">আগে একবার শুনুন</span> : null}
          </div>
        ) : null}
      </form>

      {result ? (
        <div className="animate-pop mt-5 space-y-3">
          <p className={`text-lg font-semibold ${result.score >= PASS ? "text-good" : "text-warn"}`}>
            {bnNum(result.score)}% ঠিক — {result.score === 100 ? "দারুণ! পুরোটা ধরেছেন।" : result.score >= PASS ? "খুব ভালো!" : "লাল শব্দগুলো আবার শুনুন।"}
          </p>
          <p className="flex flex-wrap gap-1.5 text-lg">
            {result.marks.map((m, i) => (
              <span key={`${m.word}-${i}`} className={`rounded px-1.5 ${m.ok ? "bg-good-soft text-good" : "bg-bad-soft text-bad"}`}>
                {m.word}
              </span>
            ))}
          </p>
          <div className="rounded-xl bg-paper p-3">
            <div className="flex flex-wrap items-center gap-1">
              <p className="text-lg font-semibold">{sentence.en}</p>
              <SpeakButton text={sentence.en} />
            </div>
            <p className="bn text-muted">{sentence.bn}</p>
          </div>
          <button type="button" onClick={onNext} className="btn-primary">
            পরের বাক্য →
          </button>
        </div>
      ) : null}
    </div>
  );
}
