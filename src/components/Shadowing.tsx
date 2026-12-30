"use client";

import { useEffect, useRef, useState } from "react";
import { assessSpeech, logPractice, markDone, type SpeechAssessment, type WordMark } from "@/lib/api";
import { bnNum as bn } from "@/lib/bn";
import { celebrate } from "@/lib/celebrate";
import { compareWords } from "@/lib/compare";
import { useListen } from "@/lib/listen";
import { useRecorder } from "@/lib/recorder";
import type { DoneKind } from "@/lib/types";
import { useStoredState } from "@/lib/useStoredState";
import { AssessmentView, MicLevel, useWhisper, WORD_STYLE } from "./AiPronounce";
import { Switch, Waves } from "./Controls";
import { Icon } from "./Icon";
import { useLearner } from "./LearnerProvider";
import { Verdict } from "./Sheet";
import { speak, stopSpeaking } from "./SpeakButton";

// Shadowing: hear a line, then say it the same way at once, line by line.
// The AI (Whisper) scores each try; with "auto" on it plays, listens and
// moves on by itself, like a drill with a coach. The best score per line is
// kept in the browser, so the marks show what still needs work.

export type ShadowLine = { en: string; bn?: string; who?: string };

const isScores = (v: unknown): v is Record<string, number> =>
  typeof v === "object" && v !== null && !Array.isArray(v) && Object.values(v).every((x) => typeof x === "number");
const NONE: Record<string, number> = {};
const PASS = 70;
const GOOD = 80;

type Result = { line: number; score: number; heard: string; a: SpeechAssessment | null; marks: { word: string; status: WordMark["status"] }[] };

const tone = (score: number | undefined) =>
  score === undefined ? "border-edge bg-white" : score >= GOOD ? "border-good bg-good" : score >= PASS ? "border-good bg-good-soft" : "border-ink bg-flag";

