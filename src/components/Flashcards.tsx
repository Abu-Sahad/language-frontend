"use client";

import { useState } from "react";
import { bnNum } from "@/lib/bn";
import type { Word } from "@/lib/types";
import { useStoredState } from "@/lib/useStoredState";
import { SpeakButton, speak } from "./SpeakButton";

function shuffle<T>(list: T[]): T[] {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

type Mode = "bn-en" | "en-bn";

/** Where the learner is in a deck: the English of the cards still to go. */
type Progress = { left: string[]; known: number; misses: number };
const isProgress = (v: unknown): v is Progress =>
  typeof v === "object" && v !== null && Array.isArray((v as Progress).left) && Number.isInteger((v as Progress).known);
const isMode = (v: unknown): v is Mode => v === "bn-en" || v === "en-bn";

/**
 * Flashcards with a simple "learned / again" loop: a card you miss goes to the
 * back of the deck, a card you know leaves it. Ends when the deck is empty.
 */
export function Flashcards({ words, title, onFinish }: { words: Word[]; title?: string; onFinish?: () => void }) {
  // The deck's identity is its words, so each word list keeps its own place across reloads.
  const deckKey = `cards.${words.length}.${words[0]?.en ?? ""}.${words.at(-1)?.en ?? ""}`;
  const [progress, setProgress, clearProgress] = useStoredState<Progress>(
    deckKey,
    { left: words.map((w) => w.en), known: 0, misses: 0 },
    isProgress
  );
  const [mode, setMode] = useStoredState<Mode>("cards.mode", "bn-en", isMode);
  const [flipped, setFlipped] = useState(false);

  if (words.length === 0) return null;

  const byEn = new Map(words.map((w) => [w.en, w]));
  const deck = progress.left.map((en) => byEn.get(en)).filter((w): w is Word => !!w);
  const { known, misses } = progress;
  const card = deck[0];

  function restart(shuffled: boolean) {
    if (shuffled) setProgress({ left: shuffle(words).map((w) => w.en), known: 0, misses: 0 });
    else clearProgress();
    setFlipped(false);
  }

  function answer(gotIt: boolean) {
    setFlipped(false);
    const left = deck.map((w) => w.en);
    if (gotIt) {
      setProgress({ left: left.slice(1), known: known + 1, misses });
      if (left.length === 1) onFinish?.();
    } else setProgress({ left: [...left.slice(1), left[0]], known, misses: misses + 1 });
  }

  function flip() {
    if (!flipped && mode === "bn-en") speak(card.en);
    setFlipped((f) => !f);
  }

  const front = mode === "bn-en" ? card?.bn : card?.en;
  const back = mode === "bn-en" ? card?.en : card?.bn;

  return (
    <div className="card">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-lg font-semibold">{title ?? "Flashcards"}</h3>
        <div className="flex items-center gap-1 rounded-xl bg-paper p-1 text-sm">
          {(
            [
              ["bn-en", "বাংলা → English"],
              ["en-bn", "English → বাংলা"],
            ] as const
          ).map(([m, label]) => (
            <button
              key={m}
              type="button"
              onClick={() => {
                setMode(m);
                setFlipped(false);
              }}
              className={`rounded-lg px-3 py-1 ${mode === m ? "bg-white font-semibold shadow-sm" : "text-muted"}`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {card ? (
        <>
          <button
            type="button"
            onClick={flip}
            className="flex min-h-44 w-full flex-col items-center justify-center rounded-2xl border-2 border-dashed border-brand/30 bg-brand-soft/40 p-6 text-center transition hover:border-brand/60"
            aria-live="polite"
          >
            <span className={`text-3xl font-bold sm:text-4xl ${mode === "bn-en" ? "bn" : ""}`}>{front}</span>
            {flipped ? (
              <span className="mt-4 text-2xl font-semibold text-brand">{back}</span>
            ) : (
              <span className="mt-4 text-sm text-muted">
                {mode === "bn-en" ? "মনে মনে ইংরেজিটা বলুন, তারপর কার্ডে চাপ দিন" : "অর্থ মনে করুন, তারপর কার্ডে চাপ দিন"}
              </span>
            )}
          </button>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-1">
              <SpeakButton text={card.en} label="শুনুন" />
              <SpeakButton text={card.en} slow label="ধীরে" />
            </div>
            <div className="flex gap-2">
              <button type="button" className="btn-ghost" onClick={() => answer(false)} disabled={!flipped}>
                আবার দেখব
              </button>
              <button type="button" className="btn-primary" onClick={() => answer(true)} disabled={!flipped}>
                পেরেছি
              </button>
            </div>
          </div>
          <p className="mt-3 text-sm text-muted">
            বাকি {bnNum(deck.length)}টা · পেরেছেন {bnNum(known)}টা
          </p>
        </>
      ) : (
        <div className="rounded-2xl bg-good-soft p-6 text-center">
          <p className="text-xl font-semibold text-good">সবগুলো শেষ!</p>
          <p className="mt-1 text-muted">
            {bnNum(words.length)}টা শব্দ, {bnNum(misses)}বার আবার দেখতে হয়েছে।
          </p>
          <div className="mt-4 flex justify-center gap-2">
            <button type="button" className="btn-ghost" onClick={() => restart(false)}>
              আবার শুরু
            </button>
            <button type="button" className="btn-primary" onClick={() => restart(true)}>
              এলোমেলো করে আবার
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
