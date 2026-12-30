"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useSyncExternalStore } from "react";
import { bnNum as bn } from "@/lib/bn";
import { chapterPassed, chapterProgress, currentChapter, currentLevel, nextPage } from "@/lib/levelProgress";
import { currentStep, sessionSteps, type SessionStep } from "@/lib/session";
import type { User } from "@/lib/types";
import { useStoredState } from "@/lib/useStoredState";
import { Bar } from "../Bar";
import { Choices } from "../Controls";
import { useLevels } from "../CourseProvider";
import { Garland } from "../Garland";
import { Icon, type IconName } from "../Icon";
import { Hero } from "../journey/Hero";
import { useLearner } from "../LearnerProvider";
import { Spread } from "../lesson/Shell";
import { StepRow } from "../StepRow";

const noop = () => () => {};
function greeting() {
  const h = new Date().getHours();
  return h < 5 ? "শুভ রাত্রি" : h < 12 ? "শুভ সকাল" : h < 16 ? "শুভ দুপুর" : h < 19 ? "শুভ বিকেল" : "শুভ সন্ধ্যা";
}

/** Nothing begun yet: the first thing to do is to choose where to begin. */
const isNew = (u: User) => u.placement == null && u.testLevel == null && u.startChapter === 1 && Object.keys(u.progress).length === 0 && u.stats.xp < 30;

/** The first page for someone with a profile: on from where they stopped, and what today holds. */
export function LearnerHome({ user }: { user: User }) {
  const [welcomed, setWelcomed] = useStoredState<boolean>("welcomed", false, (v): v is boolean => v === true);
  const first = !welcomed && isNew(user);
  return (
    <div data-l={user.path.level ?? 6}>
      {first ? <FirstChoice user={user} onDone={() => setWelcomed(true)} /> : <GoOn user={user} />}
      <Spread long left={
          <>
            <Today user={user} />
            <Habit user={user} />
          </>
        } right={<Aside user={user} />} />
    </div>
  );
}

/** The learner's chapter as a painted plate, with one button: what to do now. It is the same as the first of today's steps. */
function GoOn({ user }: { user: User }) {
  const levels = useLevels();
  const hello = useSyncExternalStore(noop, greeting, () => "স্বাগতম");
  const level = currentLevel(user, levels);
  const chapter = currentChapter(user, levels);
  const next = chapter ? nextPage(user, levels, chapter.n) : null;
  const { done, total } = chapter ? chapterProgress(user, chapter) : { done: 0, total: 0 };

  const title = chapter ? chapter.titleBn : level ? `${level.code}-এর সব অধ্যায় শেষ` : "পুরো কোর্স শেষ";
  // The day's next step; when the day is done, on in the book.
  const step = currentStep(sessionSteps(user));
  const button = step
    ? { href: step.href, label: step.title, kicker: "এখন করুন" }
    : next
      ? { href: next.href, label: next.kind === "grammar" ? next.label : next.labelBn, kicker: "আজকের কাজ শেষ, চাইলে আরও" }
      : level
        ? { href: `/levels/${level.id}`, label: `${level.code} লেভেল-আপ টেস্ট দিন`, kicker: "সব অধ্যায় শেষ" }
        : { href: "/partner", label: "আজ দশ মিনিট কথা বলুন", kicker: "রোজ একটু" };

  return (
    <Hero n={chapter?.n ?? level?.chapters.at(-1)?.n ?? 50} level={level?.id ?? 6}>
      <p className="font-bold">
        {hello}, {user.name}
      </p>
      <h1 className="mt-2 max-w-3xl text-[2.25rem] leading-[1.15] sm:text-[3.25rem]">{title}</h1>
      <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-4">
        <Link href={button.href} className="btn-primary max-w-full gap-4 px-6 pt-2.5 pb-3 text-left text-xl">
          <span className="min-w-0">
            <span className="block text-sm font-normal text-white/85">{button.kicker}</span>
            {button.label}
          </span>
          <Icon name="arrow-right" className="size-6" />
        </Link>
        {chapter ? (
          <Link href={`/chapter/${chapter.n}`} className="font-bold underline decoration-ink/40 decoration-[1.5px] underline-offset-4 hover:decoration-ink">
            Chapter {chapter.n}
            {chapterPassed(user, chapter.n) ? "" : done ? `, ${bn(total)}টা পাঠের ${bn(done)}টা শেষ` : `, ${bn(total)}টা পাঠ`}
          </Link>
        ) : null}
      </div>
    </Hero>
  );
}

