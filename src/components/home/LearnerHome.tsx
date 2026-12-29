"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useSyncExternalStore } from "react";
import { bnNum as bn } from "@/lib/bn";
import { chapterPassed, chapterProgress, currentChapter, currentLevel, nextPage } from "@/lib/levelProgress";
import { currentStep, sessionSteps } from "@/lib/session";
import type { User } from "@/lib/types";
import { useStoredState } from "@/lib/useStoredState";
import { Bar } from "../Bar";
import { Choices } from "../Controls";
import { useLevels } from "../CourseProvider";
import { Icon, type IconName } from "../Icon";
import { useLearner } from "../LearnerProvider";
import { GUTTER, Spread } from "../lesson/Shell";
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
      <Spread long left={<Today user={user} />} right={<Aside user={user} />} />
    </div>
  );
}

/** The learner's chapter as an open page, with one button: the next lesson. */
function GoOn({ user }: { user: User }) {
  const levels = useLevels();
  const hello = useSyncExternalStore(noop, greeting, () => "স্বাগতম");
  const level = currentLevel(user, levels);
  const chapter = currentChapter(user, levels);
  const next = chapter ? nextPage(user, levels, chapter.n) : null;
  const { done, total } = chapter ? chapterProgress(user, chapter) : { done: 0, total: 0 };

  const title = chapter ? chapter.titleBn : level ? `${level.code}-এর সব অধ্যায় শেষ` : "পুরো কোর্স শেষ";
  const button = next
    ? {
        href: next.href,
        label:
          next.kind === "test" || next.kind === "level"
            ? `${next.labelBn} দিন`
            : next.kind === "chapter"
              ? `অধ্যায় ${bn(next.n!)}: ${next.labelBn}`
              : `পাঠ ${bn(next.n!)}: ${next.kind === "grammar" ? next.label : next.labelBn}`,
      }
    : level
      ? { href: `/levels/${level.id}`, label: `${level.code} লেভেল-আপ টেস্ট দিন` }
      : { href: "/partner", label: "আজ দশ মিনিট কথা বলুন" };

  return (
    <header className="relative overflow-hidden border-b-[1.5px] border-ink bg-flag">
      {chapter ? (
        <span aria-hidden className="absolute top-[-0.22em] right-[0.04em] text-[15rem] leading-none font-extrabold text-white/55 select-none sm:text-[23rem]">
          {bn(chapter.n)}
        </span>
      ) : null}
      <div className={`${GUTTER} relative pt-6 pb-8 sm:pt-9 sm:pb-10`}>
        <p className="font-bold">
          {hello}, {user.name}
        </p>
        <h1 className="mt-2 max-w-3xl text-[2.25rem] leading-[1.15] sm:text-[3.25rem]">{title}</h1>
        <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-4">
          <Link href={button.href} className="btn-primary px-6 pt-3 pb-3.5 text-xl">
            {button.label}
            <Icon name="arrow-right" className="size-6" />
          </Link>
          {chapter ? (
            <Link href={`/chapter/${chapter.n}`} className="font-bold underline decoration-ink/40 decoration-[1.5px] underline-offset-4 hover:decoration-ink">
              Chapter {chapter.n}
              {chapterPassed(user, chapter.n) ? "" : done ? `, ${bn(total)}টা পাঠের ${bn(done)}টা শেষ` : `, ${bn(total)}টা পাঠ`}
            </Link>
          ) : null}
        </div>
      </div>
    </header>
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
    <header className={`${GUTTER} border-b-[1.5px] border-ink bg-flag pt-7 pb-9 sm:pt-10 sm:pb-12`}>
      <div className="flex items-start justify-between gap-4">
        <h1 className="text-[2.25rem] leading-[1.15] sm:text-[3.25rem]">{user.name}, কোথা থেকে শুরু করবেন?</h1>
        <button type="button" onClick={onDone} className="shrink-0 pt-2 text-sm font-bold underline underline-offset-4">
          পরে ঠিক করব
        </button>
      </div>
      <p className="mt-2 text-lg">যেটাই বাছুন, পরে যেকোনো দিন বদলানো যাবে।</p>
      <div className="mt-6 grid gap-3 md:grid-cols-3">
        {STARTS.map((s) => (
          <button key={s.title} type="button" onClick={() => go(s.to)} className="group flex flex-col rounded-2xl border-[1.5px] border-ink bg-white p-5 text-left transition hover:-translate-y-1">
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

/** Today's steps in order; what is done has its number on a flag. */
function Today({ user }: { user: User }) {
  const steps = sessionSteps(user);
  const needed = steps.filter((s) => !s.bonus);
  const left = needed.filter((s) => !s.done);
  const current = currentStep(steps);
  return (
    <section aria-labelledby="today">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4">
        <h2 id="today" className="text-2xl">
          আজকের কাজ
        </h2>
        <p className="font-bold">{!left.length ? "আজকের সব শেষ" : `${left.length < needed.length ? `${bn(needed.length)}টার ${bn(needed.length - left.length)}টা হয়েছে, বাকি` : `${bn(needed.length)}টা কাজ,`} প্রায় ${bn(left.reduce((m, s) => m + s.minutes, 0))} মিনিট`}</p>
      </div>
      <ol className="mt-3 border-t-[1.5px] border-ink">
        {steps.map((s, i) => (
          <StepRow key={s.id} s={s} n={i + 1} now={s === current} />
        ))}
      </ol>
      <p className="mt-4 text-muted">
        সবগুলো একবারে না হলেও চলবে, যেটুকু হলো সেটুকু থাকবে। পরপর ধরে নিয়ে যেতে{" "}
        <Link href="/session" className="link">
          আজকের সেশন
        </Link>{" "}
        খুলুন।
      </p>
    </section>
  );
}

const GOALS = [30, 50, 100] as const;
const isGoal = (v: unknown): v is number => GOALS.includes(v as (typeof GOALS)[number]);

function Aside({ user }: { user: User }) {
  const [goal, setGoal] = useStoredState<number>("dailyGoal", 50, isGoal);
  const { streak, activeToday, today, wordsLearned, wordsDue } = user.stats;
  const xp = today?.xp ?? 0;
  return (
    <div className="space-y-9">
      <section aria-label="পরপর কতদিন">
        <p className="flex items-end gap-3">
          <span className="text-6xl leading-none font-extrabold">{bn(streak)}</span>
          <span className="pb-0.5 leading-snug font-bold">
            দিন পরপর
            <br />
            পড়েছেন
          </span>
          <Icon name="flame" className={`mb-1 ml-auto size-10 ${activeToday ? "text-accent" : "text-muted/50"}`} />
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
