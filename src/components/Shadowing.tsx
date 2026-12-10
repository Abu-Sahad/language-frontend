"use client";

import { useEffect, useRef, useState } from "react";
import { assessSpeech, logPractice, markDone, type SpeechAssessment, type WordMark } from "@/lib/api";
import { celebrate } from "@/lib/celebrate";
import { compareWords } from "@/lib/compare";
import { useListen } from "@/lib/listen";
import { useRecorder } from "@/lib/recorder";
import type { DoneKind } from "@/lib/types";
import { useStoredState } from "@/lib/useStoredState";
import { AssessmentView, MicLevel, useWhisper } from "./AiPronounce";
import { useLearner } from "./LearnerProvider";
import { speak, stopSpeaking } from "./SpeakButton";

// Shadowing: hear a line, then say it the same way at once, line by line.
// The AI (Whisper) scores each try; with "auto" on it plays, listens and
// moves on by itself, like a drill with a coach. The best score per line is
// kept in the browser, so the dots show what still needs work.

export type ShadowLine = { en: string; bn?: string; who?: string };

const bn = (n: number) => n.toLocaleString("bn-BD");
const isScores = (v: unknown): v is Record<string, number> =>
  typeof v === "object" && v !== null && !Array.isArray(v) && Object.values(v).every((x) => typeof x === "number");
const NONE: Record<string, number> = {};
const PASS = 70;
const GOOD = 80;

type Result = { line: number; score: number; heard: string; a: SpeechAssessment | null; marks: { word: string; status: WordMark["status"] }[] };

const tone = (score: number | undefined) =>
  score === undefined ? "bg-line" : score >= GOOD ? "bg-good" : score >= PASS ? "bg-brand" : "bg-warn";
const WORD_TONE: Record<WordMark["status"], string> = {
  ok: "text-good",
  close: "rounded bg-warn-soft px-0.5 text-warn",
  missed: "rounded bg-bad-soft px-0.5 text-bad",
  skipped: "text-muted line-through",
};