const STARTS: { icon: IconName; title: string; sub: string; cta: string; to: "one" | "a1" | "test" }[] = [
  { icon: "words", title: "একদম নতুন", sub: "ইংরেজি অক্ষর থেকেই শুরু করতে চাই।", cta: "Chapter 1", to: "one" },
  { icon: "pencil", title: "একটু পারি", sub: "পড়তে পারি, সহজ বাক্য বুঝি, কিন্তু বলতে গেলে আটকে যাই।", cta: "A1 থেকে", to: "a1" },
  { icon: "target", title: "ঠিক জানি না", sub: "৫–৮ মিনিটের একটা টেস্ট বলে দেবে কোন অধ্যায় থেকে শুরু।", cta: "টেস্ট দিন", to: "test" },
];

function FirstChoice({ user, onDone }: { user: User; onDone: () => void }) {
  const { goToChapter } = useLearner();
  const router = useRouter();
  const levels = useLevels();
  const [problem, setProblem] = useState<string | null>(null);
  const a1 = levels[1]?.chapters[0].n ?? 1;

  function go(to: (typeof STARTS)[number]["to"]) {
    if (to === "test") return router.push("/level-test");
    const n = to === "one" ? 1 : a1;
    goToChapter(n).then(
      () => {
        onDone();
        router.push(`/chapter/${n}`);
      },
      (e: unknown) => setProblem(e instanceof Error ? e.message : "হয়নি, আবার চেষ্টা করুন।")
    );
  }

  return (
    <header className="plate sky overflow-hidden px-4 pt-11 pb-8 sm:px-7 sm:pt-14 sm:pb-10">
      <span className="fringe" aria-hidden />
      <div className="flex items-start justify-between gap-4">
        <h1 className="text-[2.25rem] leading-[1.15] sm:text-[3.25rem]">{user.name}, কোথা থেকে শুরু করবেন?</h1>
        <button type="button" onClick={onDone} className="shrink-0 pt-2 text-sm font-bold underline underline-offset-4">
          পরে ঠিক করব
        </button>
      </div>
      <p className="mt-2 text-lg">যেটাই বাছুন, পরে যেকোনো দিন বদলানো যাবে।</p>
      <div className="stagger mt-6 grid gap-4 md:grid-cols-3">
        {STARTS.map((s) => (
          <button key={s.title} type="button" onClick={() => go(s.to)} className="key group flex flex-col rounded-2xl bg-white p-5 text-left">
            <span className="flex items-center gap-2.5 text-xl font-bold">
              <Icon name={s.icon} className="size-6" />
              {s.title}
            </span>
            <span className="mt-1 mb-4 flex-1">{s.sub}</span>
            <span className="flex items-center gap-2 font-bold text-brand">
              {s.cta}
              <Icon name="arrow-right" className="size-5 transition group-hover:translate-x-1" />
            </span>
          </button>
        ))}
      </div>
      {problem ? <p className="mt-3 font-bold text-bad">{problem}</p> : null}
    </header>
  );
}

/** How many of today's steps are shown before the rest is folded away. */
const FIRST = 3;

