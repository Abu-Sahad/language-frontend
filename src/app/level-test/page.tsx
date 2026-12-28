"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { bnNum } from "@/lib/bn";
import { useLearner } from "@/components/LearnerProvider";
import { getLevelTestModel, getLevelTests, levelTestNext, saveLevelTest } from "@/lib/api";
import type { LevelTestAnswer, LevelTestModel, LevelTestResult, LevelTestStep, PastLevelTest } from "@/lib/types";
import { useStoredState } from "@/lib/useStoredState";

/** The answers so far, kept in the browser so a reload resumes the test. */
type Sitting = { answers: LevelTestAnswer[] };
const isSitting = (v: unknown): v is Sitting =>
  typeof v === "object" && v !== null && Array.isArray((v as Sitting).answers);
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
      <div className="card mx-auto max-w-2xl text-center">
        <p className="text-bad">{error}</p>
        <button type="button" className="btn-primary mt-4" onClick={restart}>
          আবার শুরু করুন
        </button>
      </div>
    );
  }
  if (!current) return <div className="card mx-auto h-64 max-w-2xl animate-pulse" aria-busy="true" />;
  if (result) return <ResultView result={result} signedIn={!!user} saved={saved} past={past} onRestart={restart} />;
  if (current.done) return null;

  const { item, n, max, certainty } = current;
  const progress = Math.max(certainty, ((n - 1) / max) * 100);
  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <div className="flex items-center justify-between text-sm text-muted">
        <span>প্রশ্ন {bnNum(n)} (সর্বোচ্চ {bnNum(max)})</span>
        <span title="মডেল আপনার লেভেল সম্পর্কে কতটা নিশ্চিত">নিশ্চয়তা {bnNum(certainty)}%</span>
      </div>
      <div className="h-2 overflow-hidden rounded-full bg-line" role="progressbar" aria-valuenow={Math.round(progress)} aria-valuemax={100}>
        <div className="h-full rounded-full bg-brand transition-all" style={{ width: `${progress}%` }} />
      </div>
      <div key={item.id} className="card animate-rise">
        <p className="text-2xl font-semibold">{item.q}</p>
        <div className="mt-5 grid gap-2 sm:grid-cols-2">
          {item.options.map((o, oi) => (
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
      <p className="bn text-center text-xs text-muted">
        ঠিক উত্তর দিলে পরের প্রশ্ন একটু কঠিন হবে, ভুল হলে একটু সহজ। তাই প্রশ্ন কঠিন লাগা মানে আপনি ভালো করছেন।
      </p>
    </div>
  );
}

function Intro({ model, past, onStart }: { model: LevelTestModel | null; past: PastLevelTest[] | null; onStart: () => void }) {
  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div className="hero text-center">
        <p className="text-5xl" aria-hidden>
          🎯
        </p>
        <h1 className="page-title mt-2">স্মার্ট লেভেল টেস্ট</h1>
        <p className="bn mt-3 text-white/85">
          Starter থেকে C1 পর্যন্ত — আপনার আসল লেভেল বের করে দেবে। {model ? `${bnNum(model.minItems)}–${bnNum(model.maxItems)}` : "১০–২৪"}টা প্রশ্ন, ৫–৮ মিনিট।
          না জানলে আন্দাজ করবেন না, &quot;জানি না&quot; চাপুন।
        </p>
        <button type="button" onClick={onStart} className="btn-primary mt-6 bg-white text-brand hover:bg-brand-soft">
          টেস্ট শুরু করুন →
        </button>
      </div>

      <div className="card space-y-3">
        <h2 className="text-lg font-bold">🧠 এটা কীভাবে কাজ করে (ML)</h2>
        <ul className="bn list-disc space-y-2 pl-5 text-sm">
          <li>
            <b>Adaptive:</b> সবাই এক প্রশ্ন পায় না। প্রতিটা উত্তরের পর মডেল (Item Response Theory) আপনার দক্ষতা নতুন করে হিসাব করে, আর
            ঠিক সেই প্রশ্নটা দেয় যেটা আপনার লেভেল সবচেয়ে ভালো ভাবে মাপবে।
          </li>
          <li>
            <b>নিশ্চয়তা:</b> মডেল যথেষ্ট নিশ্চিত হলেই টেস্ট থামে, আর ফলে দেখায় প্রতিটা লেভেলে আপনার থাকার সম্ভাবনা কত।
          </li>
          <li>
            <b>নিজে নিজে শেখে:</b> শিক্ষার্থীদের উত্তর থেকে মডেল শেখে কোন প্রশ্ন আসলে কতটা কঠিন, তাই যত মানুষ টেস্ট দেয়, ফল তত নির্ভুল হয়।
            {model ? (
              <span className="text-muted">
                {" "}
                (এখন {bnNum(model.items)}টা প্রশ্ন; {bnNum(model.answers)}টা উত্তর থেকে {bnNum(model.learned)}টার কঠিনতা শেখা হয়ে গেছে)
              </span>
            ) : null}
          </li>
        </ul>
        <p className="bn text-sm text-muted">
          শুধু কোন অধ্যায় থেকে শুরু করবেন জানতে চাইলে ছোট{" "}
          <Link href="/placement" className="font-semibold text-brand underline">
            ১৫ প্রশ্নের টেস্ট
          </Link>{" "}
          দিন। কথা বলার লেভেল যাচাই করতে{" "}
          <Link href="/teacher?lesson=check" className="font-semibold text-brand underline">
            AI শিক্ষকের মৌখিক লেভেল চেক
          </Link>{" "}
          দিন।
        </p>
      </div>

      {past?.length ? <PastList past={past} /> : null}
    </div>
  );
}

