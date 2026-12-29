"use client";

import { useState } from "react";
import { markDone } from "@/lib/api";
import { bnNum as bn } from "@/lib/bn";
import { celebrate } from "@/lib/celebrate";
import { blankOut, judgeWord, seeded, type WordJudge } from "@/lib/judgeWord";
import { useListen } from "@/lib/listen";
import { useStoredState } from "@/lib/useStoredState";
import { MicLevel } from "./AiPronounce";
import { useLearner } from "./LearnerProvider";
import { NextStepAfter } from "./NextStepAfter";
import { SpeakButton, speak } from "./SpeakButton";

// Learning a list of words by trying to remember them, which works far better
// than reading it again: first pick the meaning, then say or write the
// English from the Bangla. Used for word packs, the basics and the words of
// the full lessons.

export type DrillWord = { en: string; bn: string; example?: string | null };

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
      <div className="space-y-3 text-center">
        <p className="text-lg font-semibold text-good">✓ {total ? `${bn(total)}টা মানে চিনেছেন!` : "সব শব্দের মানে আগেই চেনা হয়েছে।"}</p>
        <button type="button" className="btn-primary" onClick={onFinish} autoFocus>
          এবার মনে করে বলুন →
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
      speak(w.en, 0.9);
      onRight(w.en);
      setTimeout(() => {
        setPicked(null);
        setQueue((q) => q.slice(1));
      }, 900);
    }
  }

  return (
    <div className="space-y-4">
      <p className="text-sm text-muted">
        {bn(total - queue.length + 1)}/{bn(total)} · ভুল হলে শব্দটা পরে আবার আসবে
      </p>
      <div className="flex items-center justify-center gap-3 rounded-2xl bg-paper p-6">
        <p className="text-3xl font-bold">{w.en}</p>
        <button type="button" className="btn-ghost" onClick={() => speak(w.en, 0.8)} aria-label="শুনুন">
          🔊
        </button>
      </div>
      <div className="grid gap-2 sm:grid-cols-2">
        {options.map((o) => (
          <button
            key={o}
            type="button"
            onClick={() => pick(o)}
            className={`bn rounded-xl border p-3 text-left text-lg transition ${
              picked && o === w.bn ? "border-good bg-good-soft" : picked === o ? "border-bad bg-bad-soft" : "border-line bg-white hover:border-brand"
            }`}
          >
            {o}
          </button>
        ))}
      </div>
      {picked && !right ? (
        <div className="flex flex-wrap items-center gap-3" aria-live="polite">
          <p className="bn text-bad">
            ঠিক মানে: <b>{w.bn}</b>
          </p>
          <button
            type="button"
            className="btn-primary"
            autoFocus
            onClick={() => {
              setPicked(null);
              setQueue((q) => [...q.slice(1), q[0]]);
            }}
          >
            পরেরটা →
          </button>
        </div>
      ) : null}
    </div>
  );
}

