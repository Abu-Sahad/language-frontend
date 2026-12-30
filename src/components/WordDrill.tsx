"use client";

import { useState } from "react";
import { markDone } from "@/lib/api";
import { bnNum as bn } from "@/lib/bn";
import { celebrate } from "@/lib/celebrate";
import { compareWords } from "@/lib/compare";
import { blankOut, judgeWord, seeded, type WordJudge } from "@/lib/judgeWord";
import { useStoredState } from "@/lib/useStoredState";
import { Bar } from "./Bar";
import { Icon } from "./Icon";
import { useLearner } from "./LearnerProvider";
import { NextStepAfter } from "./NextStepAfter";
import { AnswerLine, Options, Sheet, Verdict } from "./Sheet";
import { SpeakButton, speak } from "./SpeakButton";

// Learning a list of words by trying to remember them, which works far better
// than reading it again: first pick the meaning, then say or write the
// English from the Bangla. Used for word packs, the basics and the words of
// the full lessons.

export type DrillWord = { en: string; bn: string; example?: string | null };

/** What the voice reads: without the notes in brackets. */
const sayOf = (en: string) => en.replace(/\s*\([^)]*\)/g, "").trim();

/** English shown, pick the Bangla. A word got wrong comes back later. */
export function Recognize({
  words,
  all,
  seed,
  onRight,
  onFinish,
}: {
  words: DrillWord[];
  /** The whole list, for wrong choices. */
  all: DrillWord[];
  seed: string;
  onRight: (en: string) => unknown;
  onFinish: () => void;
}) {
  // The list as it was at the start: the caller's shrinks as words are learnt.
  const [queue, setQueue] = useState(() => seeded(words, seed));
  const [total] = useState(words.length);
  const [picked, setPicked] = useState<string | null>(null);
  const w = queue[0];

  if (!w) {
    return (
      <div className="animate-rise space-y-4">
        <Verdict ok>{total ? `${bn(total)}টা শব্দের মানে চিনেছেন` : "সব শব্দের মানে আগেই চেনা"}</Verdict>
        <p>এবার উল্টোটা: বাংলা দেখে ইংরেজিটা নিজে বলবেন বা লিখবেন।</p>
        <button type="button" className="btn-primary" onClick={onFinish} autoFocus>
          এবার মনে করে বলুন
          <Icon name="arrow-right" />
        </button>
      </div>
    );
  }

  const others = seeded(
    all.filter((x) => x.en !== w.en && x.bn !== w.bn),
    seed + w.en
  )
    .slice(0, 3)
    .map((x) => x.bn);
  const options = seeded([w.bn, ...others], w.en);
  const right = picked === w.bn;

  function pick(o: string) {
    if (picked) return;
    setPicked(o);
    if (o === w.bn) {
      speak(sayOf(w.en), 0.9);
      onRight(w.en);
      setTimeout(() => {
        setPicked(null);
        setQueue((q) => q.slice(1));
      }, 1000);
    }
  }

  return (
    <div>
      <div className="flex items-baseline justify-between gap-3">
        <p className="font-bold">মানে কোনটা?</p>
        <span className="text-sm font-bold text-muted">বাকি {bn(queue.length)}টা</span>
      </div>
      <Sheet key={w.en + queue.length}>
        <p className="ruled -mx-4 flex! items-center gap-1 px-4 text-[1.625rem] font-bold">
          <span className="animate-slide">{w.en}</span>
          <SpeakButton text={sayOf(w.en)} />
        </p>
      </Sheet>
      <Options options={options} right={options.indexOf(w.bn)} picked={picked === null ? null : options.indexOf(picked)} onPick={(i) => pick(options[i])} />
      {picked && !right ? (
        <div className="mt-4 animate-rise space-y-3" aria-live="polite">
          <p>শব্দটা একটু পরে আবার আসবে।</p>
          <button
            type="button"
            className="btn-primary"
            autoFocus
            onClick={() => {
              setPicked(null);
              setQueue((q) => [...q.slice(1), q[0]]);
            }}
          >
            পরেরটা
            <Icon name="arrow-right" />
          </button>
        </div>
      ) : null}
    </div>
  );
}