export function Shadowing({
  lines,
  storeKey,
  intro = "একটা লাইন শুনুন, তারপর ঠিক একই সুরে বলুন। একটা একটা করে সব লাইন।",
  doneKind,
  doneSlug,
}: {
  lines: ShadowLine[];
  storeKey: string;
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
            setProblem("কিছু শোনা যায়নি। মাইকে চাপ দিয়ে লাইনটা জোরে বলুন।");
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

  const waiting = phase === "listening" || phase === "checking";
  return (
    <section>
      <p>{intro}</p>
      {/* One mark for each line: white not said yet, the flag colour nearly there, green good. */}
      <div className="mt-4 flex items-center gap-3">
        <div className="flex min-w-0 flex-1 gap-[3px]" role="tablist" aria-label="লাইনগুলো">
          {lines.map((l, i) => (
            <button
              key={i}
              type="button"
              role="tab"
              aria-selected={i === at}
              aria-label={`লাইন ${bn(i + 1)}${best[l.en] !== undefined ? `, সেরা ${bn(best[l.en])}` : ""}`}
              onClick={() => go(i)}
              className="group flex h-6 min-w-0 flex-1 items-center"
            >
              <span className={`block w-full rounded-full border-[1.5px] transition-all ${i === at ? "h-3.5" : "h-2 group-hover:h-3.5"} ${tone(best[l.en])}`} />
            </button>
          ))}
        </div>
        <span className="shrink-0 text-sm font-bold">
          {bn(passed)}/{bn(lines.length)}
        </span>
      </div>

      <div className="mt-2 overflow-hidden rounded-xl border-[1.5px] border-edge bg-white px-4 pt-3 pb-4">
        <div className="flex items-center justify-between gap-2 text-sm font-bold text-muted">
          <span className="flex items-center gap-2">
            লাইন {bn(at + 1)}
            {line.who ? <span className="flag">{line.who}</span> : null}
          </span>
          {best[line.en] !== undefined ? <span>সেরা {bn(best[line.en])}</span> : null}
        </div>
        <p key={at} className="mt-1.5 animate-slide text-[1.4375rem] leading-snug font-bold">
          {shown
            ? shown.marks.map((m, i) => (
                <span key={i} className={WORD_STYLE[m.status]}>
                  {m.word}{" "}
                </span>
              ))
            : line.en}
        </p>
        {line.bn ? <p className="mt-0.5 text-muted">{line.bn}</p> : null}

        <div className="mt-4 flex flex-wrap items-center gap-2">
          <button type="button" className={mode ? "btn-ghost" : "btn-primary"} onClick={() => play(at)} disabled={waiting}>
            {phase === "playing" ? <Waves /> : <Icon name="speaker" />}
            শুনুন
          </button>
          <button type="button" className="btn-ghost" onClick={() => play(at, true)} disabled={waiting}>
            ধীরে
          </button>
          {mode ? (
            phase === "listening" ? (
              <button type="button" className="btn-bad" onClick={() => (mode === "ai" ? rec.stop() : mic.stop())}>
                <MicLevel level={mode === "ai" ? rec.level : 0.6} />
                শুনছি… বলা শেষ?
              </button>
            ) : (
              <button type="button" className={shown && shown.score >= PASS ? "btn-ghost" : "btn-primary"} onClick={() => record(at)} disabled={phase !== "idle"}>
                <Icon name="mic" />
                {phase === "checking" ? "দেখছি…" : shown ? "আবার বলুন" : "এবার আপনি বলুন"}
              </button>
            )
          ) : null}
          {at + 1 < lines.length ? (
            <button type="button" className={shown && shown.score >= PASS ? "btn-primary" : "btn-ghost"} onClick={() => go(at + 1)}>
              পরের লাইন
              <Icon name="arrow-right" />
            </button>
          ) : null}
        </div>

        {problem || rec.error || mic.error ? <p className="mt-2 text-sm text-bad">{problem ?? rec.error ?? mic.error}</p> : null}

        {shown ? (
          <div className="mt-3.5 animate-rise border-t-[1.5px] border-line pt-3">
            <p className="flex flex-wrap items-baseline gap-x-2.5">
              <span className={`text-3xl font-bold ${shown.score >= GOOD ? "text-good" : shown.score >= PASS ? "text-ink" : "text-warn"}`}>{bn(shown.score)}</span>
              <span className="font-bold">{shown.score >= GOOD ? "একদম কাছাকাছি।" : shown.score >= PASS ? "ভালো। আরেকবার বললে আরও মসৃণ হবে।" : "আবার শুনুন, তারপর ধীরে পুরোটা বলুন।"}</span>
            </p>
            {shown.heard && shown.score < 100 ? <p className="text-sm text-muted">শোনা গেছে: {shown.heard}</p> : null}
            {shown.a?.tips[0] ? (
              <p className="mt-1.5 flex gap-2">
                <Icon name="bulb" className="mt-1" />
                {shown.a.tips[0].tip}
              </p>
            ) : null}
            {shown.a ? (
              <details className="mt-2 text-sm">
                <summary className="font-bold text-muted hover:text-ink">পুরো স্কোর দেখুন</summary>
                <div className="mt-3">
                  <AssessmentView a={shown.a} />
                </div>
              </details>
            ) : null}
          </div>
        ) : null}
      </div>

      <div className="mt-3">
        {mode ? (
          <Switch on={auto} onChange={(on) => (on ? startAuto() : stopAll())}>
            নিজে নিজে চলুক: শোনাবে, আপনি বলবেন, ঠিক হলে পরের লাইন
          </Switch>
        ) : (
          <p className="text-muted">এই ব্রাউজারে মাইক যাচাই হয় না। তবু প্রতিটা লাইন শুনে তিনবার জোরে বলুন, এটাই আসল অনুশীলন।</p>
        )}
      </div>

      {tried === lines.length ? (
        <div className="mt-4 animate-rise" aria-live="polite">
          <Verdict ok={passed === lines.length}>
            {passed === lines.length ? `সব লাইন হয়েছে, গড় ${bn(average)}` : `সব একবার বলা হয়েছে, গড় ${bn(average)}। ${bn(lines.length - passed)}টা আরেকবার বলুন:`}
          </Verdict>
          {passed < lines.length ? (
            <div className="mt-2 flex flex-wrap gap-1.5">
              {lines.map((l, i) =>
                (best[l.en] ?? 0) < PASS ? (
                  <button key={i} type="button" className="rounded-lg border-[1.5px] border-line bg-white px-2.5 pt-0.5 pb-1 text-sm font-bold hover:border-ink" onClick={() => go(i)}>
                    লাইন {bn(i + 1)}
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
