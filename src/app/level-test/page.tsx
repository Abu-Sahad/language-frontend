"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Bar } from "@/components/Bar";
import { Icon } from "@/components/Icon";
import { useLearner } from "@/components/LearnerProvider";
import { PageHeader } from "@/components/PageHeader";
import { TestQuestion, TestReview } from "@/components/TestQuestion";
import { getLevelTestModel, getLevelTests, levelTestNext, saveLevelTest } from "@/lib/api";
import { bnNum as bn } from "@/lib/bn";
import type { LevelTestAnswer, LevelTestModel, LevelTestResult, LevelTestStep, PastLevelTest } from "@/lib/types";
import { useStoredState } from "@/lib/useStoredState";

/** The answers so far, kept in the browser so a reload resumes the test. */
type Sitting = { answers: LevelTestAnswer[] };
const isSitting = (v: unknown): v is Sitting => typeof v === "object" && v !== null && Array.isArray((v as Sitting).answers);
const FRESH: Sitting = { answers: [] };

const message = (e: unknown, fallback: string) => (e instanceof Error ? e.message : fallback);
const bnDate = (iso: string) => new Date(iso).toLocaleDateString("bn-BD", { day: "numeric", month: "short", year: "numeric" });

export default function LevelTestPage() {
  const { user } = useLearner();
  const [sitting, setSitting, clearSitting] = useStoredState<Sitting>("level-test", FRESH, isSitting);
  const { answers } = sitting;
  const [startedNow, setStarted] = useState(false);
  const started = startedNow || answers.length > 0;
  // The server's answer for exactly these answers (stale ones are ignored).
  const [step, setStep] = useState<{ count: number; data: LevelTestStep } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [model, setModel] = useState<LevelTestModel | null>(null);
  const [past, setPast] = useState<PastLevelTest[] | null>(null);
  const [saved, setSaved] = useState<"yes" | "no" | null>(null);

  useEffect(() => {
    getLevelTestModel().then(setModel, () => {});
  }, []);

  useEffect(() => {
    if (!user) return;
    getLevelTests(user.id).then((r) => setPast(r.tests), () => {});
  }, [user, saved]);

  useEffect(() => {
    if (!started) return;
    let live = true;
    levelTestNext(answers).then(
      (data) => {
        if (!live) return;
        setStep({ count: answers.length, data });
        setError(null);
      },
      (e: unknown) => {
        if (!live) return;
        // An answer list the server no longer knows (e.g. questions changed): start over.
        if (answers.length) clearSitting();
        setError(message(e, "প্রশ্ন আনা যায়নি"));
      }
    );
    return () => {
      live = false;
    };
  }, [started, answers, clearSitting]);

  const current = step && step.count === answers.length ? step.data : null;
  const result = current?.done ? current.result : null;

  // Save a finished test once (the server keeps it for the learner and to learn item difficulty).
  useEffect(() => {
    if (!result || !user || saved) return;
    saveLevelTest(user.id, answers).then(
      (r) => setSaved(r.saved ? "yes" : "no"),
      () => setSaved("no")
    );
  }, [result, user, answers, saved]);

  function answer(choice: number) {
    if (!current || current.done) return;
    setSitting({ answers: [...answers, { id: current.item.id, choice }] });
  }

  function restart() {
    clearSitting();
    setStep(null);
    setError(null);
    setSaved(null);
    setStarted(true);
  }

  if (!started) return <Intro model={model} past={past} onStart={() => setStarted(true)} />;
  if (error) {
    return (
      <div className="mx-auto max-w-2xl" role="alert">
        <p className="text-bad">{error}</p>
        <button type="button" className="btn-primary mt-4" onClick={restart}>
          <Icon name="repeat" />
          আবার শুরু করুন
        </button>
      </div>
    );
  }
  if (!current) return <div className="mx-auto h-72 max-w-2xl animate-pulse rounded-2xl bg-paper" aria-busy="true" />;
  if (result) return <ResultView result={result} signedIn={!!user} saved={saved} past={past} onRestart={restart} />;
  if (current.done) return null;

  const { item, n, max, certainty } = current;
  return (
    <div className="mx-auto max-w-2xl">
      <div className="flex items-center gap-4">
        <Bar value={Math.max(certainty / 100, (n - 1) / max)} label="টেস্ট কতদূর" className="h-3 flex-1" fill="bg-flag" />
        <b>প্রশ্ন {bn(n)}</b>
      </div>
      <TestQuestion key={item.id} q={item.q} options={item.options} onPick={answer} />
      <p className="mt-8 text-sm text-muted">ঠিক হলে পরের প্রশ্ন একটু কঠিন হয়, ভুল হলে একটু সহজ। তাই কঠিন লাগা মানে আপনি ভালোই করছেন।</p>
    </div>
  );
}

const LEVELS = ["Starter", "A1", "A2", "B1−", "B1", "B2", "C1"];