/** Bangla shown, say or write the English. A word not remembered comes back later. */
export function Recall({
  words,
  all,
  seed,
  onRight,
  doneText,
  doneLabel = "ঠিক আছে",
  onFinish,
}: {
  words: DrillWord[];
  /** The whole list: another of its words is a wrong answer, not a spelling slip. */
  all: DrillWord[];
  seed: string;
  onRight?: (en: string) => unknown;
  doneText: string;
  doneLabel?: string;
  onFinish: () => void;
}) {
  const [queue, setQueue] = useState(() => seeded(words, seed));
  const [total] = useState(words.length);
  const [result, setResult] = useState<null | { kind: WordJudge | "shown"; said: string }>(null);
  const [hint, setHint] = useState(false);
  const [missed, setMissed] = useState<string[]>([]);
  const w = queue[0];

  if (!w) {
    return (
      <div className="animate-rise space-y-4">
        <Verdict ok>{total ? doneText : "এখানে আর কোনো শব্দ বাকি নেই"}</Verdict>
        {total ? <p>প্রথমবারেই পেরেছেন {bn(total)}টার মধ্যে {bn(total - missed.length)}টা।</p> : null}
        <button type="button" className="btn-primary" onClick={onFinish} autoFocus>
          {doneLabel}
        </button>
      </div>
    );
  }

  const blank = w.example ? blankOut(w.example, w.en) : null;
  const good = result?.kind === "right" || result?.kind === "close";
  const miss = () => setMissed((m) => (m.includes(w.en) ? m : [...m, w.en]));

  function check(said: string, spoken: boolean) {
    if (result || !said.trim()) return;
    let kind = judgeWord(
      said,
      w,
      all.filter((x) => x.en !== w.en),
      spoken
    );
    // A whole sentence with a small word missing or changed.
    if (kind === "wrong" && w.en.split(" ").length > 3 && compareWords(w.en, said).score >= 75) kind = "close";
    setResult({ kind, said });
    if (kind === "wrong") return miss();
    speak(sayOf(w.en), 0.9);
    onRight?.(w.en);
  }

  function next() {
    const again = result?.kind === "wrong" || result?.kind === "shown";
    setQueue((q) => (again ? [...q.slice(1), q[0]] : q.slice(1)));
    setResult(null);
    setHint(false);
  }

  return (
    <div>
      <div className="flex items-baseline justify-between gap-3">
        <p className="font-bold">ইংরেজিতে কী?</p>
        <span className="text-sm font-bold text-muted">বাকি {bn(queue.length)}টা</span>
      </div>
      <Sheet key={w.en + queue.length}>
        <p className="animate-slide pt-1 text-2xl font-bold">{w.bn}</p>
        {blank && !result ? <p className="mt-0.5 text-muted">{blank}</p> : null}
        {hint && !result ? (
          <p className="mt-1.5 text-lg font-bold tracking-[0.25em] text-deep" aria-label="ইঙ্গিত">
            {w.en
              .split(" / ")[0]
              .split("")
              .map((c, i, s) => (i === 0 || c === " " || s[i - 1] === " " ? c : "_"))
              .join("")}
          </p>
        ) : null}
        {result ? (
          <p className="ruled -mx-4 mt-2 flex! animate-rise items-center gap-1 px-4 text-[1.5rem] font-bold">
            {w.en}
            <SpeakButton text={sayOf(w.en)} />
          </p>
        ) : (
          <AnswerLine label="ইংরেজি" src="words" placeholder="ইংরেজিটা লিখুন" onAnswer={check} autoFocus>
            <span className="flex w-full flex-wrap gap-x-5 gap-y-1 pt-1 text-sm font-bold">
              {!hint ? (
                <button
                  type="button"
                  className="text-brand hover:underline"
                  onClick={() => {
                    setHint(true);
                    miss();
                  }}
                >
                  প্রথম অক্ষর দেখান
                </button>
              ) : null}
              <button
                type="button"
                className="text-muted hover:text-ink hover:underline"
                onClick={() => {
                  setResult({ kind: "shown", said: "" });
                  miss();
                }}
              >
                মনে নেই, দেখান
              </button>
            </span>
          </AnswerLine>
        )}
      </Sheet>

      {result ? (
        <div className="mt-4 animate-rise space-y-2" aria-live="polite">
          {result.kind === "shown" ? null : (
            <Verdict ok={good}>{result.kind === "right" ? "ঠিক হয়েছে" : result.kind === "close" ? "প্রায় ঠিক, একবার মিলিয়ে নিন" : "হয়নি"}</Verdict>
          )}
          {result.kind !== "right" && result.said ? <p className="text-muted">আপনি: {result.said}</p> : null}
          {w.example ? <p>{w.example}</p> : null}
          {!good ? <p className="text-muted">জোরে তিনবার বলুন। একটু পরে শব্দটা আবার আসবে।</p> : null}
          <button type="button" className="btn-primary mt-2" onClick={next} autoFocus>
            পরেরটা
            <Icon name="arrow-right" />
          </button>
        </div>
      ) : null}
    </div>
  );
}