/** Bangla shown, say or write the English. A word not remembered comes back later. */
export function Recall({
  userId,
  words,
  all,
  seed,
  onRight,
  doneText,
  doneLabel = "ঠিক আছে",
  onFinish,
}: {
  userId?: string;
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
  const [answer, setAnswer] = useState("");
  const [result, setResult] = useState<null | { kind: WordJudge | "shown"; said: string }>(null);
  const [hint, setHint] = useState(false);
  const [missed, setMissed] = useState<string[]>([]);
  const mic = useListen({ userId, src: "words" });
  const w = queue[0];

  if (!w) {
    return (
      <div className="space-y-3 text-center">
        <p className="text-lg font-semibold text-good">{total ? `${doneText} (${bn(total - missed.length)}/${bn(total)} প্রথমবারেই)` : "এখানে আর কোনো শব্দ বাকি নেই।"}</p>
        <button type="button" className="btn-primary" onClick={onFinish} autoFocus>
          {doneLabel}
        </button>
      </div>
    );
  }

  const blank = w.example ? blankOut(w.example, w.en) : null;
  const miss = () => setMissed((m) => (m.includes(w.en) ? m : [...m, w.en]));

  function check(said: string, spoken: boolean) {
    if (result || !said.trim()) return;
    const kind = judgeWord(
      said,
      w,
      all.filter((x) => x.en !== w.en),
      spoken
    );
    setResult({ kind, said });
    if (kind === "wrong") return miss();
    speak(w.en, 0.9);
    onRight?.(w.en);
  }

  function next() {
    const again = result?.kind === "wrong" || result?.kind === "shown";
    setQueue((q) => (again ? [...q.slice(1), q[0]] : q.slice(1)));
    setAnswer("");
    setResult(null);
    setHint(false);
  }

  return (
    <div className="space-y-4">
      <p className="text-sm text-muted">বাকি {bn(queue.length)}টা · ভুল হলে শব্দটা পরে আবার আসবে</p>
      <div className="rounded-2xl bg-paper p-5 text-center">
        <p className="bn text-3xl font-bold">{w.bn}</p>
        {blank ? <p className="mt-2 text-ink/80">“{blank}”</p> : null}
        {hint ? (
          <p className="mt-2 font-mono text-lg tracking-widest text-brand" aria-label="ইঙ্গিত">
            {w.en
              .split(" / ")[0]
              .split("")
              .map((c, i, s) => (i === 0 || c === " " || s[i - 1] === " " ? c : "_"))
              .join(" ")}
          </p>
        ) : null}
      </div>

      {!result ? (
        <form
          className="flex flex-wrap gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            check(answer, false);
          }}
        >
          <input
            value={answer}
            onChange={(e) => setAnswer(e.target.value)}
            className="min-w-0 flex-1 rounded-xl border border-line bg-white px-4 py-3 text-lg"
            placeholder="ইংরেজিটা লিখুন…"
            aria-label="ইংরেজি"
            autoComplete="off"
            autoCapitalize="none"
            spellCheck={false}
            autoFocus
          />
          <button type="submit" className="btn-primary" disabled={!answer.trim()}>
            যাচাই
          </button>
          {mic.mode ? (
            <button
              type="button"
              className="btn-ghost"
              disabled={mic.busy}
              onClick={() =>
                mic.listening
                  ? mic.stop()
                  : mic.start({
                      lang: "en",
                      onText: (t) => {
                        setAnswer(t);
                        check(t, true);
                      },
                    })
              }
            >
              {mic.busy ? "AI শুনছে…" : mic.listening ? <><MicLevel level={mic.level} /> থামুন</> : "🎤 বলুন"}
            </button>
          ) : null}
          <div className="flex w-full gap-3 text-sm">
            {!hint ? (
              <button
                type="button"
                className="text-brand hover:underline"
                onClick={() => {
                  setHint(true);
                  miss();
                }}
              >
                💡 ইঙ্গিত
              </button>
            ) : null}
            <button
              type="button"
              className="text-muted hover:underline"
              onClick={() => {
                setResult({ kind: "shown", said: "" });
                miss();
              }}
            >
              জানি না, দেখান
            </button>
          </div>
          {mic.error ? <p className="w-full text-sm text-bad">{mic.error}</p> : null}
        </form>
      ) : (
        <div className={`space-y-2 rounded-2xl p-4 ${result.kind === "right" || result.kind === "close" ? "bg-good-soft" : "bg-warn-soft"}`} aria-live="polite">
          <p className="flex flex-wrap items-center gap-2 text-lg">
            {result.kind === "right" ? "✅ ঠিক!" : result.kind === "close" ? "✅ প্রায় ঠিক, বানানটা দেখুন:" : result.kind === "shown" ? "ইংরেজিটা:" : "❌ হয়নি। ঠিক উত্তর:"}
            <b>{w.en}</b>
            <SpeakButton text={w.en} />
          </p>
          {result.kind === "wrong" && result.said ? <p className="text-sm text-muted">আপনি: {result.said}</p> : null}
          {w.example ? <p className="text-sm">“{w.example}”</p> : null}
          {result.kind === "wrong" || result.kind === "shown" ? (
            <p className="bn text-sm text-muted">জোরে ৩ বার বলুন: {w.en}। একটু পরে আবার জিজ্ঞেস করা হবে।</p>
          ) : null}
          <button type="button" className="btn-primary" onClick={next} autoFocus>
            পরেরটা →
          </button>
        </div>
      )}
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
export function WordDrill({ kind, slug, words }: { kind: "words" | "basics"; slug: string; words: DrillWord[] }) {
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

  if (run) {
    const learn = (stage: 1 | 2) => (en: string) => {
      setKnown((k) => ({ ...k, [en]: stage }));
      if (stage === 2 && words.every((w) => w.en === en || known[w.en] === 2)) finish();
    };
    const last = recalled === words.length;
    return (
      <div className="card animate-rise space-y-4 border-brand/40">
        <div className="flex items-center justify-between gap-2">
          <p className="font-semibold">
            {run.phase === "recognize" ? "🎯 মানে চিনুন" : "🧠 মনে করে বলুন"}
            {sets.length > 1 ? (
              <span className="ml-2 text-sm font-normal text-muted">
                ভাগ {bn(run.n + 1)}/{bn(sets.length)}
              </span>
            ) : null}
          </p>
          <button type="button" className="btn-ghost px-3 py-1 text-sm" onClick={() => setRun(null)}>
            থামুন
          </button>
        </div>
        {run.phase === "recognize" ? (
          <Recognize key={`${run.n}-pick`} words={run.words} all={words} seed={`${slug}-${run.n}`} onRight={learn(1)} onFinish={() => goOn(known)} />
        ) : (
          <Recall
            key={`${run.n}-say`}
            userId={user?.id}
            words={run.words}
            all={words}
            seed={`${slug}-${run.n}`}
            onRight={learn(2)}
            doneText={last ? `✅ ${bn(words.length)}টাই মনে করে বলেছেন!` : "✅ এই ভাগ শেষ!"}
            doneLabel={last ? "শেষ" : "পরের ভাগ →"}
            onFinish={() => goOn(known)}
          />
        )}
      </div>
    );
  }

  return (
    <div className={`flex flex-wrap items-center justify-between gap-3 rounded-2xl border p-4 ${done || end ? "border-good/30 bg-good-soft" : "border-line bg-white"}`} aria-live="polite">
      <div className="min-w-[14rem] flex-1">
        <p className={`font-semibold ${done || end ? "text-good" : ""}`}>{done || end ? "✓ শেখা হয়েছে" : "🧠 এবার মনে করে বলুন"}</p>
        <p className="bn text-sm text-muted">
          {done || end
            ? "শব্দগুলো কাল থেকে রিভিশনে আসবে, যাতে ভুলে না যান।"
            : recalled
              ? `${bn(recalled)}/${bn(words.length)} মনে করে বলেছেন, বাকিগুলো বলুন।`
              : `আগে মানে চিনবেন, তারপর বাংলা দেখে ইংরেজিটা নিজে বলবেন বা লিখবেন। ${bn(words.length)}টা শব্দ, প্রায় ${bn(Math.ceil(words.length / 4))} মিনিট।`}
        </p>
        {problem ? <p className="text-sm text-bad">সেভ হয়নি। আবার চাপুন।</p> : null}
        {end && !user ? <p className="text-sm text-muted">প্রোফাইল খুললে অগ্রগতি সেভ হবে, আর শব্দগুলো রিভিশনে আসবে।</p> : null}
      </div>
      <div className="flex flex-wrap items-center gap-2">
        {end?.xp ? <span className="chip bg-violet-soft text-violet">+{bn(end.xp)} XP</span> : null}
        {done || end ? (
          <>
            <button type="button" className="btn-ghost" onClick={again}>
              🔁 আবার
            </button>
            {end ? <NextStepAfter kind={kind} slug={slug} /> : null}
          </>
        ) : problem || recalled === words.length ? (
          <button type="button" className="btn-primary" onClick={finish}>
            শেষ করুন ✓
          </button>
        ) : (
          <>
            {user ? (
              <button type="button" className="px-2 text-sm text-muted hover:text-brand hover:underline" onClick={finish}>
                আগে থেকেই জানি ✓
              </button>
            ) : null}
            <button type="button" className="btn-primary" onClick={() => goOn(known)}>
              ▶ {recalled ? "চালিয়ে যান" : "শুরু করুন"}
            </button>
          </>
        )}
      </div>
    </div>
  );
}
