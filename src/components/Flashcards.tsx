"use client";

import { useState } from "react";
import { bnNum as bn } from "@/lib/bn";
import type { Word } from "@/lib/types";
import { useStoredState } from "@/lib/useStoredState";
import { Choices } from "./Controls";
import { Icon } from "./Icon";
import { Verdict } from "./Sheet";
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
 * Cards to turn over: a card that was missed goes to the back of the pile, a
 * card that was known leaves it. The end is when the pile is empty.
 */
export function Flashcards({ words, title = "কার্ড", examples = {}, onFinish }: { words: Word[]; title?: string; examples?: Record<string, string>; onFinish?: () => void }) {
  // The deck's identity is its words, so each word list keeps its own place across reloads.
  const deckKey = `cards.${words.length}.${words[0]?.en ?? ""}.${words.at(-1)?.en ?? ""}`;
  const [progress, setProgress, clearProgress] = useStoredState<Progress>(deckKey, { left: words.map((w) => w.en), known: 0, misses: 0 }, isProgress);
  const [mode, setMode] = useStoredState<Mode>("cards.mode", "bn-en", isMode);
  const [flipped, setFlipped] = useState(false);
  /** Each card is a new one, so that it doesn't turn back in sight with the next word on it. */
  const [nth, setNth] = useState(0);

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
    setNth(nth + 1);
    const left = deck.map((w) => w.en);
    if (gotIt) {
      setProgress({ left: left.slice(1), known: known + 1, misses });
      if (left.length === 1) onFinish?.();
    } else setProgress({ left: [...left.slice(1), left[0]], known, misses: misses + 1 });
  }

  function flip() {
    if (!flipped && mode === "bn-en") speak(card.en);
    setFlipped(!flipped);
  }

  const example = card ? examples[card.en] : undefined;
  const english = card ? (
    <>
      <span className={`ruled w-full px-4 font-bold ${card.en.length > 16 ? "text-2xl" : "text-[2.25rem]"}`}>{card.en}</span>
      {example ? <span className="mt-3 block px-5 leading-snug text-muted">{example}</span> : null}
    </>
  ) : null;
  const bangla = card ? <span className={`px-5 leading-snug font-bold ${card.bn.length > 24 ? "text-2xl" : "text-3xl"}`}>{card.bn}</span> : null;
  const side = "flip-side flex flex-col items-center justify-center rounded-2xl border-[1.5px] border-edge text-center";

  return (
    <section>
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
        <h2 className="text-xl sm:text-2xl">{title}</h2>
        {card ? (
          <span className="text-sm font-bold">
            {bn(known)}/{bn(words.length)}
          </span>
        ) : null}
      </div>
      <div className="mt-2 h-2 overflow-hidden rounded-full border-[1.5px] border-edge bg-white" role="progressbar" aria-valuemin={0} aria-valuemax={words.length} aria-valuenow={known} aria-label="কতগুলো পেরেছেন">
        <div className="h-full bg-ink transition-[width] duration-300" style={{ width: `${(known / words.length) * 100}%` }} />
      </div>

      {card ? (
        <>
          <button type="button" key={nth} onClick={flip} className={`flip mt-4 block w-full animate-slide ${flipped ? "flipped" : ""}`} aria-live="polite" aria-label={flipped ? `${card.en}, ${card.bn}` : `${mode === "bn-en" ? card.bn : card.en}, উল্টাতে চাপ দিন`}>
            <span className="flip-inner block h-52">
              <span className={`${side} bg-white`}>
                {mode === "bn-en" ? bangla : english}
                <span className="absolute inset-x-0 bottom-3 text-sm text-muted">{mode === "bn-en" ? "ইংরেজিটা জোরে বলুন, তারপর উল্টান" : "মানেটা বলুন, তারপর উল্টান"}</span>
              </span>
              <span className={`${side} flip-back bg-white`}>{mode === "bn-en" ? english : bangla}</span>
            </span>
          </button>
          <div className="mt-3 grid grid-cols-2 gap-2">
            {flipped ? (
              <>
                <button type="button" className="btn-ghost" onClick={() => answer(false)}>
                  <Icon name="repeat" />
                  আবার দেখব
                </button>
                <button type="button" className="btn-good" onClick={() => answer(true)}>
                  <Icon name="check" />
                  পেরেছি
                </button>
              </>
            ) : (
              <button type="button" className="btn-primary col-span-2" onClick={flip}>
                উল্টান
              </button>
            )}
          </div>
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
            <Choices
              label="কার্ডের সামনের পাশ"
              value={mode}
              onChange={(m) => {
                setMode(m);
                setFlipped(false);
              }}
              options={[
                { id: "bn-en", label: "বাংলা আগে" },
                { id: "en-bn", label: "ইংরেজি আগে" },
              ]}
            />
            <span className="-mr-2 flex">
              <SpeakButton text={card.en} label="শুনুন" />
              <SpeakButton text={card.en} slow label="ধীরে" />
            </span>
          </div>
        </>
      ) : (
        <div className="mt-4 animate-rise space-y-3">
          <Verdict ok>সবগুলো শেষ</Verdict>
          <p>
            {bn(words.length)}টা শব্দ
            {misses ? `, তার মধ্যে ${bn(misses)} বার আবার দেখতে হয়েছে।` : ", একটাও আবার দেখতে হয়নি।"}
          </p>
          <div className="flex flex-wrap gap-2">
            <button type="button" className="btn-primary" onClick={() => restart(true)}>
              <Icon name="shuffle" />
              এলোমেলো করে আবার
            </button>
            <button type="button" className="btn-ghost" onClick={() => restart(false)}>
              আগের ক্রমে আবার
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
