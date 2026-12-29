"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Bar } from "@/components/Bar";
import { Icon } from "@/components/Icon";
import { useLearner } from "@/components/LearnerProvider";
import { PageHeader } from "@/components/PageHeader";
import { TestQuestion, TestReview } from "@/components/TestQuestion";
import { getPlacement, submitPlacement } from "@/lib/api";
import { bnNum as bn } from "@/lib/bn";
import type { PlacementQuestion, PlacementResult } from "@/lib/types";
import { useStoredState } from "@/lib/useStoredState";

/** Answers so far and the result, kept in the browser so a reload resumes the test. */
type Sitting = { answers: number[]; result: PlacementResult | null };
const isSitting = (v: unknown): v is Sitting => typeof v === "object" && v !== null && Array.isArray((v as Sitting).answers);
const FRESH: Sitting = { answers: [], result: null };

const SECTION = { basics: "একদম শুরু", phase1: "ভিত্তি (A1)", phase2: "পরের ধাপ (A2 থেকে B1−)" } as const;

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
    if (!questions || answers.length >= questions.length) return;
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

  if (error) return <p className="text-bad">{error}</p>;
  if (!questions) return <div className="mx-auto h-72 max-w-2xl animate-pulse rounded-2xl bg-paper" aria-busy="true" />;

  if (!started) {
    return (
      <div className="mx-auto max-w-2xl">
        <PageHeader
          path="/placement"
          parent={{ href: "/level-test", label: "লেভেল টেস্ট" }}
          title="ছোট টেস্ট: কোন অধ্যায় থেকে শুরু?"
          intro={`${bn(questions.length)}টা প্রশ্ন, তিন-চার মিনিট। না জানলে আন্দাজ করবেন না, “জানি না” চাপুন, তাহলে ফল ঠিক আসবে।`}
        />
        <button type="button" onClick={() => setStarted(true)} className="btn-primary px-7 text-lg">
          শুরু করি
          <Icon name="arrow-right" />
        </button>
        <p className="mt-6 text-muted">
          এটা শুধু বলে কোথা থেকে শুরু করবেন। C1 পর্যন্ত নিজের লেভেল জানতে মূল{" "}
          <Link href="/level-test" className="link">
            লেভেল টেস্টটা
          </Link>{" "}
          দিন।
          {user?.placement != null ? ` আগের বার পেয়েছিলেন ${bn(user.placement)}/${bn(questions.length)}।` : ""}
        </p>
      </div>
    );
  }

  if (result) {
    const chapter = result.chapter ?? 1;
    return (
      <div className="mx-auto max-w-2xl animate-rise space-y-9">
        <section>
          <p className="font-bold text-muted">
            {bn(result.total)}টার {bn(result.score)}টা ঠিক
          </p>
          <h1 className="page-title mt-1">
            <span className="mark">Chapter {chapter} থেকে শুরু করুন</span>
          </h1>
          <p className="mt-3 text-lg">{result.adviceBn}</p>
          <div className="mt-5 flex flex-wrap items-center gap-x-6 gap-y-3">
            <Link href={`/chapter/${chapter}`} className="btn-primary px-6 text-lg">
              Chapter {chapter} খুলুন
              <Icon name="arrow-right" />
            </Link>
            <button
              type="button"
              className="link"
              onClick={() => {
                clearSitting();
                setStarted(true);
              }}
            >
              আবার টেস্ট দিন
            </button>
          </div>
          {!user ? (
            <p className="mt-4 text-sm text-muted">
              <Link href="/#start" className="link">
                নাম দিন
              </Link>
              , তাহলে ফলটা আর আপনার অগ্রগতি সেভ থাকবে।
            </p>
          ) : null}
        </section>
        <TestReview rows={questions.map((q, i) => ({ q: q.q, options: q.options, answer: result.correct[i], choice: answers[i] }))} />
      </div>
    );
  }

  const i = answers.length;
  const q = questions[i];
  if (!q) {
    // All answered but the result never arrived (reload while sending).
    return (
      <div className="mx-auto max-w-2xl">
        <p className="text-lg">সব প্রশ্নের উত্তর দেওয়া হয়েছে।</p>
        <button type="button" className="btn-primary mt-4" onClick={() => submit(answers.slice(0, questions.length))}>
          ফল দেখুন
          <Icon name="arrow-right" />
        </button>
      </div>
    );
  }
  return (
    <div className="mx-auto max-w-2xl">
      <div className="flex items-center gap-4">
        <Bar value={i / questions.length} label="টেস্ট কতদূর" className="h-3 flex-1" fill="bg-flag" />
        <b>
          {bn(i + 1)}/{bn(questions.length)}
        </b>
      </div>
      <p className="mt-5 font-bold text-deep">{SECTION[q.section]}</p>
      <TestQuestion key={i} q={q.q} options={q.options} onPick={answer} />
    </div>
  );
}
