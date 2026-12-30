"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useSyncExternalStore } from "react";
import { bnNum as bn } from "@/lib/bn";
import { celebrateOnce } from "@/lib/celebrate";
import { currentStep, sessionSteps, stepPath } from "@/lib/session";
import { useStoredState } from "@/lib/useStoredState";
import { Bar } from "./Bar";
import { Icon } from "./Icon";
import { useLearner } from "./LearnerProvider";
import { MorePractice, useTodayPlan } from "./MorePractice";
import { NeedProfile } from "./NeedProfile";
import { StepRow } from "./StepRow";

// "Today's session": the day's steps in order. The session page lists them;
// while a session is on, a small bar on every page says which step is next
// and takes the learner there.

type SessionState = { date: string; startedAt: number };
const isSession = (v: unknown): v is SessionState | null =>
  v === null || (typeof v === "object" && typeof (v as SessionState).date === "string" && typeof (v as SessionState).startedAt === "number");

const noop = () => () => {};
const todayString = () => new Date().toDateString();

function useSession() {
  const [session, setSession, clearSession] = useStoredState<SessionState | null>("session", null, isSession);
  const today = useSyncExternalStore(noop, todayString, () => "");
  const active = !!session && session.date === today;
  return { session: active ? session : null, start: () => setSession({ date: todayString(), startedAt: Date.now() }), stop: clearSession };
}

export function SessionPage() {
  const { user, loading } = useLearner();
  const { session, start, stop } = useSession();
  const plan = useTodayPlan(user?.id);

  const steps = user ? sessionSteps(user) : [];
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

  if (loading) return <div className="mx-auto h-96 max-w-3xl animate-pulse rounded-2xl bg-paper" aria-busy="true" />;
  if (!user) return <NeedProfile why="নাম থাকলে সাইট মনে রাখে আপনি কোন অধ্যায়ে আছেন আর আজ কী কী করলেন, তারপর দিনের কাজ সাজিয়ে দেয়।" />;

  // The chapter of today's lessons; the learner may have finished it just now.
  const chapter = user.path.today[0]?.chapter ?? user.path.chapter;

  return (
    <div data-l={user.path.level ?? 6} className="mx-auto max-w-3xl">
      <header>
        {chapter ? (
          <Link href={`/chapter/${chapter}`} className="flag hover:brightness-95">
            Chapter {chapter}
          </Link>
        ) : null}
        <h1 className="page-title mt-2">
          <span className="mark">{allDone ? "আজকের সব ধাপ শেষ" : "আজকের সেশন"}</span>
        </h1>
        <p className="mt-3 text-lg">
          {allDone
            ? "রোজ এভাবে করলে কয়েক মাসেই তফাতটা নিজে টের পাবেন। সময় থাকলে নিচের বাড়তি কাজটাও করতে পারেন।"
            : plan?.risk === "high" && plan.gap && !done
              ? `${bn(plan.gap)} দিন পরে ফিরেছেন, ভালো লাগল। আজ সব করতে হবে না, প্রথম দুটো ধাপই যথেষ্ট। কাল আবার পুরোটা।`
              : `একটার পর একটা করুন, বাকি প্রায় ${bn(minutesLeft)} মিনিট। একবারে না হলে ভাগ করে নিন, যেটুকু হলো সেটুকু থাকবে।`}
        </p>
        <div className="mt-4 flex items-center gap-3">
          <Bar value={done / Math.max(1, needed.length)} label="আজকের ধাপ" className="h-4 flex-1" fill={allDone ? "bg-good" : "bg-flag"} />
          <b>
            {bn(done)}/{bn(needed.length)}
          </b>
        </div>
      </header>

      <ol className="mt-6 border-t-[1.5px] border-line">
        {steps.map((s, i) => (
          <StepRow key={s.id} s={s} n={i + 1} now={current?.id === s.id} onGo={() => !session && start()} />
        ))}
      </ol>
      {allDone ? <MoreToday /> : null}

      <MorePractice plan={plan} />

      <section className="mt-10 rounded-2xl bg-paper p-5">
        <h2 className="text-lg">কেন এই ক্রমে?</h2>
        <p className="mt-1">
          আগের শব্দ মনে করলে মাথা তৈরি হয়, তারপর নতুন পাঠ। ক্লাসে সেই নিয়ম মুখে আসে, আর শেষে বন্ধুর সাথে কথায় সবটা কাজে লাগে। একই জিনিস অনেকক্ষণ না পড়ে কয়েক রকম মিশিয়ে পড়লে বেশি মনে থাকে।
        </p>
        {session ? (
          <button type="button" onClick={stop} className="mt-3 text-sm font-bold text-muted underline underline-offset-4 hover:text-ink">
            নিচের সেশনের বারটা বন্ধ করুন
          </button>
        ) : null}
      </section>
    </div>
  );
}

/** For a learner who has done the day's steps and wants to go on. */
function MoreToday() {
  const { user } = useLearner();
  if (!user || user.path.level === null) return null;
  const { chapter, level } = user.path;
  return (
    <Link href={chapter ? `/chapter/${chapter}` : `/levels/${level}`} className="btn-primary mt-5">
      {chapter ? `আরও পড়ুন: অধ্যায় ${bn(chapter)}` : "লেভেল-আপ টেস্ট দিন"}
      <Icon name="arrow-right" />
    </Link>
  );
}

/** A small bar on every page during today's session: progress and the next step. */
export function SessionBar() {
  const pathname = usePathname();
  const { user } = useLearner();
  const { session, stop } = useSession();
  if (!session || !user || pathname === "/" || pathname === "/session") return null;

  const steps = sessionSteps(user);
  const needed = steps.filter((s) => !s.bonus);
  const done = needed.filter((s) => s.done).length;
  const current = currentStep(steps);
  const here = current && pathname === stepPath(current);
  // The step is a part of this page: still show the way to it.
  const partOfPage = here && current.href.includes("#");
  const button = "inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-white px-3 pt-1 pb-1.5 text-sm font-bold text-ink hover:bg-sun";

  return (
    <div className="fixed inset-x-2 bottom-[4.6rem] z-40 mx-auto flex max-w-xl animate-rise items-center gap-3 rounded-xl bg-ink py-2 pr-2 pl-4 text-white lg:bottom-4 print:hidden">
      <Link href="/session" className="shrink-0 font-bold" title="আজকের সেশন">
        {bn(done)}/{bn(needed.length)}
      </Link>
      <span className="min-w-0 flex-1 truncate text-sm">{!current ? "আজকের সেশন শেষ" : here ? `এখন: ${current.title}` : `এরপর: ${current.title}`}</span>
      {current && (!here || partOfPage) ? (
        <Link href={current.href} className={button}>
          {here ? "এখানে" : "চলুন"}
          <Icon name={here ? "down" : "arrow-right"} className="size-4" />
        </Link>
      ) : !current ? (
        <Link href="/session" className={button}>
          দেখুন
        </Link>
      ) : null}
      <button type="button" onClick={stop} aria-label="সেশনের বার বন্ধ করুন" className="grid size-8 shrink-0 place-items-center rounded-lg text-white/70 hover:text-white">
        <Icon name="close" className="size-4" />
      </button>
    </div>
  );
}
