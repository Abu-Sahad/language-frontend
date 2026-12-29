"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { bnNum } from "@/lib/bn";
import { saveTest } from "@/lib/api";
import type { Question, TestInfo } from "@/lib/types";
import { useStoredState } from "@/lib/useStoredState";
import { useLearner } from "./LearnerProvider";
import { SpeakButton } from "./SpeakButton";

/** One sitting of a test. Kept in the browser with its questions, so a reload resumes it. */
type Session = { questions: Question[]; index: number; picked: number | null; score: number; missed: number[]; finished: boolean };

const isSession = (v: unknown): v is Session => {
  const s = v as Session;
  return (
    typeof v === "object" && v !== null && Array.isArray(s.questions) && s.questions.length > 0 &&
    Number.isInteger(s.index) && s.index >= 0 && s.index < s.questions.length && Array.isArray(s.missed)
  );
};

export function Quiz({ test, questions: fresh }: { test: TestInfo; questions: Question[] }) {
  const router = useRouter();
  const { learnerId, setTestResult } = useLearner();
  const [session, setSession, clearSession] = useStoredState<Session>(
    `test.${test.id}`,
    { questions: fresh, index: 0, picked: null, score: 0, missed: [], finished: false },
    isSession
  );
  const [saveNote, setSaveNote] = useState<string | null>(null);

  const { questions, index, picked, score, finished } = session;
  const missed = session.missed.map((i) => questions[i]).filter(Boolean);
  const q = questions[index];

  function choose(i: number) {
    if (picked !== null) return;
    setSession({
      ...session,
      picked: i,
      score: score + (i === q.answer ? 1 : 0),
      missed: i === q.answer ? session.missed : [...session.missed, index],
    });
  }

  async function next() {
    if (index + 1 < questions.length) {
      setSession({ ...session, index: index + 1, picked: null });
      return;
    }
    setSession({ ...session, finished: true });
    if (!learnerId) {
      setSaveNote("স্কোর সেভ করতে হোম পেজে নাম দিয়ে শুরু করুন।");
      return;
    }
    try {
      const result = await saveTest(learnerId, test.id, score, questions.length);
      setTestResult(test.id, result);
      setSaveNote(`স্কোর সেভ হয়েছে · সেরা স্কোর ${bnNum(result.best)}/${bnNum(result.total)}`);
    } catch (e) {
      setSaveNote(e instanceof Error ? e.message : "স্কোর সেভ হয়নি");
    }
  }

  if (finished) {
    const pct = Math.round((score / questions.length) * 100);
    const passed = pct >= 80;
    return (
      <div className="space-y-4">
        <div className={`card text-center ${passed ? "bg-good-soft" : "bg-warn-soft"}`}>
          <p className="text-5xl font-bold">
            {bnNum(score)}/{bnNum(questions.length)}
          </p>
          <p className={`mt-2 text-xl font-semibold ${passed ? "text-good" : "text-warn"}`}>
            {passed ? "চমৎকার! আপনি সামনের পাঠের জন্য প্রস্তুত।" : "আরেকটু রিভিশন দরকার — ভুল শব্দগুলো আবার দেখুন।"}
          </p>
          {saveNote ? <p className="mt-2 text-sm text-muted">{saveNote}</p> : null}
          <div className="mt-4 flex flex-wrap justify-center gap-2">
            <button
              type="button"
              className="btn-primary"
              onClick={() => {
                clearSession();
                setSaveNote(null);
                router.refresh();
              }}
            >
              নতুন প্রশ্নে আবার দিন
            </button>
            <Link href={`/lesson/${test.day}`} className="btn-ghost">
              পাঠ {bnNum(test.day)}-এ ফিরে যান
            </Link>
          </div>
        </div>

        {missed.length > 0 ? (
          <div className="card">
            <h2 className="text-lg font-semibold">যেগুলো ভুল হয়েছে</h2>
            <ul className="mt-3 divide-y divide-line">
              {missed.map((m) => (
                <li key={`${m.id}-${m.prompt}`} className="flex items-center justify-between gap-2 py-2">
                  <span>
                    <span className="bn">{m.prompt}</span> →{" "}
                    <strong className="text-good">{m.options[m.answer]}</strong>
                  </span>
                  <SpeakButton text={m.speak} />
                </li>
              ))}
            </ul>
          </div>
        ) : null}
      </div>
    );
  }

  return (
    <div className="card">
      <div className="flex items-center justify-between text-sm text-muted">
        <span>
          প্রশ্ন {bnNum(index + 1)}/{bnNum(questions.length)}
        </span>
        <span>স্কোর {bnNum(score)}{index > 0 ? " · অগ্রগতি সেভ আছে" : ""}</span>
      </div>
      <div className="mt-2 h-2 overflow-hidden rounded-full bg-paper">
        <div className="h-full bg-brand transition-all" style={{ width: `${(index / questions.length) * 100}%` }} />
      </div>

      <p className="mt-6 text-muted">{q.askBn}</p>
      <div className="mt-1 flex items-center gap-2">
        <p className={`text-3xl font-bold ${q.promptLang === "bn" ? "bn" : ""}`}>{q.prompt}</p>
        {q.promptLang === "en" ? <SpeakButton text={q.prompt} /> : null}
      </div>

      <div className="mt-6 grid gap-3 sm:grid-cols-2">
        {q.options.map((opt, i) => {
          const isAnswer = i === q.answer;
          const isPicked = i === picked;
          const style =
            picked === null
              ? "border-line hover:border-brand hover:bg-brand-soft"
              : isAnswer
                ? "border-good bg-good-soft text-good"
                : isPicked
                  ? "border-bad bg-bad-soft text-bad"
                  : "border-line opacity-60";
          return (
            <button
              key={opt}
              type="button"
              onClick={() => choose(i)}
              disabled={picked !== null}
              className={`rounded-xl border-2 px-4 py-3 text-left text-lg font-medium transition ${style}`}
            >
              {opt}
            </button>
          );
        })}
      </div>

      {picked !== null ? (
        <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
          <p className={picked === q.answer ? "font-semibold text-good" : "font-semibold text-bad"}>
            {picked === q.answer ? "সঠিক!" : `সঠিক উত্তর: ${q.options[q.answer]}`}
          </p>
          <div className="flex items-center gap-2">
            <SpeakButton text={q.speak} label="শুনুন" />
            <button type="button" className="btn-primary" onClick={() => void next()}>
              {index + 1 < questions.length ? "পরের প্রশ্ন →" : "ফলাফল দেখুন"}
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