function Intro({ model, past, onStart }: { model: LevelTestModel | null; past: PastLevelTest[] | null; onStart: () => void }) {
  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader
        path="/level-test"
        title="আপনার লেভেল কোথায়?"
        intro={`${model ? `${bn(model.minItems)} থেকে ${bn(model.maxItems)}` : "১০ থেকে ২৪"}টা প্রশ্ন, ৫ থেকে ৮ মিনিট। শেষে আপনার লেভেল আর কোন অধ্যায় থেকে শুরু করবেন, দুটোই জানবেন। না জানলে আন্দাজ না করে “জানি না” চাপুন।`}
      />
      <div className="flex gap-1" aria-hidden>
        {LEVELS.map((l, i) => (
          <span key={l} data-l={i} className="flex-1 truncate rounded-md bg-flag pt-1.5 pb-2 text-center text-xs font-bold sm:text-base">
            {l}
          </span>
        ))}
      </div>
      <button type="button" onClick={onStart} className="btn-primary mt-7 px-7 pt-2.5 pb-3 text-xl">
        টেস্ট শুরু করি
        <Icon name="arrow-right" className="size-6" />
      </button>

      {past?.length ? (
        <section className="mt-10">
          <h2 className="text-xl">আগের ফল</h2>
          <ul className="mt-2 max-w-md border-t-[1.5px] border-line">
            {past.map((t) => (
              <li key={t.at} data-l={t.level} className="flex items-center gap-4 border-b-[1.5px] border-line py-2">
                <span className="flag w-16 justify-center">{t.code}</span>
                <span className="flex-1">{bnDate(t.at)}</span>
                <span className="text-sm text-muted">
                  {bn(t.items)}টার {bn(t.correct)}টা ঠিক
                </span>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <section className="mt-10 space-y-2.5">
        <h2 className="text-xl">সবার প্রশ্ন কেন এক রকম না</h2>
        <p>প্রতিটা উত্তরের পরে একটা মডেল (Item Response Theory) আপনার দক্ষতা নতুন করে হিসাব করে, তারপর ঠিক সেই প্রশ্নটা দেয় যা আপনার লেভেল সবচেয়ে ভালো মাপবে। যথেষ্ট নিশ্চিত হলেই টেস্ট থামে।</p>
        {model ? (
          <p className="text-muted">
            ভান্ডারে এখন {bn(model.items)}টা প্রশ্ন। কোন প্রশ্ন আসলে কতটা কঠিন, মডেল তা শেখে শিক্ষার্থীদের উত্তর থেকেই; এ পর্যন্ত {bn(model.answers)}টা উত্তর দেখেছে।
          </p>
        ) : null}
        <p>
          শুধু শুরুর অধ্যায়টা জানতে চাইলে{" "}
          <Link href="/placement" className="link">
            ১৫ প্রশ্নের ছোট টেস্ট
          </Link>
          । কথা বলায় আপনার লেভেল জানতে{" "}
          <Link href="/teacher?lesson=check" className="link">
            শিক্ষকের মৌখিক লেভেল চেক
          </Link>
          ।
        </p>
      </section>
    </div>
  );
}

function ResultView({ result, signedIn, saved, past, onRestart }: { result: LevelTestResult; signedIn: boolean; saved: "yes" | "no" | null; past: PastLevelTest[] | null; onRestart: () => void }) {
  // Once this test is saved it is the newest in the list, so the one before is the previous test.
  const previous = saved === "yes" ? (past?.[1] ?? null) : null;
  return (
    <div data-l={result.level} className="mx-auto max-w-2xl animate-rise space-y-10">
      <section>
        <p className="font-bold">আপনার লেভেল</p>
        <div className="mt-2 flex flex-wrap items-center gap-x-5 gap-y-2">
          <h1 className="rounded-2xl bg-flag px-5 pt-1 pb-3 text-6xl leading-none sm:text-7xl">{result.code}</h1>
          <p>
            <b className="block text-xl leading-snug">{result.titleBn}</b>
            <span className="text-muted">
              {bn(result.answered)}টার {bn(result.correct)}টা ঠিক{result.within >= 70 ? ", পরের লেভেলের কাছাকাছি" : result.within <= 25 && result.level > 0 ? ", এই লেভেলের শুরুতে" : ""}
            </span>
          </p>
        </div>
        {previous ? (
          <p className="mt-3">
            আগের বার ছিল <b>{previous.code}</b>
            {previous.level < result.level ? ", মানে উন্নতি হয়েছে।" : previous.level > result.level ? "। এবার একটু কম এসেছে, কয়েক দিন পরে আবার দিন।" : ", এবারও তাই।"}
          </p>
        ) : null}
        <p className="mt-4 text-lg">{result.advice.textBn}</p>
        <div className="mt-5 flex flex-wrap items-center gap-x-6 gap-y-3">
          <Link href={result.advice.href} className="btn-primary px-6 text-lg">
            {result.advice.label}
            <Icon name="arrow-right" />
          </Link>
          <button type="button" className="link" onClick={onRestart}>
            আবার টেস্ট দিন
          </button>
        </div>
        {!signedIn ? (
          <p className="mt-4 text-sm text-muted">
            <Link href="/#start" className="link">
              নাম দিন
            </Link>
            , তাহলে ফলটা সেভ থাকবে।
          </p>
        ) : null}
      </section>

      <section>
        <h2 className="text-xl">মডেল কতটা নিশ্চিত</h2>
        <p className="text-muted">আপনার উত্তর দেখে কোন লেভেলে থাকার সম্ভাবনা কত।</p>
        <ul className="mt-3 space-y-1.5">
          {result.chances.map((c) => (
            <li key={c.id} data-l={c.id} className="flex items-center gap-3">
              <span className={`w-16 shrink-0 ${c.id === result.level ? "font-bold" : "text-muted"}`}>{c.code}</span>
              <span className="h-6 min-w-0 flex-1">
                <span className={`grow-x block h-full rounded-md bg-flag ${c.id === result.level ? "border-[1.5px] border-edge" : ""}`} style={{ width: `${Math.max(1, c.chance)}%` }} />
              </span>
              <span className={`w-12 shrink-0 text-right ${c.id === result.level ? "font-bold" : "text-muted"}`}>{bn(c.chance)}%</span>
            </li>
          ))}
        </ul>
      </section>

      <TestReview rows={result.review} />
    </div>
  );
}
