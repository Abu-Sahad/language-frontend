import type { IconName } from "@/components/Icon";
import { bnNum as bn } from "./bn";
import { STEP_KIND } from "./levelProgress";
import type { PathUnit, PlanItem, User } from "./types";

// Today's study session, step by step: old words first, then the new lessons
// of the learner's chapter (user.path, worked out by the server), a class on
// one of them with the teacher, old mistakes, and at last a call where it all
// gets used. Each step knows from the learner's data whether it's done.

export type SessionStep = {
  id: string;
  icon: IconName;
  title: string;
  sub: string;
  href: string;
  minutes: number;
  done: boolean;
  /** Extra, not needed to finish the session. */
  bonus?: boolean;
  progress?: number;
};

/** Words to revise in a day, however many are due: more is tiring and leaves no time for new lessons. */
const REVIEW_ENOUGH = 40;
/** Answers in a class or a call, and mistakes put right, that make the step done. */
const CLASS_ENOUGH = 8;
const TALK_ENOUGH = 5;
const MISTAKES_ENOUGH = 5;

const TEST = { icon: "target", bn: "টেস্ট" } as const;
const UNIT_KIND: Record<PathUnit["kind"], { icon: IconName; bn: string }> = { ...STEP_KIND, chapter: TEST, level: { ...TEST, icon: "flag" } };
const TEST_SUB = { chapter: "এই অধ্যায়ে যা শিখলেন, মিলিয়ে দেখুন", level: "পাস করলে পরের লেভেল" };

/** One of today's lessons as a step; a full lesson makes two, its words and the rest. */
function unitSteps(user: User, u: PathUnit): SessionStep[] {
  if (u.lesson) {
    const [learnt, target] = user.stats.wordDays?.[String(u.lesson)] ?? [0, user.stats.wordGoal ?? 10];
    const p = user.progress[u.lesson];
    const ticked = p?.tasks.filter(Boolean).length ?? 0;
    const total = p?.tasks.length ?? 0;
    const wordsDone = u.done || learnt >= target;
    // Lessons 7, 14 … 42 and 45 go over the words of the lessons before.
    const again = u.lesson % 7 === 0 || u.lesson === 45;
    const words: SessionStep = {
      id: `${u.id}:words`,
      icon: "words",
      title: again ? `পাঠ ${bn(u.lesson)}-এর শব্দ-রিভিশন` : `পাঠ ${bn(u.lesson)}-এর শব্দ`,
      sub: wordsDone
        ? "শব্দগুলো শেখা হয়ে গেছে"
        : learnt
          ? `${bn(learnt)}/${bn(target)} হয়েছে, বাকিগুলো শিখুন`
          : again
            ? `আগের ${bn(target)}টা শব্দ মনে করে বলুন`
            : `${bn(target)}টা শব্দ: দেখুন, চিনুন, মনে করে বলুন`,
      href: `/daily-words?day=${u.lesson}`,
      minutes: 10,
      done: wordsDone,
      progress: target ? learnt / target : 0,
    };
    const lesson: SessionStep = {
      id: u.id,
      icon: UNIT_KIND.plan.icon,
      title: `পাঠ ${bn(u.lesson)}: ${u.labelBn}`,
      sub: u.done ? "পাঠের সব কাজ শেষ" : ticked ? `${bn(ticked)}/${bn(total)} কাজ হয়েছে, বাকিটা শেষ করুন` : "নিয়ম, কথোপকথন আর অনুশীলন",
      href: u.href,
      minutes: 20,
      done: u.done,
      progress: total ? ticked / total : 0,
    };
    return target > 0 ? [words, lesson] : [lesson];
  }
  const { icon, bn: kindBn } = UNIT_KIND[u.kind];
  const step = { id: u.id, icon, href: u.href, minutes: u.minutes, done: u.done };
  if (u.kind === "chapter" || u.kind === "level") return [{ ...step, title: u.labelBn ?? u.label, sub: TEST_SUB[u.kind] }];
  return [{ ...step, title: u.label, sub: u.labelBn ? `${kindBn}: ${u.labelBn}` : kindBn }];
}

