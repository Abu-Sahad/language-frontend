import type { DoneKind, Level, LevelStep, User } from "./types";

// Progress through the Zero -> C1 roadmap, worked out from the learner's
// profile (finished lessons, plan days and passed level tests).

const TRACKED = new Set<string>(["basics", "grammar", "reading", "conversation", "sounds", "words"]);

/** How many days of a plan range are done, and the first one that isn't. */
export function planDone(user: User | null, [from, to]: [number, number]) {
  let n = 0;
  let firstOpen: number | null = null;
  for (let d = from; d <= to; d++) {
    if (user?.progress[String(d)]?.status === "done") n++;
    else firstOpen ??= d;
  }
  return { n, total: to - from + 1, firstOpen };
}

/** true / false for steps the site can check, null for the rest (chat, plain pages). */
export function isStepDone(user: User | null, step: LevelStep): boolean | null {
  if (step.kind === "plan" && step.days) {
    const { n, total } = planDone(user, step.days);
    return n === total;
  }
  if (!TRACKED.has(step.kind) || !step.slug) return null;
  return !!user?.done[step.kind as DoneKind].includes(step.slug);
}

export function levelProgress(user: User | null, level: Level) {
  const tracked = level.steps.map((s) => isStepDone(user, s)).filter((d) => d !== null);
  return { done: tracked.filter(Boolean).length, total: tracked.length };
}

export const levelPassed = (user: User | null, level: Level) => !!user?.done.level.includes(String(level.id));

/**
 * The level the learner is working on: the first one not passed, but never
 * below where they actually are — a learner on Day 5 who skipped the Starter
 * basics is on A1, not "Starter 0%". "Where they are" is the highest of the
 * level test result and the highest level whose plan days they have started.
 */
export function currentLevel(user: User | null, levels: Level[]) {
  let floor = user?.testLevel ?? 0;
  for (const l of levels) {
    const days = l.steps.find((s) => s.kind === "plan" && s.days)?.days;
    if (days && planDone(user, days).n > 0) floor = Math.max(floor, l.id);
  }
  return levels.find((l) => l.id >= floor && !levelPassed(user, l)) ?? null;
}

/**
 * The level to talk to the learner at (AI partner, teacher): the roadmap level
 * they are on, or the smart level test's result if that is higher.
 */
export function talkLevel(user: User | null, levels: Level[] | null) {
  if (!user) return 0;
  if (!levels) return user.testLevel ?? 1;
  return Math.max(currentLevel(user, levels)?.id ?? levels.length - 1, user.testLevel ?? 0);
}

/** Where a step should take the learner now (a plan range opens at its first unfinished day). */
export function stepHref(user: User | null, step: LevelStep) {
  if (step.kind === "plan" && step.days) {
    const { firstOpen } = planDone(user, step.days);
    return `/day/${firstOpen ?? step.days[0]}`;
  }
  return step.href;
}
