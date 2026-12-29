"use client";

import { useState } from "react";
import { bnNum } from "@/lib/bn";
import { markDone } from "@/lib/api";
import type { SoundLesson } from "@/lib/types";
import { useStoredState } from "@/lib/useStoredState";
import { useLearner } from "./LearnerProvider";
import { NextStepAfter } from "./NextStepAfter";
import { speak, speakSequence } from "./SpeakButton";

type Round = { say: string; options: string[]; hints: string[]; answer: number };

const PAIR_ROUNDS = 10;

function shuffle<T>(list: T[]): T[] {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** Minimal pairs: say one word of a random pair; drills: every item once, shuffled. */
function makeRounds(lesson: SoundLesson): Round[] {
  if (lesson.drill?.length) {
    return shuffle(lesson.drill).map(([say, options, answer]) => ({ say, options, hints: [], answer }));
  }
  const pairs = lesson.pairs ?? [];
  return Array.from({ length: PAIR_ROUNDS }, (_, i) => {
    const [a, aBn, b, bBn] = pairs[i % pairs.length];
    const answer = Math.random() < 0.5 ? 0 : 1;
    return { say: answer === 0 ? a : b, options: [a, b], hints: [aBn, bBn], answer };
  }).sort(() => Math.random() - 0.5);
}

/**
 * Listen-and-choose game: the browser says a word, the learner picks what
 * they heard (or which sound/syllable it has). Finishing records the lesson.
 */
/** A game in progress, kept in the browser so a reload continues it. */
type Game = { rounds: Round[] | null; at: number; chosen: number | null; score: number };
const NEW_GAME: Game = { rounds: null, at: 0, chosen: null, score: 0 };
const isGame = (v: unknown): v is Game =>
  typeof v === "object" && v !== null && "rounds" in v && Number.isInteger((v as Game).at) && Number.isInteger((v as Game).score);

export function SoundDrill({ lesson }: { lesson: SoundLesson }) {
  const { learnerId, refresh } = useLearner();
  const [game, setGame] = useStoredState<Game>(`drill.${lesson.id}`, NEW_GAME, isGame);
  const { rounds, at, chosen, score } = game;
  const [xp, setXp] = useState<number | null>(null);

  const isPairs = !lesson.drill?.length;
  const finished = rounds !== null && at >= rounds.length;
  const round = rounds && !finished ? rounds[at] : null;

  function start() {
    const r = makeRounds(lesson);
    setGame({ rounds: r, at: 0, chosen: null, score: 0 });
    setXp(null);
    speak(r[0].say, 0.8);
  }

  function choose(i: number) {
    if (!round || chosen !== null) return;
    const right = i === round.answer;
    const newScore = score + (right ? 1 : 0);
    setGame({ ...game, chosen: i, score: newScore });
    // On a miss, play both words so the difference is heard side by side.
    if (!right && isPairs) speakSequence(round.options.map((text) => ({ text, rate: 0.7 })));
    if (rounds && at === rounds.length - 1 && learnerId) {
      void markDone(learnerId, "sounds", lesson.id, newScore, rounds.length).then((r) => {
        setXp(r.xp);
        refresh();
      }, () => {});
    }
  }

  function next() {
    if (!rounds) return;
    const n = at + 1;
    setGame({ ...game, at: n, chosen: null });
    if (n < rounds.length) speak(rounds[n].say, 0.8);
  }

  const question = lesson.askBn ?? (isPairs ? "কোন শব্দটা শুনলেন?" : lesson.id === "word-stress" ? "জোর কোন অংশে?" : lesson.id === "silent-letters" ? "কোন অক্ষরটা উচ্চারণ হয় না?" : "শেষের শব্দটা কেমন?");

  return (
    <section className="card" aria-labelledby={`drill-${lesson.id}`}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 id={`drill-${lesson.id}`} className="text-xl font-semibold">
          🎧 শুনে বাছাই করুন
        </h2>
        {round ? (
          <span className="chip bg-paper text-muted">
            {bnNum(at + 1)}/{bnNum(rounds!.length)} · সঠিক {bnNum(score)}
          </span>
        ) : null}
      </div>

      {rounds === null ? (
        <div className="mt-3">
          <p className="bn text-muted">
            {isPairs
              ? "কম্পিউটার একটা শব্দ বলবে। দুটো শব্দের মধ্যে কোনটা বলল, বেছে নিন। কান যত চিনবে, মুখও তত ঠিক বলবে।"
              : "কম্পিউটার একটা শব্দ বলবে। মনোযোগ দিয়ে শুনে সঠিক উত্তর বেছে নিন।"}
          </p>
          <button type="button" className="btn-primary mt-3" onClick={start}>
            ▶ শুরু করুন
          </button>
        </div>
      ) : null}

      {round ? (
        <div className="mt-4">
          <div className="flex flex-wrap items-center gap-2">
            <button type="button" className="btn-primary" onClick={() => speak(round.say, 0.8)}>
              🔊 আবার শুনুন
            </button>
            <button type="button" className="btn-ghost" onClick={() => speak(round.say, 0.5)}>
              🐢 ধীরে
            </button>
            <p className="bn font-semibold">{question}</p>
          </div>
          {!isPairs ? <p className={`mt-3 font-bold ${round.say.length > 24 ? "text-xl" : "text-3xl tracking-wide"}`}>{round.say}</p> : null}
          <div className={`mt-3 grid gap-2 ${round.options.length === 2 ? "grid-cols-2" : "grid-cols-3"}`}>
            {round.options.map((o, i) => {
              const state = chosen === null ? "idle" : i === round.answer ? "right" : i === chosen ? "wrong" : "muted";
              return (
                <button
                  key={o}
                  type="button"
                  onClick={() => choose(i)}
                  disabled={chosen !== null}
                  className={`rounded-xl border px-3 py-4 text-center text-xl font-bold transition ${
                    state === "right"
                      ? "border-good bg-good-soft text-good"
                      : state === "wrong"
                        ? "border-bad bg-bad-soft text-bad"
                        : state === "muted"
                          ? "border-line text-muted"
                          : "border-line bg-white hover:border-brand hover:bg-brand-soft"
                  }`}
                >
                  {state === "right" ? "✓ " : state === "wrong" ? "✗ " : ""}
                  {o}
                  {round.hints[i] ? <span className="bn block text-sm font-normal text-muted">{round.hints[i]}</span> : null}
                </button>
              );
            })}
          </div>
          {chosen !== null ? (
            <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
              <p className={`bn font-semibold ${chosen === round.answer ? "text-good" : "text-bad"}`}>
                {chosen === round.answer
                  ? "ঠিক! 👏"
                  : isPairs
                    ? `বলা হয়েছিল "${round.say}"। দুটো পরপর শুনুন, পার্থক্যটা ধরুন।`
                    : `সঠিক উত্তর: ${round.options[round.answer]}`}
              </p>
              <button type="button" className="btn-primary" onClick={next}>
                {at === rounds!.length - 1 ? "ফলাফল দেখুন" : "পরেরটা →"}
              </button>
            </div>
          ) : null}
        </div>
      ) : null}

      {finished ? (
        <div className="animate-pop mt-4 flex flex-wrap items-center gap-3 rounded-xl bg-paper p-4">
          <p className={`text-lg font-bold ${score >= rounds.length * 0.8 ? "text-good" : "text-warn"}`}>
            {bnNum(score)}/{bnNum(rounds.length)} সঠিক {score === rounds.length ? "🎉" : ""}
          </p>
          {xp ? <span className="chip bg-violet-soft text-violet">+{bnNum(xp)} XP</span> : null}
          <p className="bn text-sm text-muted">
            {score >= rounds.length * 0.8 ? "দারুণ কান! এবার নিচের বাক্যগুলো জোরে বলুন।" : "আরেকবার খেলুন — প্রতিবার কান একটু বেশি চিনবে।"}
          </p>
          {!learnerId ? <span className="text-sm text-muted">প্রোফাইল খুললে অগ্রগতি সেভ হবে।</span> : null}
          <span className="ml-auto flex flex-wrap gap-2">
            <button type="button" className="btn-ghost" onClick={start}>
              আবার খেলুন
            </button>
            <NextStepAfter kind="sounds" slug={lesson.id} />
          </span>
        </div>
      ) : null}
    </section>
  );
}
