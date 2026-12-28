import type { ChapterOutline, DoneKind, Level, LevelStep, User } from "./types";

// Progress through the chapters (zero -> C1), worked out from the learner's
// profile: finished lessons, passed chapter tests and passed level tests.

const TRACKED = new Set<string>(["basics", "grammar", "reading", "conversation", "sounds", "words", "phrases", "listening"]);

/** Every step of a level, chapter after chapter. */
export const levelSteps = (level: Level): LevelStep[] => level.chapters.flatMap((c) => c.steps);

/** How many of a range of lessons are done, and the first one that isn't. */
export function planDone(user: User | null, [from, to]: [number, number]) {
  let n = 0;
  let firstOpen: number | null = null;
  for (let d = from; d <= to; d++) {
    if (user?.progress[String(d)]?.status === "done") n++;
    else firstOpen ??= d;
  }
  return { n, total: to - from + 1, firstOpen };
}

/** true / false for the lessons of a chapter, null for the rest (chat, plain pages, a role-play not done yet). */
export function isStepDone(user: User | null, step: LevelStep): boolean | null {
  if (step.kind === "plan" && step.days) {
    const { n, total } = planDone(user, step.days);
    return n === total;
  }
  if (!step.slug) return null;
  const done = !!user?.done[step.kind as DoneKind]?.includes(step.slug);
  return done || TRACKED.has(step.kind) ? done : null;
}

function countSteps(user: User | null, steps: LevelStep[]) {
  const lessons = steps.filter((s) => s.kind === "plan" || TRACKED.has(s.kind));
  return { done: lessons.filter((s) => isStepDone(user, s)).length, total: lessons.length };
}

export const levelProgress = (user: User | null, level: Level) => countSteps(user, levelSteps(level));
export const chapterProgress = (user: User | null, chapter: ChapterOutline) => countSteps(user, chapter.steps);

export const levelPassed = (user: User | null, level: Level) => !!user?.done.level?.includes(String(level.id));
/** The chapter's own test is passed. */
export const chapterPassed = (user: User | null, n: number) => !!user?.done.chapter?.includes(String(n));

/** The level the learner is on (a visitor: the first); null when the whole course is done. */
export const currentLevel = (user: User | null, levels: Level[]) => (user ? (levels.find((l) => l.id === user.path.level) ?? null) : levels[0]);

/** The chapter the learner is at; null when only the level-up test is left, or nothing at all. */
export function currentChapter(user: User | null, levels: Level[]): ChapterOutline | null {
  const n = user ? user.path.chapter : 1;
  return levels.flatMap((l) => l.chapters).find((c) => c.n === n) ?? null;
}

/** C1, the last of the levels 0–6. */
const TOP_LEVEL = 6;
/**
 * The level to talk to the learner at (AI partner, teacher): the course level
 * they are on, or the smart level test's result if that is higher.
 */
export const talkLevel = (user: User | null) => (user ? Math.max(user.path.level ?? TOP_LEVEL, user.testLevel ?? 0) : 0);

/** Where a step should take the learner now (a range of lessons opens at the first unfinished one). */
export function stepHref(user: User | null, step: LevelStep) {
  if (step.kind === "plan" && step.days) {
    const { firstOpen } = planDone(user, step.days);
    return `/lesson/${firstOpen ?? step.days[0]}`;
  }
  return step.href;
}

export const STEP_KIND: Record<LevelStep["kind"], { icon: string; bn: string }> = {
  basics: { icon: "🔤", bn: "শুরুর পাঠ" },
  grammar: { icon: "🧠", bn: "Grammar" },
  plan: { icon: "📘", bn: "পুরো পাঠ" },
  words: { icon: "🗂️", bn: "শব্দ" },
  phrases: { icon: "🗨️", bn: "কাজের বাক্য" },
  sounds: { icon: "🎙️", bn: "উচ্চারণ" },
  reading: { icon: "📖", bn: "গল্প" },
  listening: { icon: "🎧", bn: "শোনা" },
  conversation: { icon: "🎭", bn: "কথোপকথন" },
  chat: { icon: "💬", bn: "AI-এর সাথে চ্যাট" },
  scenario: { icon: "📞", bn: "AI-এর সাথে কথা" },
  page: { icon: "📌", bn: "অনুশীলন" },
};
