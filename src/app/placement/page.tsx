"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useLearner } from "@/components/LearnerProvider";
import { getPlacement, submitPlacement } from "@/lib/api";
import type { PlacementQuestion, PlacementResult } from "@/lib/types";
import { useStoredState } from "@/lib/useStoredState";

/** Answers so far and the result, kept in the browser so a reload resumes the test. */
type Sitting = { answers: number[]; result: PlacementResult | null };
const isSitting = (v: unknown): v is Sitting =>
  typeof v === "object" && v !== null && Array.isArray((v as Sitting).answers);
const FRESH: Sitting = { answers: [], result: null };

const SECTION = { basics: "একদম শুরু", phase1: "ভিত্তি (Day 1–15)", phase2: "পরের ধাপ (Day 16–45)" } as const;

export default function PlacementPage() {
  const { user, refresh } = useLearner();
  const [questions, setQuestions] = useState<PlacementQuestion[] | null>(null);
  const [sitting, setSitting, clearSitting] = useStoredState<Sitting>("placement", FRESH, isSitting);
  const { answers, result } = sitting;
  const [error, setError] = useState<string | null>(null);
  const [startedNow, setStarted] = useState(false);
  const started = startedNow || answers.length > 0;

  useEffect(() => {
    getPlacement().then(setQuestions, (e: unknown) => setError(e instanceof Error ? e.message : "লোড হয়নি"));
  }, []);

  function answer(i: number) {
    if (!questions) return;
    if (answers.length >= questions.length) return;
    const next = [...answers, i];
    setSitting({ answers: next, result: null });
    if (next.length === questions.length) submit(next);
  }

  function submit(all: number[]) {
    submitPlacement(all, user?.id).then(
      (r) => {
        setSitting({ answers: all, result: r });
        if (user) refresh();
      },
      (e: unknown) => setError(e instanceof Error ? e.message : "জমা হয়নি")
    );
  }

  if (error) return <p className="card text-bad">{error}</p>;
  if (!questions) return <div className="card h-64 animate-pulse" aria-busy="true" />;

  if (!started) {
    return (
      <div className="mx-auto max-w-2xl space-y-6">
        <div className="hero text-center">
          <p className="text-5xl" aria-hidden>
            🧭
          </p>
          <h1 className="page-title mt-2">ছোট প্ল্যান টেস্ট: কোন Day থেকে শুরু?</h1>
          <p className="bn mt-3 text-white/85">
            {questions.length}টা প্রশ্ন, ৩–৪ মিনিট। না জানলে আন্দাজ করবেন না — &quot;জানি না&quot; চাপুন, তাহলে ফল ঠিক আসবে।
          </p>
          <button type="button" onClick={() => setStarted(true)} className="btn-primary mt-6 bg-white text-brand hover:bg-brand-soft">
            টেস্ট শুরু করুন →
          </button>
        </div>
        <p className="bn card text-center text-sm">
          এই ছোট টেস্ট শুধু বলে ৪৫ দিনের কোন Day থেকে শুরু করবেন। বেশিরভাগ মানুষের জন্য মূল{" "}
          <Link href="/level-test" className="font-semibold text-brand underline">
            🎯 লেভেল টেস্টটাই
          </Link>{" "}
          ভালো: সেটাও কোন Day থেকে শুরু করবেন বলে দেয়, আর C1 পর্যন্ত আপনার লেভেল মাপে।
        </p>
        {user?.placement != null ? (
          <p className="card text-center text-muted">
            আগের বার আপনি পেয়েছিলেন {user.placement}/{questions.length}। আবার দিলে নতুন ফল সেভ হবে।
          </p>
        ) : null}
      </div>
    );
  }

  if (result) {
    const pct = Math.round((result.score / result.total) * 100);
    return (
      <div className="mx-auto max-w-2xl space-y-6">
        <div className="card text-center">
          <p className="text-sm text-muted">আপনার ফল</p>
          <p className="mt-1 text-5xl font-bold text-brand">
            {result.score}/{result.total}
          </p>
          <p className="mt-1 text-muted">{pct}%</p>
          <p className="chip mt-3 bg-violet-soft text-violet">{result.level}</p>
          <p className="bn mx-auto mt-4 max-w-lg text-lg">{result.adviceBn}</p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Link href="/levels" className="btn-primary">
              🪜 লেভেল রোডম্যাপ দেখুন
            </Link>
            {result.basicsFirst ? (
              <Link href="/basics" className="btn-primary">
                শুরুর পাঠ (A–Z) খুলুন →
              </Link>
            ) : null}
            <Link href={`/day/${result.startDay}`} className={result.basicsFirst ? "btn-ghost" : "btn-primary"}>
              Day {result.startDay} খুলুন →
            </Link>
          </div>
          {!user ? (
            <p className="mt-4 text-sm text-muted">
              অগ্রগতি সেভ করতে{" "}
              <Link href="/" className="font-semibold text-brand underline">
                হোম পাতায় নাম দিয়ে প্রোফাইল খুলুন
              </Link>
              ।
            </p>
          ) : null}
        </div>

        <p className="text-center">
          <button
            type="button"
            className="btn-ghost"
            onClick={() => {
              clearSitting();
              setStarted(true);
            }}
          >
            ↺ আবার টেস্ট দিন
          </button>
        </p>

        <details className="card">
          <summary className="cursor-pointer font-semibold">উত্তরগুলো দেখুন</summary>
          <ol className="mt-3 space-y-3">
            {questions.map((q, i) => {
              const ok = answers[i] === result.correct[i];
              return (
                <li key={q.q} className="rounded-xl border border-line p-3">
                  <p className="font-semibold">
                    {ok ? "✓" : "✗"} {q.q}
                  </p>
                  <p className="text-sm text-good">সঠিক: {q.options[result.correct[i]]}</p>
                  {!ok ? (
                    <p className="text-sm text-bad">আপনার: {answers[i] >= 0 ? q.options[answers[i]] : "জানি না"}</p>
                  ) : null}
                </li>
              );
            })}
          </ol>
        </details>
      </div>
    );
  }

  const i = answers.length;
  const q = questions[i];
  if (!q) {
    // All answered but the result never arrived (reload while sending).
    return (
      <div className="card mx-auto max-w-2xl text-center">
        <p className="bn text-lg">সব প্রশ্নের উত্তর দেওয়া হয়েছে।</p>
        <button type="button" className="btn-primary mt-4" onClick={() => submit(answers.slice(0, questions.length))}>
          ফল দেখুন →
        </button>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <div className="flex items-center justify-between text-sm text-muted">
        <span>{SECTION[q.section]}</span>
        <span>
          প্রশ্ন {i + 1}/{questions.length}
        </span>
      </div>
      <div className="h-2 overflow-hidden rounded-full bg-line" role="progressbar" aria-valuenow={i} aria-valuemax={questions.length}>
        <div className="h-full rounded-full bg-brand transition-all" style={{ width: `${(i / questions.length) * 100}%` }} />
      </div>
      <div key={i} className="card animate-rise">
        <p className="text-2xl font-semibold">{q.q}</p>
        <div className="mt-5 grid gap-2 sm:grid-cols-2">
          {q.options.map((o, oi) => (
            <button
              key={o}
              type="button"
              onClick={() => answer(oi)}
              className="rounded-xl border border-line bg-white px-4 py-3 text-left text-lg font-medium transition hover:border-brand hover:bg-brand-soft"
            >
              {o}
            </button>
          ))}
        </div>
        <button type="button" onClick={() => answer(-1)} className="mt-3 text-sm text-muted underline">
          জানি না
        </button>
      </div>
    </div>
  );
}
