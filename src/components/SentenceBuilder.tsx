"use client";

import { useState } from "react";
import { logPractice } from "@/lib/api";
import { bnNum as bn } from "@/lib/bn";
import type { Sentence } from "@/lib/types";
import { Icon } from "./Icon";
import { useLearner } from "./LearnerProvider";
import { DeckBar, useSentenceDeck } from "./sentenceDeck";
import { Sheet, Verdict } from "./Sheet";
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
  if (loading) return <div className="h-64 animate-pulse rounded-2xl bg-paper" aria-busy="true" />;
  return <Builder key={user?.id ?? "guest"} initialUpTo={lastStudiedDay(user)} />;
}

function Builder({ initialUpTo }: { initialUpTo: number }) {
  const deck = useSentenceDeck(initialUpTo, shuffledTiles);
  const [score, setScore] = useState({ right: 0, total: 0 });

  if (deck.error) return <p className="font-bold text-bad">{deck.error}</p>;
  if (!deck.loaded || !deck.current) return <div className="h-64 max-w-2xl animate-pulse rounded-2xl bg-paper" aria-busy="true" />;

  return (
    <div className="max-w-2xl">
      <DeckBar upTo={deck.upTo} setUpTo={deck.setUpTo}>
        {score.total ? `${bn(score.total)}টার ${bn(score.right)}টা ঠিক` : null}
      </DeckBar>
      <Round
        key={deck.current.n}
        sentence={deck.current.sentence}
        tiles={deck.current.data}
        onChecked={(ok) => setScore((s) => ({ right: s.right + (ok ? 1 : 0), total: s.total + 1 }))}
        onNext={deck.next}
      />
    </div>
  );
}

/** Tap the shuffled words into the right order to rebuild the sentence. */
function Round({ sentence, tiles, onChecked, onNext }: { sentence: Sentence; tiles: Tile[]; onChecked: (ok: boolean) => void; onNext: () => void }) {
  const { user, refresh } = useLearner();
  const [picked, setPicked] = useState<Tile[]>([]);
  const [checked, setChecked] = useState<null | boolean>(null);

  function check() {
    const ok = picked.map((t) => t.text).join(" ") === sentence.en;
    setChecked(ok);
    onChecked(ok);
    speak(sentence.en);
    if (ok && user) void logPractice(user.id, "sentence").then(refresh, () => {});
  }

  return (
    <div className="animate-slide">
      <p className="font-bold">শব্দগুলো সাজিয়ে বাক্য বানান</p>
      <Sheet>
        <p className="pt-1 text-xl font-bold">{sentence.bn}</p>
        <p className="ruled -mx-4 mt-1 min-h-[1.6em] px-4 text-[1.4375rem] font-bold" aria-live="polite">
          {picked.map((t) => t.text).join(" ") || "\u00a0"}
        </p>
      </Sheet>

      {checked === null ? (
        <>
          <div className="mt-3 flex flex-wrap gap-2">
            {tiles.map((t) => {
              const used = picked.some((p) => p.id === t.id);
              return (
                <button
                  key={t.id}
                  type="button"
                  disabled={used}
                  onClick={() => setPicked([...picked, t])}
                  className={`rounded-lg border-[1.5px] px-3 pt-1 pb-1.5 text-lg font-bold transition ${used ? "border-dashed border-line text-transparent" : "border-edge bg-white hover:bg-flag"}`}
                >
                  {t.text}
                </button>
              );
            })}
          </div>
          <div className="mt-4 flex flex-wrap gap-2">
            <button type="button" disabled={picked.length < tiles.length} onClick={check} className="btn-primary">
              মিলিয়ে দেখুন
            </button>
            <button type="button" disabled={!picked.length} onClick={() => setPicked(picked.slice(0, -1))} className="btn-ghost">
              <Icon name="undo" />
              এক ধাপ পেছনে
            </button>
            <button type="button" onClick={onNext} className="btn-ghost">
              অন্যটা দিন
            </button>
          </div>
        </>
      ) : (
        <div className="mt-4 animate-rise" aria-live="polite">
          <Verdict ok={checked} />
          <p className="mt-2 flex items-start gap-1 text-lg font-bold">
            <SpeakButton text={sentence.en} className="-ml-2" />
            <span className="pt-0.5">{sentence.en}</span>
          </p>
          { }
          <button type="button" autoFocus onClick={onNext} className="btn-primary mt-4">
            পরেরটা
            <Icon name="arrow-right" />
          </button>
        </div>
      )}
    </div>
  );
}