function PastList({ past }: { past: PastLevelTest[] }) {
  return (
    <div className="card">
      <h2 className="text-lg font-bold">আগের ফল</h2>
      <ul className="mt-3 divide-y divide-line">
        {past.map((t) => (
          <li key={t.at} className="flex items-center justify-between gap-3 py-2 text-sm">
            <span className="text-muted">{bnDate(t.at)}</span>
            <span>
              <b>{t.code}</b> <span className="text-muted">{t.titleBn}</span>
            </span>
            <span className="text-muted">
              {bnNum(t.correct)}/{bnNum(t.items)}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function ResultView({
  result,
  signedIn,
  saved,
  past,
  onRestart,
}: {
  result: LevelTestResult;
  signedIn: boolean;
  saved: "yes" | "no" | null;
  past: PastLevelTest[] | null;
  onRestart: () => void;
}) {
  // Once this test is saved it is the newest in the list, so the one before is the previous test.
  const previous = saved === "yes" ? (past?.[1] ?? null) : null;
  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div className="card text-center">
        <p className="text-sm text-muted">আপনার লেভেল</p>
        <p className="mt-1 text-5xl font-bold text-brand">{result.code}</p>
        <p className="mt-1 text-lg font-semibold">{result.titleBn}</p>
        <p className="bn mt-2 text-sm text-muted">
          মডেল {bnNum(result.sure)}% নিশ্চিত · {bnNum(result.answered)}টার মধ্যে {bnNum(result.correct)}টা ঠিক
          {result.within >= 70 ? " · পরের লেভেলের কাছাকাছি" : result.within <= 25 && result.level > 0 ? " · এই লেভেলের শুরুতে" : ""}
        </p>
        {previous ? (
          <p className="bn mt-1 text-sm">
            আগের বার: <b>{previous.code}</b>
            {previous.level < result.level ? " → উন্নতি হয়েছে 🎉" : previous.level > result.level ? " (এবার একটু কম; আবার চেষ্টা করুন)" : " (একই লেভেল)"}
          </p>
        ) : null}
        <p className="bn mx-auto mt-4 max-w-lg">{result.advice.textBn}</p>
        <div className="mt-5 flex flex-wrap justify-center gap-3">
          <Link href={result.advice.href} className="btn-primary">
            {result.advice.label} →
          </Link>
          <Link href="/levels" className="btn-ghost">
            📖 সূচিপত্র
          </Link>
        </div>
        {!signedIn ? (
          <p className="mt-4 text-sm text-muted">
            ফল সেভ করতে{" "}
            <Link href="/" className="font-semibold text-brand underline">
              হোম পাতায় নাম দিয়ে প্রোফাইল খুলুন
            </Link>
            ।
          </p>
        ) : saved === "yes" ? (
          <p className="mt-4 text-sm text-good">✓ ফল সেভ হয়েছে</p>
        ) : null}
      </div>

      <div className="card">
        <h2 className="text-lg font-bold">কোন লেভেলে থাকার সম্ভাবনা কত</h2>
        <p className="bn text-sm text-muted">মডেলের হিসাবে আপনার দক্ষতা প্রতিটা লেভেলে পড়ার সম্ভাবনা।</p>
        <ul className="mt-4 space-y-2">
          {result.chances.map((c) => (
            <li key={c.id} className="flex items-center gap-3 text-sm">
              <span className={`w-14 shrink-0 ${c.id === result.level ? "font-bold text-ink" : "text-muted"}`}>{c.code}</span>
              <div className="h-3 min-w-0 flex-1 rounded-full bg-line/60">
                <div
                  className="h-3 rounded-full"
                  style={{ width: `${Math.max(c.chance ? 2 : 0, c.chance)}%`, background: c.id === result.level ? "#2563eb" : "#b8c2d3" }}
                />
              </div>
              <span className="w-10 shrink-0 text-right tabular-nums">{bnNum(c.chance)}%</span>
            </li>
          ))}
        </ul>
      </div>

      <p className="text-center">
        <button type="button" className="btn-ghost" onClick={onRestart}>
          ↺ আবার টেস্ট দিন
        </button>
      </p>

      <details className="card">
        <summary className="cursor-pointer font-semibold">উত্তরগুলো দেখুন</summary>
        <ol className="mt-3 space-y-3">
          {result.review.map((r) => (
            <li key={r.q} className="rounded-xl border border-line p-3">
              <p className="font-semibold">
                {r.correct ? "✓" : "✗"} {r.q} <span className="chip ml-1 text-xs">{r.level}</span>
              </p>
              <p className="text-sm text-good">সঠিক: {r.options[r.answer]}</p>
              {!r.correct ? <p className="text-sm text-bad">আপনার: {r.choice >= 0 ? r.options[r.choice] : "জানি না"}</p> : null}
            </li>
          ))}
        </ol>
      </details>
    </div>
  );
}