export function sessionSteps(user: User): SessionStep[] {
  const { stats, path } = user;
  const t = stats.today ?? { xp: 0, reviews: 0, talk: 0, chat: 0, journal: 0 };
  const steps: SessionStep[] = [];

  const toReview = Math.min(stats.wordsDue, Math.max(0, REVIEW_ENOUGH - t.reviews));
  if (toReview || t.reviews) {
    steps.push({
      id: "review",
      icon: "repeat",
      title: "শব্দ রিভিশন",
      sub: toReview ? `${bn(toReview)}টা শব্দ আজ দেখার কথা${t.reviews ? ` · ${bn(t.reviews)}টা হয়েছে` : ""}` : `আজ ${bn(t.reviews)}টা শব্দ রিভিশন হয়েছে`,
      href: "/review",
      minutes: Math.max(2, Math.ceil(toReview / 8)),
      done: toReview === 0,
      progress: t.reviews / (t.reviews + toReview),
    });
  }

  steps.push(...path.today.flatMap((u) => unitSteps(user, u)));

  if (path.class) {
    const answers = t.teacher ?? 0;
    const done = path.class.done || answers >= CLASS_ENOUGH;
    const lesson = path.class.id.match(/^day-(\d+)$/)?.[1];
    steps.push({
      id: "class",
      icon: "board",
      title: `শিক্ষকের ক্লাস: ${lesson ? `পাঠ ${bn(Number(lesson))}` : path.class.label}`,
      sub: done ? "আজকের ক্লাস হয়ে গেছে" : answers ? `${bn(answers)}টা উত্তর দিয়েছেন, ক্লাস শেষ করুন` : "ম্যাডাম বাংলায় বুঝিয়ে মুখে অনুশীলন করাবেন",
      href: path.class.href,
      minutes: 15,
      done,
    });
  }

  const open = stats.mistakesOpen ?? 0;
  const fixed = t.mistakes ?? 0;
  if (open || fixed) {
    const toFix = Math.min(open, Math.max(0, MISTAKES_ENOUGH - fixed));
    steps.push({
      id: "mistakes",
      icon: "notebook",
      title: "ভুলের খাতা",
      sub: toFix ? `নিজের ${bn(toFix)}টা ভুল বাক্য এবার ঠিক করে বলুন` : `আজ ${bn(fixed)}টা ভুল ঠিক করে বলেছেন`,
      href: "/mistakes",
      minutes: 5,
      done: toFix === 0,
      progress: fixed / (fixed + toFix),
    });
  }

  steps.push({
    id: "partner",
    icon: "phone",
    title: "বন্ধুর সাথে ৫ মিনিট কথা",
    sub:
      t.talk >= TALK_ENOUGH
        ? `আজ ${bn(t.talk)}টা উত্তর দিয়েছেন`
        : t.talk
          ? `${bn(t.talk)}টা উত্তর, আর একটু বলুন`
          : path.call.labelBn
            ? `বিষয়: ${path.call.labelBn}`
            : "আজ যা শিখলেন, আসল কথায় ব্যবহার করুন",
    href: path.call.href,
    minutes: 7,
    done: t.talk >= TALK_ENOUGH,
    bonus: path.call.optional,
  });

  const plan = stats.plan?.items ?? [];
  if (plan.length) {
    const nextItem = plan.find((it) => !planItemDone(user, it));
    const doneCount = plan.filter((it) => planItemDone(user, it)).length;
    steps.push({
      id: "plan",
      icon: "calendar",
      title: nextItem ? `সপ্তাহের প্ল্যান: ${nextItem.titleBn}` : "এই সপ্তাহের প্ল্যান শেষ",
      sub: nextItem ? `${nextItem.whyBn} · ${bn(doneCount)}/${bn(plan.length)} হয়েছে` : "নতুন প্ল্যানের জন্য আবার লেভেল চেক দিন",
      href: nextItem?.href ?? "/teacher?lesson=check",
      minutes: 15,
      done: !nextItem,
      bonus: true,
    });
  }
  steps.push({
    id: "journal",
    icon: "pencil",
    title: "ডায়েরিতে ৩–৫ লাইন",
    sub: t.journal ? "আজকের লেখা হয়ে গেছে" : (path.write ?? "নিজের দিনের কথা লিখুন, AI ভুল ধরে দেবে"),
    href: "/journal",
    minutes: 5,
    done: t.journal > 0,
    bonus: true,
  });
  return steps;
}

/** The step to do now: the first one that isn't done, extras aside. */
export const currentStep = (steps: SessionStep[]) => steps.find((s) => !s.done && !s.bonus) ?? null;

const PLAN_DONE: Record<PlanItem["kind"], keyof User["done"]> = { class: "class", scenario: "scenario", sound: "sounds", shadow: "conversation" };
/** Whether a weekly-plan item is finished, from the learner's done lists. */
export const planItemDone = (user: User, item: PlanItem) => !!user.done[PLAN_DONE[item.kind]]?.includes(item.id);

/** Path part of a step's link, to tell whether the learner is on that step's page. */
export const stepPath = (s: SessionStep) => s.href.split(/[?#]/)[0];
