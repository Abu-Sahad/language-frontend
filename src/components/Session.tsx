"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState, useSyncExternalStore } from "react";
import { getPlan } from "@/lib/api";
import { celebrateOnce } from "@/lib/celebrate";
import { sessionDay, sessionSteps, stepPath, type SessionStep } from "@/lib/session";
import type { DaySummary } from "@/lib/types";
import { useStoredState } from "@/lib/useStoredState";
import { useLearner } from "./LearnerProvider";
import { TodayMLPlan } from "./TodayMLPlan";

// "Today's session": one button that walks the learner through the day's
// steps in order. The session page lists them; while a session is on, a
// small bar on every page says which step is next and takes them there.

type SessionState = { date: string; startedAt: number };
const isSession = (v: unknown): v is SessionState | null =>
  v === null || (typeof v === "object" && typeof (v as SessionState).date === "string" && typeof (v as SessionState).startedAt === "number");

const bn = (n: number) => n.toLocaleString("bn-BD");
const noop = () => () => {};
const todayString = () => new Date().toDateString();

let planDays: Promise<DaySummary[]> | null = null;
const loadDays = () => (planDays ??= getPlan().then((p) => p.days).catch(() => ((planDays = null), [])));

function useSession() {
  const [session, setSession, clearSession] = useStoredState<SessionState | null>("session", null, isSession);
  const today = useSyncExternalStore(noop, todayString, () => "");
  const active = !!session && session.date === today;
  return { session: active ? session : null, start: () => setSession({ date: todayString(), startedAt: Date.now() }), stop: clearSession };
}

function useDayTitle(day: number | null) {
  const [days, setDays] = useState<DaySummary[] | null>(null);
  useEffect(() => {
    let alive = true;
    void loadDays().then((d) => alive && setDays(d));
    return () => {
      alive = false;
    };
  }, []);
  return day ? days?.find((d) => d.day === day)?.titleBn : undefined;
}

/** The step to do now: the first unfinished main step, then the bonus. */
const currentStep = (steps: SessionStep[]) => steps.find((s) => !s.done && !s.bonus) ?? null;

