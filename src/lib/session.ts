import { nextDayFor } from "@/components/ContinueCard";
import type { PlanItem, User } from "./types";

// Today's study session: the steps a learner goes through each day, in an
// order that works (warm up, learn with the teacher, the day's lesson, fix
// old mistakes, then use it all in a real conversation). Each step knows
// from the learner's data whether it's done.

export type SessionStep = {
  id: "review" | "words" | "class" | "lesson" | "mistakes" | "partner" | "plan" | "journal";
  icon: string;
  title: string;
  sub: string;
  href: string;
  minutes: number;
  done: boolean;
  /** Extra, not needed to finish the session. */
  bonus?: boolean;
  progress?: number;
};

const bn = (n: number) => n.toLocaleString("bn-BD");

/** The plan day today's session is about: one finished today, else the next one to do. */
export function sessionDay(user: User) {
  const todayStr = new Date().toDateString();
  const finishedToday = Object.entries(user.progress)
    .filter(([, d]) => d.status === "done" && d.updatedAt && new Date(d.updatedAt).toDateString() === todayStr)
    .map(([n]) => Number(n))
    .sort((a, b) => b - a)[0];
  return { day: finishedToday ?? nextDayFor(user), finishedToday: finishedToday !== undefined };
}

export function sessionSteps(user: User, dayTitle?: string): SessionStep[] {
  const t = user.stats.today ?? { xp: 0, reviews: 0, talk: 0, chat: 0, journal: 0 };
  const { day, finishedToday } = sessionDay(user);
  const p = user.progress[day];
  const ticked = p?.tasks.filter(Boolean).length ?? 0;
  const total = p?.tasks.length ?? 0;
  const due = user.stats.wordsDue;
  const classDone = !!user.done.class?.includes(`day-${day}`) || (t.teacher ?? 0) >= 8;
  const open = user.stats.mistakesOpen ?? 0;
  const steps: SessionStep[] = [];

  if (user.stats.wordsStarted > 0) {
    steps.push({
      id: "review",
      icon: "🔁",
      title: "শব্দ রিভিশন",
      sub: due > 0 ? `${bn(due)}টা শব্দ আজ দেখার কথা${t.reviews ? ` · ${bn(t.reviews)}টা হয়েছে` : ""}` : t.reviews ? `আজ ${bn(t.reviews)}টা শব্দ রিভিশন হয়েছে` : "আজ কোনো শব্দ বাকি নেই",
      href: "/review",
      minutes: 5,
      done: due === 0,
    });
  }
  const [wordsDone, wordsTarget] = user.stats.wordDays?.[String(day)] ?? [0, user.stats.wordGoal ?? 10];
  // Days 7, 14 … 42 and 45 are word-review days.
  const wordReview = day % 7 === 0 || day === 45;
  if (wordsTarget > 0) {
    steps.push({
      id: "words",
      icon: "📚",
      title: wordReview ? `সপ্তাহের শব্দ-রিভিশন: Day ${bn(day)}` : `আজকের শব্দ: Day ${bn(day)}`,
      sub:
        wordsDone >= wordsTarget
          ? `${bn(wordsTarget)}টা শব্দই শেখা হয়ে গেছে`
          : wordsDone
            ? `${bn(wordsDone)}/${bn(wordsTarget)} শেখা হয়েছে, বাকিগুলো শিখুন`
            : wordReview
              ? `${bn(wordsTarget)}টা শব্দ মনে করে বলুন`
              : `${bn(wordsTarget)}টা শব্দ: দেখুন → চিনুন → মনে করে বলুন`,
      href: `/daily-words?day=${day}`,
      minutes: 10,
      done: wordsDone >= wordsTarget,
      progress: wordsTarget ? wordsDone / wordsTarget : 0,
    });
  }
  steps.push({
    id: "class",
    icon: "👩‍🏫",
    title: `শিক্ষকের সাথে ক্লাস: Day ${bn(day)}`,
    sub: classDone ? "আজকের ক্লাস হয়ে গেছে" : (t.teacher ?? 0) > 0 ? `${bn(t.teacher ?? 0)}টা উত্তর দিয়েছেন, ক্লাস শেষ করুন` : "ম্যাডাম বাংলায় বুঝিয়ে মুখে অনুশীলন করাবেন",
    href: `/teacher?lesson=day-${day}`,
    minutes: 15,
    done: classDone,
  });
  steps.push({
    id: "lesson",
    icon: "📖",
    title: finishedToday ? `Day ${bn(day)} শেষ করেছেন 🎉` : `Day ${bn(day)}${dayTitle ? `: ${dayTitle}` : ""}`,
    sub: finishedToday ? "চেকলিস্টের সব কাজ শেষ" : total ? `${bn(ticked)}/${bn(total)} কাজ হয়েছে, বাকিটা শেষ করুন` : "শব্দ, অনুশীলন আর চেকলিস্ট",
    href: `/day/${day}`,
    minutes: 20,
    done: p?.status === "done",
    progress: total ? ticked / total : 0,
  });
  if (open > 0) {
    steps.push({
      id: "mistakes",
      icon: "📕",
      title: "ভুলের খাতা",
      sub: `${bn(open)}টা বাক্য ঠিক করে বলা বাকি`,
      href: "/mistakes",
      minutes: 5,
      done: false,
    });
  }
  steps.push({
    id: "partner",
    icon: "📞",
    title: "বন্ধুর সাথে ৫ মিনিট কথা",
    sub: t.talk >= 5 ? `আজ ${bn(t.talk)}টা উত্তর দিয়েছেন` : t.talk ? `${bn(t.talk)}টা উত্তর, আর একটু বলুন` : "আজ যা শিখলেন, আসল কথায় ব্যবহার করুন",
    href: `/partner?day=${day}`,
    minutes: 7,
    done: t.talk >= 5,
  });
  const plan = user.stats.plan?.items ?? [];
  const nextItem = plan.find((it) => !planItemDone(user, it));
  if (plan.length) {
    const doneCount = plan.filter((it) => planItemDone(user, it)).length;
    steps.push({
      id: "plan",
      icon: "📅",
      title: nextItem ? `সপ্তাহের প্ল্যান: ${nextItem.titleBn}` : "এই সপ্তাহের প্ল্যান শেষ 🎉",
      sub: nextItem ? `${nextItem.whyBn} · ${bn(doneCount)}/${bn(plan.length)} হয়েছে` : "নতুন প্ল্যানের জন্য আবার লেভেল চেক দিন",
      href: nextItem?.href ?? "/teacher?lesson=check",
      minutes: 15,
      done: !nextItem,
      bonus: true,
    });
  }
  steps.push({
    id: "journal",
    icon: "✍️",
    title: "ডায়েরিতে ৩–৫ লাইন",
    sub: t.journal ? "আজকের লেখা হয়ে গেছে" : "বোনাস: নিজের দিনের কথা লিখুন, AI ভুল ধরে দেবে",
    href: "/journal",
    minutes: 5,
    done: t.journal > 0,
    bonus: true,
  });
  return steps;
}

const PLAN_DONE: Record<PlanItem["kind"], keyof User["done"]> = { class: "class", scenario: "scenario", sound: "sounds", shadow: "conversation" };
/** Whether a weekly-plan item is finished, from the learner's done lists. */
export const planItemDone = (user: User, item: PlanItem) => !!user.done[PLAN_DONE[item.kind]]?.includes(item.id);

/** Path part of a step's link, to tell whether the learner is on that step's page. */
export const stepPath = (s: SessionStep) => s.href.split("?")[0];