/** Words of a list by how well they are known: 1 meaning picked, 2 remembered. */
type Known = Record<string, 1 | 2>;
const isKnown = (v: unknown): v is Known => typeof v === "object" && v !== null && !Array.isArray(v) && Object.values(v).every((x) => x === 1 || x === 2);
const NONE: Known = {};

/** About seven words at a time: picked, then remembered, before the next ones. */
function inSets(words: DrillWord[]) {
  const size = Math.ceil(words.length / Math.max(1, Math.round(words.length / 7)));
  return Array.from({ length: Math.ceil(words.length / size) }, (_, i) => words.slice(i * size, (i + 1) * size));
}

/**
 * Learns a word list until every word has been remembered, then records it as
 * finished; its words come back in the revision from the next day. The place
 * reached is kept in the browser.
 */
export function WordDrill({ kind, slug, words, title = "মনে করে বলুন" }: { kind: "words" | "basics" | "phrases"; slug: string; words: DrillWord[]; title?: string }) {
  const { user, learnerId, refresh } = useLearner();
  const [known, setKnown] = useStoredState<Known>(`drill.${kind}.${slug}`, NONE, isKnown);
  const [run, setRun] = useState<{ n: number; phase: "recognize" | "recall"; words: DrillWord[] } | null>(null);
  const [end, setEnd] = useState<{ xp: number } | null>(null);
  const [problem, setProblem] = useState(false);

  const sets = inSets(words);
  const recalled = words.filter((w) => known[w.en] === 2).length;
  const done = !!user?.done[kind].includes(slug);

  /** The next words to do, from what is known so far. */
  function goOn(from: Known) {
    const i = sets.findIndex((s) => s.some((w) => from[w.en] !== 2));
    if (i < 0) return setRun(null);
    const fresh = sets[i].filter((w) => !from[w.en]);
    setRun({ n: i, phase: fresh.length ? "recognize" : "recall", words: fresh.length ? fresh : sets[i].filter((w) => from[w.en] !== 2) });
  }

  function finish() {
    setProblem(false);
    if (!learnerId || done) return setEnd({ xp: 0 });
    markDone(learnerId, kind, slug).then(
      (r) => {
        setEnd({ xp: r.xp });
        refresh();
        celebrate();
      },
      () => setProblem(true)
    );
  }

  /** Again from memory: the meanings have been picked already. */
  function again() {
    const start: Known = Object.fromEntries(words.map((w) => [w.en, 1]));
    setKnown(start);
    setEnd(null);
    goOn(start);
  }

  const learn = (stage: 1 | 2) => (en: string) => {
    setKnown((k) => ({ ...k, [en]: stage }));
    if (stage === 2 && words.every((w) => w.en === en || known[w.en] === 2)) finish();
  };
  const last = recalled === words.length;

  return (
    <section aria-label={title}>
      <div className="flex items-baseline justify-between gap-3">
        <h2 className="text-xl sm:text-2xl">{title}</h2>
        <span className="shrink-0 text-sm font-bold">
          {bn(recalled)}/{bn(words.length)}
        </span>
      </div>
      {/* One mark for each word: pale when its meaning is known, full when it is remembered. */}
      {words.length > 20 ? (
        <Bar value={recalled / words.length} label="মনে করে বলেছেন" fill="bg-good" className="mt-3 h-3" />
      ) : (
        <div className="mt-3 flex h-3 gap-[3px]" aria-hidden>
          {words.map((w) => (
            <span key={w.en} className={`min-w-0 flex-1 rounded-full border-[1.5px] ${known[w.en] === 2 ? "border-good bg-good" : known[w.en] === 1 ? "border-ink bg-flag" : "border-edge bg-white"}`} />
          ))}
        </div>
      )}

      <div className="mt-4">
        {run ? (
          <>
            {run.phase === "recognize" ? (
              <Recognize key={`${run.n}-pick`} words={run.words} all={words} seed={`${slug}-${run.n}`} onRight={learn(1)} onFinish={() => goOn(known)} />
            ) : (
              <Recall
                key={`${run.n}-say`}
                words={run.words}
                all={words}
                seed={`${slug}-${run.n}`}
                onRight={learn(2)}
                doneText={last ? `${bn(words.length)}টা শব্দই মনে করে বলেছেন` : "এই ভাগটা শেষ"}
                doneLabel={last ? "শেষ" : "পরের ভাগ"}
                onFinish={() => goOn(known)}
              />
            )}
            <button type="button" className="mt-5 text-sm font-bold text-muted hover:text-ink hover:underline" onClick={() => setRun(null)}>
              এখন থাক, পরে করব
            </button>
          </>
        ) : done || end ? (
          <div className="animate-rise space-y-3" aria-live="polite">
            <Verdict ok>
              শেখা হয়েছে
              {end?.xp ? <span className="flag ml-2">+{bn(end.xp)} XP</span> : null}
            </Verdict>
            <p>{user ? "শব্দগুলো কাল থেকে রিভিশনে আসবে, যাতে ভুলে না যান।" : "নাম দিয়ে শুরু করলে অগ্রগতি সেভ থাকবে, আর শব্দগুলো রিভিশনে আসবে।"}</p>
            <div className="flex flex-wrap gap-2">
              <NextStepAfter kind={kind} slug={slug} />
              <button type="button" className="btn-ghost" onClick={again}>
                <Icon name="repeat" />
                আবার
              </button>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            <p>
              {recalled
                ? `${bn(recalled)}টা মনে করে বলেছেন, আর ${bn(words.length - recalled)}টা বাকি।`
                : "আগে মানে চিনবেন, তারপর বাংলা দেখে ইংরেজিটা নিজে বলবেন বা লিখবেন। যেটা ভুল হবে, সেটা একটু পরে আবার আসবে।"}
            </p>
            {problem ? <p className="text-bad">সেভ হয়নি। আবার চাপুন।</p> : null}
            <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
              {problem || last ? (
                <button type="button" className="btn-primary" onClick={finish}>
                  <Icon name="check" />
                  শেষ করুন
                </button>
              ) : (
                <button type="button" className="btn-primary" onClick={() => goOn(known)}>
                  {recalled ? "চালিয়ে যান" : "শুরু করুন"}
                  <Icon name="arrow-right" />
                </button>
              )}
              {user && !last ? (
                <button type="button" className="text-sm font-bold text-muted hover:text-ink hover:underline" onClick={finish}>
                  সবগুলো আগে থেকেই জানি
                </button>
              ) : null}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
