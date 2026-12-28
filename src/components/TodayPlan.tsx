"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useSyncExternalStore } from "react";
import { bnNum as bn } from "@/lib/bn";
import { currentStep, sessionSteps } from "@/lib/session";
import type { User } from "@/lib/types";
import { useLevels } from "@/lib/useLevels";
import { useStoredState } from "@/lib/useStoredState";
import { useLearner } from "./LearnerProvider";

// The home page for a returning learner: a greeting, today's XP goal and a
// short plan for the day, each item ticked off as it gets done.

const GOALS = [30, 50, 100] as const;
const isGoal = (v: unknown): v is number => GOALS.includes(v as (typeof GOALS)[number]);

/** Steps shown here at a time; the session page has them all. */
const SHOWN = 6;

const noop = () => () => {};
function greeting() {
  const h = new Date().getHours();
  return h < 5 ? "শুভ রাত্রি" : h < 12 ? "শুভ সকাল" : h < 16 ? "শুভ দুপুর" : h < 19 ? "শুভ বিকেল" : "শুভ সন্ধ্যা";
}

/** Today's XP against the learner's daily goal, as a ring. */
function GoalRing({ xp, goal }: { xp: number; goal: number }) {
  const r = 34;
  const c = 2 * Math.PI * r;
  const pct = Math.min(1, xp / goal);
  return (
    <svg viewBox="0 0 80 80" className="h-24 w-24 -rotate-90" aria-hidden>
      <circle cx="40" cy="40" r={r} fill="none" stroke="currentColor" strokeOpacity="0.2" strokeWidth="8" />
      <circle
        cx="40"
        cy="40"
        r={r}
        fill="none"
        stroke={pct >= 1 ? "#fbbf24" : "white"}
        strokeWidth="8"
        strokeLinecap="round"
        strokeDasharray={c}
        strokeDashoffset={c * (1 - pct)}
        className="transition-all duration-700"
      />
    </svg>
  );
}