export function Shadowing({
  lines,
  storeKey,
  title = "🎧 শ্যাডোয়িং: শুনুন, তারপর একই সুরে বলুন",
  intro = "প্রতিটা লাইন শুনে সাথে সাথে একই গতি আর সুরে বলুন। AI প্রতিবার স্কোর দেবে। সব লাইনে ৭০+ পেলে পাকা।",
  doneKind,
  doneSlug,
}: {
  lines: ShadowLine[];
  storeKey: string;
  title?: string;
  intro?: string;
  /** Marks this lesson done (e.g. a conversation) once every line passes. */
  doneKind?: DoneKind;
  doneSlug?: string;
}) {
  const { user, refresh } = useLearner();
  const whisper = useWhisper();
  const rec = useRecorder();
  const mic = useListen({ userId: user?.id, src: "shadow" });
  const [best, setBest] = useStoredState<Record<string, number>>(`shadow.${storeKey}`, NONE, isScores);
  const [at, setAt] = useState(0);
  const [phase, setPhase] = useState<"idle" | "playing" | "listening" | "checking">("idle");
  const [result, setResult] = useState<Result | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const [auto, setAuto] = useState(false);
  const [showBn, setShowBn] = useState(false);
  const autoRef = useRef(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const doneSent = useRef(false);
  // The auto drill runs across renders: keep the newest scores here too.
  const bestRef = useRef(best);
  useEffect(() => {
    bestRef.current = best;
  }, [best]);

  const mode: "ai" | "browser" | null = whisper && user && rec.supported ? "ai" : mic.mode === "browser" ? "browser" : null;

  useEffect(
    () => () => {
      stopSpeaking();
      if (timer.current) clearTimeout(timer.current);
    },
    []
  );

  if (!lines.length) return null;
  const line = lines[at];
  const passed = lines.filter((l) => (best[l.en] ?? 0) >= PASS).length;
  const tried = lines.filter((l) => best[l.en] !== undefined).length;
  const average = tried ? Math.round(lines.reduce((n, l) => n + (best[l.en] ?? 0), 0) / tried) : 0;
  const shown = result?.line === at ? result : null;

  function stopAll() {
    autoRef.current = false;
    setAuto(false);
    stopSpeaking();
    rec.cancel();
    mic.cancel();
    if (timer.current) clearTimeout(timer.current);
    setPhase("idle");
  }

  function play(i: number, slow = false, then?: () => void) {
    rec.cancel();
    setPhase("playing");
    speak(lines[i].en, slow ? 0.65 : 0.85, () => {
      setPhase("idle");
      then?.();
    });
  }

  function go(i: number) {
    stopSpeaking();
    rec.cancel();
    setAt(i);
    setResult(null);
    setProblem(null);
    setPhase("idle");
  }

  function record(i: number) {
    setProblem(null);
    if (mode === "ai" && user) {
      setPhase("listening");
      void rec.start({
        silenceMs: 1300,
        maxMs: 20_000,
        waitMs: 8_000,
        onDone: async (audio) => {
          if (!audio) {
            setPhase("idle");
            setProblem("কিছু শোনা যায়নি। 🎤 চেপে লাইনটা জোরে বলুন।");
            return stopAuto();
          }
          setPhase("checking");
          try {
            const a = await assessSpeech(user.id, audio, lines[i].en);
            finish(i, a.scores.overall, a.heard, a, a.words);
          } catch (e) {
            setProblem((e as Error).message);
            setPhase("idle");
            stopAuto();
          }
        },
      });
      return;
    }
    if (mode === "browser") {
      setPhase("listening");
      mic.start({
        onText: (text) => {
          const c = compareWords(lines[i].en, text);
          finish(i, c.score, text, null, c.marks.map((m) => ({ word: m.word, status: m.ok ? "ok" : "missed" })));
        },
        onMiss: () => {
          setPhase("idle");
          stopAuto();
        },
      });
    }
  }

  function stopAuto() {
    autoRef.current = false;
    setAuto(false);
  }

  function finish(i: number, score: number, heard: string, a: SpeechAssessment | null, marks: Result["marks"]) {
    setPhase("idle");
    setResult({ line: i, score, heard, a, marks });
    const prev = bestRef.current;
    const before = prev[lines[i].en];
    const next = { ...prev, [lines[i].en]: Math.max(before ?? 0, score) };
    bestRef.current = next;
    setBest(next);
    if (user && score >= GOOD && (before ?? 0) < GOOD) void logPractice(user.id, "speech").then(refresh, () => {});
    const allPassed = lines.every((l) => (next[l.en] ?? 0) >= PASS);
    if (allPassed && !doneSent.current && lines.some((l) => (prev[l.en] ?? 0) < PASS)) {
      doneSent.current = true;
      celebrate({ pieces: 70 });
      if (user && doneKind && doneSlug) void markDone(user.id, doneKind, doneSlug).then(refresh, () => {});
    }
    // Auto: a good try moves on to the next line; a weak one waits for another go.
    if (autoRef.current) {
      if (score >= PASS && i + 1 < lines.length) {
        timer.current = setTimeout(() => {
          if (!autoRef.current) return;
          go(i + 1);
          play(i + 1, false, () => autoRef.current && record(i + 1));
        }, 1400);
      } else stopAuto();
    }
  }

  function startAuto() {
    autoRef.current = true;
    setAuto(true);
    play(at, false, () => autoRef.current && record(at));
  }

  return (
    <section className="card space-y-4">
      <div>
        <h2 className="text-xl font-bold">{title}</h2>
        <p className="bn mt-1 text-sm text-muted">{intro}</p>
      </div>

      {/* One dot per line: grey not tried, orange under 70, blue 70+, green 80+ */}
      <div className="flex flex-wrap items-center gap-1.5" role="tablist" aria-label="লাইনগুলো">
        {lines.map((l, i) => (
          <button
            key={i}
            type="button"
            role="tab"
            aria-selected={i === at}
            aria-label={`লাইন ${bn(i + 1)}${best[l.en] !== undefined ? `, সেরা ${bn(best[l.en])}` : ""}`}
            onClick={() => go(i)}
            className={`h-3 rounded-full transition-all ${tone(best[l.en])} ${i === at ? "w-8 ring-2 ring-brand/40" : "w-3 hover:scale-125"}`}
          />
        ))}
        <span className="ml-2 text-xs text-muted">
          {bn(passed)}/{bn(lines.length)} পাকা{tried ? ` · গড় ${bn(average)}` : ""}
        </span>
      </div>

      <div className="rounded-2xl bg-paper p-4 sm:p-5">
        <div className="flex items-center justify-between gap-2 text-xs text-muted">
          <span>
            লাইন {bn(at + 1)}/{bn(lines.length)}
            {line.who ? <span className="chip ml-2 bg-white">{line.who}</span> : null}
          </span>
          {best[line.en] !== undefined ? <span>সেরা: {bn(best[line.en])}</span> : null}
        </div>
        <p className="mt-2 text-2xl leading-snug font-semibold">
          {shown
            ? shown.marks.map((m, i) => (
                <span key={i} className={WORD_TONE[m.status]}>
                  {m.word}{" "}
                </span>
              ))
            : line.en}
        </p>
        {line.bn ? (
          showBn ? (
            <p className="bn mt-1 text-muted">{line.bn}</p>
          ) : (
            <button type="button" className="mt-1 text-sm text-muted underline" onClick={() => setShowBn(true)}>
              বাংলা অর্থ দেখুন
            </button>
          )
        ) : null}

        <div className="mt-4 flex flex-wrap items-center gap-2">
          <button type="button" className="btn-ghost" onClick={() => play(at)} disabled={phase === "listening" || phase === "checking"}>
            {phase === "playing" ? "🔊 বাজছে…" : "🔊 শুনুন"}
          </button>
          <button type="button" className="btn-ghost" onClick={() => play(at, true)} disabled={phase === "listening" || phase === "checking"}>
            🐢 ধীরে
          </button>
          {mode ? (
            phase === "listening" ? (
              <button type="button" className="btn-primary bg-bad hover:bg-bad" onClick={() => (mode === "ai" ? rec.stop() : mic.stop())}>
                <MicLevel level={mode === "ai" ? rec.level : 0.6} /> শুনছি… ■ বলা শেষ
              </button>
            ) : (
              <button type="button" className="btn-primary" onClick={() => record(at)} disabled={phase === "checking" || phase === "playing"}>
                {phase === "checking" ? "AI দেখছে…" : shown ? "🎤 আবার বলুন" : "🎤 এবার আপনি বলুন"}
              </button>
            )
          ) : null}
          {at + 1 < lines.length ? (
            <button type="button" className={shown && shown.score >= PASS ? "btn-primary" : "btn-ghost"} onClick={() => go(at + 1)}>
              পরের লাইন →
            </button>
          ) : null}
        </div>

        {mode ? (
          <label className="mt-3 flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              className="h-4 w-4 accent-brand"
              checked={auto}
              onChange={(e) => (e.target.checked ? startAuto() : stopAll())}
            />
            🔁 অটো: শুনুন → বলুন → ৭০+ হলে নিজে পরের লাইনে
          </label>
        ) : (
          <p className="bn mt-3 rounded-xl bg-warn-soft p-3 text-sm text-warn">
            এই ব্রাউজারে মাইক যাচাই হচ্ছে না। তবুও প্রতিটা লাইন শুনে জোরে ৩ বার বলুন, এটাই শ্যাডোয়িং।
          </p>
        )}

        {problem || rec.error || mic.error ? <p className="bn mt-2 text-sm text-bad">{problem ?? rec.error ?? mic.error}</p> : null}

        {shown ? (
          <div className="mt-4 animate-rise space-y-2 rounded-xl bg-white p-3">
            <p className="flex flex-wrap items-baseline gap-2">
              <span className={`text-3xl font-black ${shown.score >= GOOD ? "text-good" : shown.score >= PASS ? "text-brand" : "text-warn"}`}>{bn(shown.score)}</span>
              <span className="bn font-semibold">
                {shown.score >= GOOD ? "দারুণ! একদম কাছাকাছি।" : shown.score >= PASS ? "ভালো! আরেকবার বললে আরও মসৃণ হবে।" : "আবার শুনুন, তারপর ধীরে পুরোটা বলুন।"}
              </span>
            </p>
            {shown.heard ? <p className="text-sm text-muted">শোনা গেছে: “{shown.heard}”</p> : null}
            {shown.a?.tips[0] ? <p className="bn rounded-lg bg-violet-soft px-3 py-2 text-sm">💡 {shown.a.tips[0].tip}</p> : null}
            {shown.a ? (
              <details className="text-sm">
                <summary className="cursor-pointer text-muted">বিস্তারিত স্কোর</summary>
                <div className="mt-2">
                  <AssessmentView a={shown.a} />
                </div>
              </details>
            ) : null}
          </div>
        ) : null}
      </div>

      {tried === lines.length ? (
        <div className={`rounded-2xl p-4 ${passed === lines.length ? "bg-good-soft" : "bg-brand-soft"}`}>
          <p className="bn font-semibold">
            {passed === lines.length
              ? `🎉 সব লাইন পাকা! গড় স্কোর ${bn(average)}।`
              : `সব লাইন একবার বলা হয়েছে, গড় ${bn(average)}। ${bn(lines.length - passed)}টা লাইন ৭০-এর নিচে, ওগুলো আবার করুন:`}
          </p>
          {passed < lines.length ? (
            <div className="mt-2 flex flex-wrap gap-1.5">
              {lines.map((l, i) =>
                (best[l.en] ?? 0) < PASS ? (
                  <button key={i} type="button" className="chip bg-white text-sm hover:text-brand" onClick={() => go(i)}>
                    লাইন {bn(i + 1)} ({bn(best[l.en] ?? 0)})
                  </button>
                ) : null
              )}
            </div>
          ) : null}
        </div>
      ) : null}
    </section>
  );
}
