"use client";

import Link from "next/link";
import { useState } from "react";
import { ApiError } from "@/lib/api";
import type { User } from "@/lib/types";
import { useLearner } from "./LearnerProvider";

const TOTAL_DAYS = 45;

export function nextDayFor(user: User) {
  for (let d = 1; d <= TOTAL_DAYS; d++) {
    if (user.progress[d]?.status !== "done") return d;
  }
  return TOTAL_DAYS;
}

export function ContinueCard() {
  const { user, loading, error } = useLearner();

  if (loading) {
    return <div className="card h-48 animate-pulse bg-white" aria-busy="true" />;
  }
  if (user) return <Welcome user={user} />;
  if (error) {
    return (
      <div className="card border-bad/30 bg-bad-soft">
        <p className="font-semibold text-bad">প্রোফাইল লোড হচ্ছে না</p>
        <p className="mt-1">{error}</p>
        <p className="bn mt-2 text-sm text-muted">কয়েক সেকেন্ড পর পর নিজে থেকেই আবার চেষ্টা করছে। আপনার ডেটা নিরাপদ আছে।</p>
      </div>
    );
  }
  return <Start />;
}

function Welcome({ user }: { user: User }) {
  const { signOut } = useLearner();
  const [copied, setCopied] = useState(false);
  const { daysDone: done, totalHours: hours, streak, activeToday, wordsDue, level, levelXp, levelSize } = user.stats;
  const next = nextDayFor(user);
  const pct = Math.round((done / TOTAL_DAYS) * 100);

  return (
    <div className="card">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-muted">স্বাগতম,</p>
          <h2 className="text-2xl font-bold">{user.name}</h2>
        </div>
        <span className="chip bg-violet-soft text-violet" title={`${levelXp}/${levelSize} XP পরের লেভেলে`}>
          ⭐ XP স্তর {level}
        </span>
      </div>

      <div className="mt-4 grid grid-cols-2 gap-2">
        <div className={`rounded-xl p-3 ${activeToday ? "bg-accent-soft" : "bg-paper"}`}>
          <p className="text-2xl font-bold">🔥 {streak}</p>
          <p className="text-xs text-muted">{activeToday ? "দিনের streak — আজ হয়ে গেছে!" : "দিনের streak — আজ পড়ে ধরে রাখুন"}</p>
        </div>
        <Link href="/review" className="rounded-xl bg-paper p-3 transition hover:bg-brand-soft">
          <p className="text-2xl font-bold">🔁 {wordsDue}</p>
          <p className="text-xs text-muted">শব্দ আজ রিভিশন বাকি</p>
        </Link>
      </div>

      <div className="mt-4">
        <div className="flex justify-between text-sm">
          <span>{done}/{TOTAL_DAYS} দিন সম্পূর্ণ</span>
          <span className="text-muted">মোট {hours} ঘণ্টা</span>
        </div>
        <div className="mt-2 h-3 overflow-hidden rounded-full bg-paper" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}>
          <div className="h-full rounded-full bg-good transition-all" style={{ width: `${pct}%` }} />
        </div>
      </div>

      <Link href={`/day/${next}`} className="btn-primary mt-5 w-full text-lg">
        {done === 0 ? "Day 1 শুরু করুন" : `Day ${next} চালিয়ে যান`} →
      </Link>

      <details className="mt-5 text-sm">
        <summary className="cursor-pointer text-muted">অন্য ফোন/কম্পিউটারে চালিয়ে যেতে চান?</summary>
        <p className="mt-2">এই কোডটা সেভ করে রাখুন। অন্য ডিভাইসে হোম পেজে “কোড দিয়ে চালিয়ে যান”-এ দিলে আপনার প্রগ্রেস চলে আসবে।</p>
        <div className="mt-2 flex items-center gap-2">
          <code className="flex-1 truncate rounded-lg bg-paper px-3 py-2">{user.id}</code>
          <button
            type="button"
            className="btn-ghost px-3 py-2"
            onClick={() => {
              void navigator.clipboard.writeText(user.id).then(() => setCopied(true));
            }}
          >
            {copied ? "কপি হয়েছে" : "কপি"}
          </button>
        </div>
        <button type="button" onClick={signOut} className="mt-3 text-muted underline">
          এই ডিভাইস থেকে বের হন
        </button>
      </details>
    </div>
  );
}

function Start() {
  const { signUp, signInWithCode } = useLearner();
  const [name, setName] = useState("");
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);

  async function run(action: () => Promise<void>) {
    setBusy(true);
    setProblem(null);
    try {
      await action();
    } catch (e) {
      setProblem(
        e instanceof ApiError && e.status === 404
          ? "এই কোডের কোনো প্রোফাইল পাওয়া যায়নি।"
          : e instanceof Error
            ? e.message
            : "কিছু একটা ভুল হয়েছে।"
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="card">
      <h2 className="text-2xl font-bold">আজই শুরু করুন</h2>
      <p className="mt-1 text-muted">শুধু নাম দিন। কোনো পাসওয়ার্ড লাগবে না।</p>
      <form
        className="mt-4 flex flex-col gap-3"
        onSubmit={(e) => {
          e.preventDefault();
          if (name.trim()) void run(() => signUp(name.trim()));
        }}
      >
        <label className="block">
          <span className="text-sm font-medium">আপনার নাম</span>
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            maxLength={40}
            required
            className="mt-1 w-full rounded-xl border border-line px-3 py-2.5 text-lg"
            placeholder="যেমন: Rahim"
          />
        </label>
        <button type="submit" disabled={busy || !name.trim()} className="btn-primary text-lg">
          শুরু করুন →
        </button>
      </form>

      <details className="mt-5 text-sm">
        <summary className="cursor-pointer text-muted">আগে অন্য ডিভাইসে শুরু করেছিলেন? কোড দিয়ে চালিয়ে যান</summary>
        <form
          className="mt-2 flex gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            if (code.trim()) void run(() => signInWithCode(code));
          }}
        >
          <input
            value={code}
            onChange={(e) => setCode(e.target.value)}
            className="flex-1 rounded-xl border border-line px-3 py-2"
            placeholder="প্রোফাইল কোড"
          />
          <button type="submit" disabled={busy || !code.trim()} className="btn-ghost">
            চালিয়ে যান
          </button>
        </form>
      </details>

      {problem ? <p className="mt-3 text-bad">{problem}</p> : null}
    </div>
  );
}