export function SessionPage() {
  const { user, loading } = useLearner();
  const { session, start, stop } = useSession();
  const day = user ? sessionDay(user).day : null;
  const dayTitle = useDayTitle(day);

  const steps = user ? sessionSteps(user, dayTitle) : [];
  const needed = steps.filter((s) => !s.bonus);
  const done = needed.filter((s) => s.done).length;
  const current = currentStep(steps);
  const allDone = !!user && !current;
  const minutesLeft = needed.filter((s) => !s.done).reduce((m, s) => m + s.minutes, 0);

  useEffect(() => {
    if (!allDone || !session) return;
    const t = setTimeout(() => celebrateOnce("session"), 400);
    return () => clearTimeout(t);
  }, [allDone, session]);

  if (loading) return <div className="card h-64 animate-pulse" aria-busy="true" />;
  if (!user) {
    return (
      <div className="card">
        <p className="text-lg font-semibold">আজকের সেশনের জন্য আগে প্রোফাইল খুলুন</p>
        <p className="bn mt-1 text-muted">প্রোফাইল থাকলে সাইট মনে রাখবে আপনি কোন দিনে আছেন আর আজ কী কী করেছেন।</p>
        <Link href="/" className="btn-primary mt-4">
          হোম পাতায় নাম দিয়ে শুরু করুন
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <header className="hero">
        <p className="eyebrow">▶ আজকের সেশন · Day {bn(day ?? 1)}</p>
        <h1 className="page-title mt-2">{allDone ? "আজকের সব ধাপ শেষ! 🏆" : "কী করবেন ভাবতে হবে না, শুধু একটার পর একটা"}</h1>
        <p className="bn mt-2 text-white/90">
          {allDone
            ? "চমৎকার! রোজ এভাবে করলে কয়েক মাসেই আত্মবিশ্বাসের সাথে ইংরেজি বলতে পারবেন। চাইলে বোনাস কাজটাও করুন।"
            : `রিভিশন, শিক্ষকের ক্লাস, দিনের পাঠ, তারপর কথা বলা। বাকি আছে প্রায় ${bn(minutesLeft)} মিনিট। প্রতিটা ধাপ শেষ হলে নিচে ✓ পড়বে, আর উপরের বার থেকে পরের ধাপে যাবেন।`}
        </p>
        <div className="mt-4 h-2.5 overflow-hidden rounded-full bg-white/20">
          <div className="h-full rounded-full bg-[#ffd66b] transition-all duration-700" style={{ width: `${(done / Math.max(1, needed.length)) * 100}%` }} />
        </div>
        <p className="mt-1 text-sm text-white/80">
          {bn(done)}/{bn(needed.length)} ধাপ হয়েছে
        </p>
      </header>

      <ol className="space-y-3">
        {steps.map((s, i) => {
          const now = current?.id === s.id;
          return (
            <li key={s.id}>
              <div
                className={`card flex items-center gap-4 transition ${now ? "border-brand ring-2 ring-brand/30" : s.done ? "border-good/30 bg-good-soft/40" : ""}`}
              >
                <span
                  className={`grid h-11 w-11 shrink-0 place-items-center rounded-full text-lg font-bold ${
                    s.done ? "bg-good text-white" : now ? "bg-brand text-white" : "bg-paper text-muted"
                  }`}
                  aria-hidden
                >
                  {s.done ? "✓" : bn(i + 1)}
                </span>
                <span className="min-w-0 flex-1">
                  <span className={`block font-bold ${s.done ? "text-good" : ""}`}>
                    <span aria-hidden>{s.icon}</span> {s.title}
                    {s.bonus ? <span className="chip ml-1.5 bg-violet-soft text-xs text-violet">বোনাস</span> : null}
                  </span>
                  <span className="bn block text-sm text-muted">
                    {s.sub} · ~{bn(s.minutes)} মিনিট
                  </span>
                  {s.progress && !s.done ? (
                    <span className="mt-1.5 block h-1.5 overflow-hidden rounded-full bg-paper">
                      <span className="block h-full rounded-full bg-brand" style={{ width: `${Math.round(s.progress * 100)}%` }} />
                    </span>
                  ) : null}
                </span>
                {now || (allDone && s.bonus && !s.done) ? (
                  <Link href={s.href} onClick={() => !session && start()} className="btn-primary shrink-0">
                    {done || session ? "চলুন →" : "শুরু →"}
                  </Link>
                ) : (
                  <Link href={s.href} className="shrink-0 text-sm text-muted hover:text-brand">
                    {s.done ? "আবার" : "খুলুন"}
                  </Link>
                )}
              </div>
            </li>
          );
        })}
      </ol>

      <TodayMLPlan userId={user.id} />

      <div className="card bn text-sm text-muted">
        <p className="font-semibold text-ink">কেন এই ক্রমে?</p>
        <p className="mt-1">
          রিভিশনে মাথা গরম হয় → ক্লাসে নতুন নিয়ম শেখেন → দিনের পাঠে শব্দ আর অনুশীলন → পুরনো ভুল ঠিক করেন → শেষে বন্ধুর সাথে কথায় সব কাজে লাগান।
          শেখা জিনিস মুখে ব্যবহার করলেই সেটা স্থায়ী হয়।
        </p>
        {session ? (
          <button type="button" onClick={stop} className="mt-3 text-sm text-bad hover:underline">
            সেশনের বার বন্ধ করুন
          </button>
        ) : null}
      </div>
    </div>
  );
}

/** A small bar on every page during today's session: progress and the next step. */
export function SessionBar() {
  const pathname = usePathname();
  const { user } = useLearner();
  const { session, stop } = useSession();
  const day = user ? sessionDay(user).day : null;
  const dayTitle = useDayTitle(session ? day : null);
  if (!session || !user || pathname === "/" || pathname === "/session") return null;

  const steps = sessionSteps(user, dayTitle);
  const needed = steps.filter((s) => !s.bonus);
  const done = needed.filter((s) => s.done).length;
  const current = currentStep(steps);
  const here = current && pathname.startsWith(stepPath(current));

  return (
    <div className="fixed inset-x-2 bottom-[4.5rem] z-40 mx-auto flex max-w-xl animate-rise items-center gap-2 rounded-2xl border border-line bg-white/95 p-2 pl-3 shadow-lg backdrop-blur md:bottom-4 print:hidden">
      <Link href="/session" className="flex shrink-0 items-center gap-1.5 text-sm font-bold text-brand" title="আজকের সেশন">
        <span aria-hidden>▶</span>
        {bn(done)}/{bn(needed.length)}
      </Link>
      <span className="bn min-w-0 flex-1 truncate text-sm">
        {!current ? (
          <b className="text-good">🏆 আজকের সেশন শেষ!</b>
        ) : here ? (
          <>
            এখন: <b>{current.title}</b>
            <span className="text-muted"> · শেষ হলে পরের ধাপ এখানে আসবে</span>
          </>
        ) : (
          <>
            পরের ধাপ: <b>{current.title}</b>
          </>
        )}
      </span>
      {current && !here ? (
        <Link href={current.href} className="btn-primary shrink-0 px-3 py-1.5 text-sm">
          চলুন →
        </Link>
      ) : !current ? (
        <Link href="/session" className="btn-ghost shrink-0 px-3 py-1.5 text-sm">
          দেখুন
        </Link>
      ) : null}
      <button type="button" onClick={stop} aria-label="সেশনের বার বন্ধ করুন" className="grid h-7 w-7 shrink-0 place-items-center rounded-full text-muted hover:bg-paper hover:text-ink">
        ×
      </button>
    </div>
  );
}