/** Today's steps in order: the next three, so that the day never looks like too much; the others on request. */
function Today({ user }: { user: User }) {
  const steps = sessionSteps(user);
  const needed = steps.filter((s) => !s.bonus);
  const left = needed.filter((s) => !s.done);
  const current = currentStep(steps);
  const from = current ? steps.indexOf(current) : 0;
  const near = current ? steps.slice(from).filter((s) => !s.done).slice(0, FIRST) : [];
  const rest = steps.filter((s) => !near.includes(s));
  const row = (s: SessionStep) => <StepRow key={s.id} s={s} n={steps.indexOf(s) + 1} now={s === current} />;
  return (
    <section aria-labelledby="today">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4">
        <h2 id="today" className="text-2xl">
          আজকের কাজ
        </h2>
        <p className="font-bold">{left.length ? `বাকি প্রায় ${bn(left.reduce((m, s) => m + s.minutes, 0))} মিনিট` : "আজকের সব শেষ"}</p>
      </div>
      <Bar value={(needed.length - left.length) / Math.max(1, needed.length)} label="আজকের কাজ" fill={left.length ? "bg-flag" : "bg-good"} className="mt-3 h-3" />
      <ol className="stagger mt-3">{near.map(row)}</ol>
      {rest.length ? (
        <details className="group/more mt-1" open={!near.length}>
          <summary className="flex w-fit list-none items-center gap-1.5 rounded-lg py-2 font-bold text-brand">
            <Icon name="down" className="size-5 transition group-open/more:rotate-180" />
            <span className="group-open/more:hidden">আজকের বাকি {bn(rest.length)}টা দেখুন</span>
            <span className="hidden group-open/more:inline">ভাঁজ করুন</span>
          </summary>
          <ol className="mt-1">{rest.map(row)}</ol>
        </details>
      ) : null}
      <p className="mt-4 text-muted">সবগুলো একবারে না হলেও চলবে, যেটুকু হলো সেটুকু থাকবে।</p>
    </section>
  );
}

const GOALS = [30, 50, 100] as const;
const isGoal = (v: unknown): v is number => GOALS.includes(v as (typeof GOALS)[number]);

/** How the days go: days in a row, and today's points against the aim the learner chose. */
function Habit({ user }: { user: User }) {
  const [goal, setGoal] = useStoredState<number>("dailyGoal", 50, isGoal);
  const { streak, activeToday, today } = user.stats;
  const xp = today?.xp ?? 0;
  return (
    <div className="mt-9 grid gap-x-10 gap-y-7 border-t-[1.5px] border-line pt-7 sm:grid-cols-[auto_minmax(0,1fr)]">
      <section aria-label="পরপর কতদিন">
        <p className="flex items-end gap-3">
          <span className="text-6xl leading-none font-extrabold">{bn(streak)}</span>
          <span className="pb-0.5 leading-snug font-bold">
            দিন পরপর
            <br />
            পড়েছেন
          </span>
          <Icon name="flame" className={`mb-1 ml-2 size-10 ${activeToday ? "text-accent" : "text-muted/50"}`} />
        </p>
        <p className="mt-2 text-sm">{activeToday ? "আজকেরটা হয়ে গেছে।" : streak ? `আজ একটু পড়লেই ${bn(streak + 1)} হবে।` : "আজ একটু পড়লেই গোনা শুরু।"}</p>
      </section>
      <section aria-labelledby="goal">
        <h2 id="goal" className="flex items-baseline justify-between text-lg">
          আজকের লক্ষ্য
          <span>
            {bn(xp)}/{bn(goal)} XP
          </span>
        </h2>
        <Bar value={xp / goal} label="আজকের XP" fill={xp >= goal ? "bg-good" : "bg-flag"} className="mt-2 h-4" />
        <div className="mt-3 flex items-center justify-between gap-3">
          <span className="text-sm">{xp >= goal ? "পূরণ হয়েছে, এবার যা করবেন বাড়তি।" : "প্রতিটা ঠিক উত্তরে XP।"}</span>
          <Choices value={goal} onChange={setGoal} label="রোজের লক্ষ্য" options={GOALS.map((g) => ({ id: g, label: bn(g) }))} />
        </div>
      </section>
    </div>
  );
}

function Aside({ user }: { user: User }) {
  const { wordsLearned, wordsDue } = user.stats;
  return (
    <div className="space-y-9">
      <Garland />
      <section aria-labelledby="my-words">
        <h2 id="my-words" className="text-lg">
          আপনার শব্দ
        </h2>
        <p className="mt-1">
          {wordsLearned ? `${bn(wordsLearned)}টা শব্দ মনে আছে। ` : ""}
          {wordsDue ? `আজ ${bn(wordsDue)}টা ঝালিয়ে নেওয়ার দিন।` : "আজ ঝালানোর কিছু বাকি নেই।"}
        </p>
        <p className="mt-2 flex flex-wrap gap-x-4 gap-y-1">
          <Link href={wordsDue ? "/review" : "/words"} className="link">
            {wordsDue ? "ঝালিয়ে নিন" : "নতুন শব্দ শিখুন"}
          </Link>
          <Link href="/dashboard" className="link">
            আমার খাতা
          </Link>
        </p>
      </section>
    </div>
  );
}
