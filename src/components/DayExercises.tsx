"use client";

import { useState } from "react";
import { bnNum } from "@/lib/bn";
import { markDone } from "@/lib/api";
import type { DayExercise } from "@/lib/types";
import { useStoredState } from "@/lib/useStoredState";
import { useLearner } from "./LearnerProvider";
import { SpeakButton, speak } from "./SpeakButton";

type Answer = { ok: boolean; given: string };
type Run = { at: number; answers: Answer[] };

const CONTRACTIONS: [RegExp, string][] = [
  [/\bi'm\b/g, "i am"], [/\byou're\b/g, "you are"], [/\bwe're\b/g, "we are"], [/\bthey're\b/g, "they are"],
  [/\bhe's\b/g, "he is"], [/\bshe's\b/g, "she is"], [/\bit's\b/g, "it is"], [/\bthat's\b/g, "that is"], [/\bwhat's\b/g, "what is"],
  [/\bi've\b/g, "i have"], [/\bi'll\b/g, "i will"], [/\byou'll\b/g, "you will"], [/\bwe'll\b/g, "we will"],
  [/\bcan't\b/g, "cannot"], [/\bwon't\b/g, "will not"], [/\bdon't\b/g, "do not"], [/\bdoesn't\b/g, "does not"],
  [/\bdidn't\b/g, "did not"], [/\bisn't\b/g, "is not"], [/\baren't\b/g, "are not"], [/\bwasn't\b/g, "was not"],
  [/\bweren't\b/g, "were not"], [/\bhaven't\b/g, "have not"], [/\bhasn't\b/g, "has not"], [/\bcan not\b/g, "cannot"],
];

/** Compares answers loosely: case, punctuation, extra spaces and contractions don't matter. */
function normalize(text: string) {
  let t = text.toLowerCase().replace(/[’‘]/g, "'");
  for (const [re, full] of CONTRACTIONS) t = t.replace(re, full);
  return t.replace(/[^a-z0-9' ]+/g, " ").replace(/\s+/g, " ").trim();
}

const isRun = (len: number) => (v: unknown): v is Run =>
  typeof v === "object" && v !== null && Number.isInteger((v as Run).at) && (v as Run).at >= 0 &&
  (v as Run).at <= len && Array.isArray((v as Run).answers) && (v as Run).answers.length <= len;

const KIND_BN: Record<DayExercise["type"], string> = {
  choice: "সঠিকটা বাছুন",
  order: "শব্দ সাজিয়ে বাক্য বানান",
  type: "ইংরেজিতে লিখুন",
};

/**
 * The day's exercises, one at a time: choose, order the words, or type a
 * translation. Progress survives a reload; finishing records the day's
 * exercises as done with the score.
 */
export function DayExercises({ day, exercises }: { day: number; exercises: DayExercise[] }) {
  const { learnerId, refresh } = useLearner();
  const [run, setRun, clearRun] = useStoredState<Run>(`dayex.${day}`, { at: 0, answers: [] }, isRun(exercises.length));
  const [xp, setXp] = useState<number | null>(null);

  const { at, answers } = run;
  const finished = at >= exercises.length;
  const score = answers.filter((a) => a.ok).length;
  const current = exercises[at];
  const answeredNow = answers.length > at;

  function record(ok: boolean, given: string) {
    if (answeredNow) return;
    const next = [...answers, { ok, given }];
    setRun({ at, answers: next });
    if (next.length === exercises.length && learnerId) {
      const s = next.filter((a) => a.ok).length;
      void markDone(learnerId, "exercise", `day-${day}`, s, exercises.length).then((r) => {
        setXp(r.xp);
        refresh();
      }, () => {});
    }
  }

  return (
    <section className="card" aria-labelledby={`ex-${day}`}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 id={`ex-${day}`} className="text-xl font-semibold">
          ✏️ আজকের অনুশীলন
        </h2>
        <span className="chip bg-paper text-muted">
          {bnNum(Math.min(at + (answeredNow ? 1 : 0), exercises.length))}/{bnNum(exercises.length)} · সঠিক {bnNum(score)}
        </span>
      </div>
      <div className="mt-3 flex gap-1" aria-hidden>
        {exercises.map((_, i) => (
          <span
            key={i}
            className={`h-2 flex-1 rounded-full ${
              i < answers.length ? (answers[i].ok ? "bg-good" : "bg-bad") : i === at ? "bg-brand" : "bg-paper"
            }`}
          />
        ))}
      </div>

      {!finished && current ? (
        <div key={at} className="animate-rise mt-5">
          <p className="text-sm font-semibold text-muted">
            {bnNum(at + 1)}. {KIND_BN[current.type]}
            {"fromDay" in current && current.fromDay ? ` · পাঠ ${bnNum(current.fromDay)} থেকে` : ""}
          </p>
          {current.type === "choice" ? (
            <Choice ex={current} given={answeredNow ? answers[at].given : null} onAnswer={record} />
          ) : current.type === "order" ? (
            <Order ex={current} given={answeredNow ? answers[at].given : null} onAnswer={record} />
          ) : (
            <Typed ex={current} given={answeredNow ? answers[at].given : null} onAnswer={record} />
          )}
          {answeredNow ? (
            <div className="mt-4 flex justify-end">
              <button type="button" className="btn-primary" onClick={() => setRun({ at: at + 1, answers })}>
                {at + 1 < exercises.length ? "পরেরটা →" : "ফলাফল দেখুন"}
              </button>
            </div>
          ) : null}
        </div>
      ) : null}

      {finished ? (
        <div className="animate-pop mt-5 space-y-3">
          <div className="flex flex-wrap items-center gap-3 rounded-xl bg-paper p-4">
            <p className={`text-2xl font-bold ${score >= exercises.length * 0.8 ? "text-good" : "text-warn"}`}>
              {bnNum(score)}/{bnNum(exercises.length)} সঠিক {score === exercises.length ? "🎉" : ""}
            </p>
            {xp ? <span className="chip bg-violet-soft text-violet">+{bnNum(xp)} XP</span> : null}
            <p className="bn text-sm text-muted">
              {score >= exercises.length * 0.8 ? "দারুণ! আজকের পাঠ ভালোভাবে বুঝেছেন।" : "ভুলগুলো নিচে দেখুন, grammar আবার পড়ে আরেকবার চেষ্টা করুন।"}
            </p>
            {!learnerId ? <span className="text-sm text-muted">প্রোফাইল খুললে স্কোর সেভ হবে।</span> : null}
            <button
              type="button"
              className="btn-ghost ml-auto"
              onClick={() => {
                clearRun();
                setXp(null);
              }}
            >
              ↺ আবার করুন
            </button>
          </div>
          <ul className="space-y-2">
            {exercises.map((ex, i) =>
              answers[i] && !answers[i].ok ? (
                <li key={i} className="bn rounded-xl border border-bad/30 bg-bad-soft/50 p-3 text-sm">
                  <p className="font-semibold">{ex.type === "choice" ? ex.q : ex.bn}</p>
                  <p className="text-bad">আপনার উত্তর: {answers[i].given || "—"}</p>
                  <p className="text-good">
                    সঠিক: {ex.type === "choice" ? ex.options[ex.answer] : ex.type === "order" ? ex.en : ex.accept[0]}
                  </p>
                </li>
              ) : null
            )}
          </ul>
        </div>
      ) : null}
    </section>
  );
}

type Props<T> = { ex: T; given: string | null; onAnswer: (ok: boolean, given: string) => void };

function Choice({ ex, given, onAnswer }: Props<Extract<DayExercise, { type: "choice" }>>) {
  const chosen = given === null ? null : ex.options.indexOf(given);
  return (
    <div>
      <div className="mt-1 flex items-center gap-2">
        <p className="bn text-xl font-semibold">{ex.q}</p>
        {ex.speak ? <SpeakButton text={ex.speak} /> : null}
      </div>
      <div className="mt-3 grid gap-2 sm:grid-cols-3">
        {ex.options.map((o, i) => {
          const state = chosen === null ? "idle" : i === ex.answer ? "right" : i === chosen ? "wrong" : "muted";
          return (
            <button
              key={o}
              type="button"
              disabled={chosen !== null}
              onClick={() => {
                onAnswer(i === ex.answer, o);
                if (i === ex.answer && /^[a-z ,.'?!-]+$/i.test(o)) speak(o);
              }}
              className={`rounded-xl border-2 px-4 py-3 text-left text-lg font-medium transition ${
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
            </button>
          );
        })}
      </div>
      {chosen !== null && ex.whyBn ? <p className="bn mt-2 text-muted">💡 {ex.whyBn}</p> : null}
    </div>
  );
}

function Order({ ex, given, onAnswer }: Props<Extract<DayExercise, { type: "order" }>>) {
  const [picked, setPicked] = useState<number[]>([]);
  const done = given !== null;
  const ok = done && normalize(given) === normalize(ex.answer);
  const built = picked.map((i) => ex.words[i]).join(" ");

  return (
    <div>
      <p className="bn mt-1 text-xl font-semibold">{ex.bn}</p>
      <div className={`mt-3 flex min-h-14 flex-wrap items-center gap-2 rounded-xl border-2 border-dashed p-2 ${done ? (ok ? "border-good bg-good-soft" : "border-bad bg-bad-soft") : "border-line"}`}>
        {(done ? given.split(" ") : picked.map((i) => ex.words[i])).map((wd, k) => (
          <button
            key={`${wd}-${k}`}
            type="button"
            disabled={done}
            onClick={() => setPicked(picked.filter((_, j) => j !== k))}
            className="rounded-lg bg-white px-3 py-1.5 text-lg font-semibold shadow-sm"
          >
            {wd}
          </button>
        ))}
        {!done && picked.length === 0 ? <span className="bn px-2 text-muted">নিচের শব্দে চাপ দিয়ে বাক্য বানান</span> : null}
      </div>
      {!done ? (
        <>
          <div className="mt-3 flex flex-wrap gap-2">
            {ex.words.map((wd, i) =>
              picked.includes(i) ? (
                <span key={i} className="rounded-lg border border-line px-3 py-1.5 text-lg text-transparent">
                  {wd}
                </span>
              ) : (
                <button
                  key={i}
                  type="button"
                  onClick={() => setPicked([...picked, i])}
                  className="rounded-lg border border-line bg-white px-3 py-1.5 text-lg font-semibold hover:border-brand hover:bg-brand-soft"
                >
                  {wd}
                </button>
              )
            )}
          </div>
          <div className="mt-3 flex gap-2">
            <button type="button" className="btn-ghost" disabled={picked.length === 0} onClick={() => setPicked([])}>
              মুছুন
            </button>
            <button
              type="button"
              className="btn-primary"
              disabled={picked.length !== ex.words.length}
              onClick={() => {
                const good = normalize(built) === normalize(ex.answer);
                onAnswer(good, built);
                speak(ex.en);
              }}
            >
              যাচাই করুন
            </button>
          </div>
        </>
      ) : (
        <p className={`mt-2 font-semibold ${ok ? "text-good" : "text-bad"}`}>
          {ok ? "ঠিক! 👏" : `সঠিক: ${ex.en}`} <SpeakButton text={ex.en} />
        </p>
      )}
    </div>
  );
}

function Typed({ ex, given, onAnswer }: Props<Extract<DayExercise, { type: "type" }>>) {
  const [text, setText] = useState("");
  const done = given !== null;
  const ok = done && ex.accept.some((a) => normalize(a) === normalize(given));

  return (
    <div>
      <p className="bn mt-1 text-xl font-semibold">{ex.bn}</p>
      {!done ? (
        <form
          className="mt-3 flex flex-wrap gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            const t = text.trim();
            if (!t) return;
            onAnswer(ex.accept.some((a) => normalize(a) === normalize(t)), t);
          }}
        >
          <input
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="ইংরেজিতে টাইপ করুন…"
            aria-label="আপনার অনুবাদ"
            autoComplete="off"
            className="min-w-0 flex-1 rounded-xl border border-line px-4 py-2.5 text-lg outline-none focus:border-brand"
          />
          <button type="submit" className="btn-primary" disabled={!text.trim()}>
            যাচাই করুন
          </button>
        </form>
      ) : (
        <div className={`mt-3 rounded-xl p-3 ${ok ? "bg-good-soft" : "bg-bad-soft"}`}>
          <p className={`font-semibold ${ok ? "text-good" : "text-bad"}`}>
            {ok ? "ঠিক! 👏" : "পুরোপুরি মেলেনি।"} আপনি লিখেছেন: “{given}”
          </p>
          <p className="mt-1 flex items-center gap-1">
            <span className="text-muted">{ok ? "আরও যেভাবে বলা যায়:" : "সঠিক:"}</span>
            <strong>{ex.accept[0]}</strong>
            <SpeakButton text={ex.accept[0]} />
          </p>
          {ex.accept.length > 1 ? (
            <p className="text-sm text-muted">অন্যভাবেও চলে: {ex.accept.slice(1, 3).join(" / ")}</p>
          ) : null}
        </div>
      )}
    </div>
  );
}