export function TodayPlan({ user }: { user: User }) {
  const [goal, setGoal] = useStoredState<number>("dailyGoal", 50, isGoal);
  const hello = useSyncExternalStore(noop, greeting, () => "স্বাগতম");

  const tasks = sessionSteps(user);
  const needed = tasks.filter((t) => !t.bonus);
  const doneCount = needed.filter((t) => t.done).length;
  const current = currentStep(tasks);
  const allDone = !current;
  // From the step to do now on; near the end of the list, its last ones.
  const from = Math.max(0, Math.min(current ? tasks.indexOf(current) : tasks.length, tasks.length - SHOWN));
  const shown = tasks.slice(from, from + SHOWN);
  const minutesLeft = needed.filter((t) => !t.done).reduce((m, t) => m + t.minutes, 0);
  const { streak, activeToday } = user.stats;
  const xpToday = user.stats.today?.xp ?? 0;
  const reached = xpToday >= goal;

  return (
    <section className="hero" aria-label="আজকের প্ল্যান">
      <div className="relative grid gap-6 lg:grid-cols-[1fr_1.3fr] lg:items-center">
        <div className="min-w-0 animate-rise">
          <p className="text-white/80">{hello},</p>
          <h1 className="text-3xl font-bold sm:text-4xl">{user.name} 👋</h1>
          <p className="bn mt-2 text-white/85">
            {streak > 0
              ? activeToday
                ? `🔥 ${bn(streak)} দিনের streak — আজও পড়েছেন, চমৎকার!`
                : `🔥 ${bn(streak)} দিনের streak — আজ একটু পড়লেই ${bn(streak + 1)} হবে।`
              : "আজ একটু পড়লেই নতুন streak শুরু হবে 🔥"}
          </p>

          <div className="mt-5 flex items-center gap-4">
            <div className="relative">
              <GoalRing xp={xpToday} goal={goal} />
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-xl font-bold">{bn(xpToday)}</span>
                <span className="text-[11px] text-white/80">/ {bn(goal)} XP</span>
              </div>
            </div>
            <div>
              <p className="font-semibold">{reached ? "🎉 আজকের লক্ষ্য পূরণ!" : "আজকের লক্ষ্য"}</p>
              <p className="bn text-sm text-white/80">
                {reached ? "যা করবেন সব বোনাস।" : `আর ${bn(goal - xpToday)} XP বাকি`}
              </p>
              <div className="mt-2 inline-flex rounded-lg bg-white/15 p-0.5 text-xs" role="group" aria-label="রোজের লক্ষ্য">
                {GOALS.map((g) => (
                  <button
                    key={g}
                    type="button"
                    onClick={() => setGoal(g)}
                    aria-pressed={goal === g}
                    className={`rounded-md px-2 py-1 font-semibold ${goal === g ? "bg-white text-brand-dark" : "text-white/85 hover:text-white"}`}
                  >
                    {bn(g)}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <Link
            href="/session"
            className="mt-6 inline-flex items-center gap-3 rounded-xl bg-white px-5 py-3 font-bold text-brand shadow-lg transition hover:-translate-y-0.5"
          >
            <span className="text-2xl" aria-hidden>
              {allDone ? "🏆" : "▶"}
            </span>
            <span>
              <span className="block text-lg leading-tight">{allDone ? "আজকের সেশন শেষ!" : doneCount ? "সেশন চালিয়ে যান" : "আজকের সেশন শুরু করুন"}</span>
              <span className="bn block text-sm font-normal text-muted">
                {allDone ? "চাইলে বোনাস কাজ করুন" : `এক এক করে সব ধাপ · প্রায় ${bn(minutesLeft)} মিনিট`}
              </span>
            </span>
          </Link>
        </div>

        <div className="min-w-0 rounded-2xl bg-white p-3 text-ink shadow-sm sm:p-5">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold">
              📋 আজকের প্ল্যান
              {user.path.chapter ? <span className="ml-1.5 text-base font-normal text-muted">অধ্যায় {bn(user.path.chapter)}</span> : null}
            </h2>
            <span className={`chip ${allDone ? "bg-good-soft text-good" : "bg-brand-soft text-brand"}`}>
              {bn(doneCount)}/{bn(needed.length)} হয়েছে
            </span>
          </div>
          <ul className="mt-3 space-y-2">
            {shown.map((t) => (
              <li key={t.id}>
                <Link
                  href={t.href}
                  className={`group flex items-center gap-3 rounded-xl border p-3 transition ${
                    t.done ? "border-good/30 bg-good-soft/60" : "border-line hover:border-brand hover:bg-brand-soft/40"
                  }`}
                >
                  <span
                    className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-lg ${t.done ? "bg-good text-white" : "bg-paper"}`}
                    aria-hidden
                  >
                    {t.done ? "✓" : t.icon}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className={`block truncate font-semibold ${t.done ? "text-good" : ""}`}>
                      {t.title}
                      {t.bonus && !t.done ? <span className="chip ml-1.5 bg-violet-soft text-xs text-violet">বোনাস</span> : null}
                    </span>
                    <span className="bn block truncate text-sm text-muted">{t.sub}</span>
                    {t.progress && !t.done ? (
                      <span className="mt-1.5 block h-1.5 overflow-hidden rounded-full bg-paper">
                        <span className="block h-full rounded-full bg-brand" style={{ width: `${Math.round(t.progress * 100)}%` }} />
                      </span>
                    ) : null}
                  </span>
                  <span className="text-muted transition group-hover:translate-x-0.5 group-hover:text-brand" aria-hidden>
                    →
                  </span>
                </Link>
              </li>
            ))}
          </ul>
          {shown.length < tasks.length ? (
            <Link href="/session" className="mt-3 block text-center text-sm font-semibold text-brand hover:underline">
              সব ধাপ দেখুন ({bn(tasks.length)}) →
            </Link>
          ) : null}
          {allDone ? (
            <p className="bn mt-3 rounded-xl bg-good-soft p-3 text-center font-semibold text-good">
              🏆 আজকের সব কাজ শেষ! কাল আবার দেখা হবে।
            </p>
          ) : null}
        </div>
      </div>
    </section>
  );
}

const isTrue = (v: unknown): v is boolean => v === true;

const HOW = [
  ["▶", "রোজ “আজকের সেশন”", "হোমের একটা বোতাম, প্রায় ১ ঘণ্টা"],
  ["📖", "একটার পর একটা অধ্যায়", "grammar, শব্দ, উচ্চারণ, গল্প ও কথোপকথন, শেষে টেস্ট"],
  ["🔁", "রিভিশন + কথা বলা", "পুরনো শব্দ, আর AI-এর সাথে মুখে অনুশীলন"],
  ["🏁", "লেভেল-আপ টেস্ট", "প্রতি লেভেল শেষে, তারপর পরের লেভেল"],
];

/** First steps for a brand-new learner: where to start and how the course works. */
function Welcome({ user, onClose }: { user: User; onClose: () => void }) {
  const { goToChapter } = useLearner();
  const router = useRouter();
  const levels = useLevels();
  const [problem, setProblem] = useState<string | null>(null);
  // A1 begins here; the learner's daily lessons go on from the chapter they pick.
  const a1 = levels?.[1]?.chapters[0].n;
  const startAt = (n: number) => {
    goToChapter(n).then(
      () => router.push(`/chapter/${n}`),
      (e: unknown) => setProblem(e instanceof Error ? e.message : "হয়নি, আবার চেষ্টা করুন")
    );
  };
  const starts = [
    { icon: "🌱", title: "একদম নতুন", sub: "বর্ণমালা, উচ্চারণ, সংখ্যা: একেবারে গোড়া থেকে", cta: "অধ্যায় ১ থেকে শুরু", go: () => startAt(1) },
    {
      icon: "📘",
      title: "একটু-আধটু পারি",
      sub: "পড়তে পারি, সহজ বাক্য বুঝি, বলতে আটকে যাই",
      cta: a1 ? `অধ্যায় ${bn(a1)} (A1) থেকে শুরু` : "A1 থেকে শুরু",
      go: () => (a1 ? startAt(a1) : router.push("/levels#level-1")),
    },
    { icon: "🧭", title: "নিশ্চিত না", sub: "৫–৮ মিনিটের টেস্ট বলে দেবে কোন অধ্যায় থেকে শুরু", cta: "লেভেল টেস্ট দিন", go: () => router.push("/level-test") },
  ];
  return (
    <section className="card animate-rise border-brand/30" aria-label="কোথা থেকে শুরু করবেন">
      <div className="flex items-start gap-3">
        <div className="min-w-0 flex-1">
          <p className="eyebrow">প্রথম দিন</p>
          <h2 className="mt-1 text-2xl font-bold">স্বাগতম, {user.name}! কোথা থেকে শুরু করবেন?</h2>
          <p className="bn mt-1 text-muted">নিজের অবস্থা বুঝে একটা বেছে নিন। পরে যেকোনো সময় বদলাতে পারবেন।</p>
        </div>
        <button type="button" onClick={onClose} className="shrink-0 rounded-lg px-2 py-1 text-sm text-muted hover:bg-paper hover:text-ink">
          পরে দেখবো ✕
        </button>
      </div>
      <div className="mt-4 grid gap-3 sm:grid-cols-3">
        {starts.map((s) => (
          <button
            key={s.title}
            type="button"
            onClick={s.go}
            className="group flex flex-col rounded-2xl border border-line p-4 text-left transition hover:-translate-y-0.5 hover:border-brand hover:shadow-md"
          >
            <span className="text-3xl" aria-hidden>
              {s.icon}
            </span>
            <span className="mt-2 text-lg font-bold">{s.title}</span>
            <span className="bn mt-0.5 flex-1 text-sm text-muted">{s.sub}</span>
            <span className="mt-3 font-semibold text-brand group-hover:underline">{s.cta} →</span>
          </button>
        ))}
      </div>
      {problem ? <p className="mt-3 text-bad">{problem}</p> : null}
      <div className="mt-5 rounded-2xl bg-paper p-4">
        <p className="font-semibold">কীভাবে চলবে</p>
        <ol className="mt-2 grid gap-3 sm:grid-cols-4">
          {HOW.map(([icon, title, sub], i) => (
            <li key={title} className="flex gap-2">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white text-sm" aria-hidden>
                {icon}
              </span>
              <span className="min-w-0">
                <span className="block text-sm font-semibold">
                  {bn(i + 1)}. {title}
                </span>
                <span className="bn block text-xs text-muted">{sub}</span>
              </span>
            </li>
          ))}
        </ol>
        <p className="bn mt-3 text-xs text-muted">
          পুরো নিয়ম এক পাতায়:{" "}
          <Link href="/guide" className="font-semibold text-brand underline">
            ❓ গাইড
          </Link>
          । টিপস: উপরের <b>অ</b> বোতাম দিয়ে লেখা বড় করতে পারবেন, আর Ctrl+K বা 🔍 দিয়ে যেকোনো কিছু খুঁজতে পারবেন।
        </p>
      </div>
    </section>
  );
}

/** A learner who hasn't started anything yet. */
const isNewLearner = (u: User) => u.placement == null && u.testLevel == null && u.startChapter === 1 && Object.keys(u.progress).length === 0 && u.stats.xp < 30;

/**
 * The top of the home page: today's plan for a learner with a profile (with
 * first steps for a brand-new one), the welcome hero for everyone else, and
 * a placeholder while we find out.
 */
export function HomeTop({ hero }: { hero: React.ReactNode }) {
  const { user, loading } = useLearner();
  const [welcomed, setWelcomed] = useStoredState<boolean>("welcomed", false, isTrue);
  if (loading) return <div className="h-[420px] animate-pulse rounded-2xl bg-brand-soft" aria-busy="true" />;
  if (!user) return <>{hero}</>;
  return (
    <div className="space-y-6">
      {!welcomed && isNewLearner(user) ? <Welcome user={user} onClose={() => setWelcomed(true)} /> : null}
      <TodayPlan user={user} />
    </div>
  );
}

/** Shows its content only to visitors without a profile (the sales pitch). */
export function GuestOnly({ children }: { children: React.ReactNode }) {
  const { user, loading } = useLearner();
  return loading || user ? null : <>{children}</>;
}
