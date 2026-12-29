"use client";

import { useState } from "react";
import { logPractice } from "@/lib/api";
import { bnNum as bn } from "@/lib/bn";
import { compareWords } from "@/lib/compare";
import type { Sentence } from "@/lib/types";
import { Icon } from "./Icon";
import { useLearner } from "./LearnerProvider";
import { DeckBar, useSentenceDeck } from "./sentenceDeck";
import { Sheet, Verdict } from "./Sheet";
import { SpeakButton, speak } from "./SpeakButton";
import { lastStudiedDay } from "./WordPractice";

const PASS = 80;
const none = () => null;

export function Dictation() {
  const { user, loading } = useLearner();
  if (loading) return <div className="h-64 animate-pulse rounded-2xl bg-paper" aria-busy="true" />;
  return <Listen key={user?.id ?? "guest"} initialUpTo={lastStudiedDay(user)} />;
}

function Listen({ initialUpTo }: { initialUpTo: number }) {
  const deck = useSentenceDeck(initialUpTo, none);
  const [scores, setScores] = useState<number[]>([]);

  if (deck.error) return <p className="font-bold text-bad">{deck.error}</p>;
  if (!deck.loaded || !deck.current) return <div className="h-64 max-w-2xl animate-pulse rounded-2xl bg-paper" aria-busy="true" />;

  return (
    <div className="max-w-2xl">
      <DeckBar upTo={deck.upTo} setUpTo={deck.setUpTo}>
        {scores.length ? `${bn(scores.length)}টা বাক্য, গড় ${bn(Math.round(scores.reduce((a, b) => a + b, 0) / scores.length))}%` : null}
      </DeckBar>
      <Round key={deck.current.n} sentence={deck.current.sentence} onScored={(s) => setScores((list) => [...list, s])} onNext={deck.next} />
    </div>
  );
}

/** Hear a sentence, type it, and see which words were caught. */
function Round({ sentence, onScored, onNext }: { sentence: Sentence; onScored: (score: number) => void; onNext: () => void }) {
  const { user, refresh } = useLearner();
  const [typed, setTyped] = useState("");
  const [heard, setHeard] = useState(false);
  const [result, setResult] = useState<ReturnType<typeof compareWords> | null>(null);

  function play(rate: number) {
    speak(sentence.en, rate);
    setHeard(true);
  }

  function check() {
    const r = compareWords(sentence.en, typed);
    setResult(r);
    onScored(r.score);
    if (r.score >= PASS && user) void logPractice(user.id, "dictation").then(refresh, () => {});
  }

  return (
    <form
      className="animate-slide"
      onSubmit={(e) => {
        e.preventDefault();
        if (typed.trim() && !result) check();
      }}
    >
      <p className="font-bold">শুনুন, তারপর যা শুনলেন তা-ই লিখুন</p>
      <Sheet>
        <div className="flex flex-wrap gap-2 py-1.5">
          <button type="button" onClick={() => play(0.85)} className="btn-primary">
            <Icon name="speaker" />
            {heard ? "আবার শুনুন" : "শুনুন"}
          </button>
          <button type="button" onClick={() => play(0.6)} className="btn-ghost">
            ধীরে
          </button>
        </div>
        {result ? (
          <p className="mt-2 text-[1.375rem] leading-relaxed font-bold">
            {result.marks.map((m, i) => (
              <span key={`${m.word}-${i}`} className={m.ok ? "" : "text-bad underline decoration-2 underline-offset-4"}>
                {m.word}{" "}
              </span>
            ))}
          </p>
        ) : (
          <input
            value={typed}
            onChange={(e) => setTyped(e.target.value)}
            aria-label="যা শুনলেন"
            autoComplete="off"
            autoCapitalize="sentences"
            spellCheck={false}
            placeholder="এখানে লিখুন"
            className="ruled -mx-4 mt-2 h-[1.6em] w-[calc(100%+2rem)] px-4 text-[1.375rem] font-bold outline-none placeholder:font-normal placeholder:text-muted/60"
          />
        )}
      </Sheet>

      {result ? (
        <div className="mt-4 animate-rise space-y-2" aria-live="polite">
          <Verdict ok={result.score >= PASS}>{result.score === 100 ? "পুরোটা ধরেছেন" : `${bn(result.score)}% ধরেছেন`}</Verdict>
          {result.score < 100 ? <p>আপনি লিখেছেন: {typed}</p> : null}
          <p className="flex items-start gap-1">
            <SpeakButton text={sentence.en} className="-ml-2" />
            <span className="pt-0.5">{sentence.bn}</span>
          </p>
          { }
          <button type="button" autoFocus onClick={onNext} className="btn-primary mt-2">
            পরেরটা
            <Icon name="arrow-right" />
          </button>
        </div>
      ) : (
        <div className="mt-4 flex flex-wrap items-center gap-2">
          <button type="submit" disabled={!typed.trim() || !heard} className="btn-primary">
            মিলিয়ে দেখুন
          </button>
          <button type="button" onClick={onNext} className="btn-ghost">
            অন্যটা দিন
          </button>
        </div>
      )}
    </form>
  );
}
