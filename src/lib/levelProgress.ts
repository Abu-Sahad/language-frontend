import type { IconName } from "@/components/Icon";
import type { CourseChapter, CourseLevel, LessonKind, LevelStep, User } from "./types";

// Progress through the chapters (zero -> C1), worked out from the learner's
// profile: finished lessons, passed chapter tests and passed level tests.

type Chapter = { n: number; steps: LevelStep[] };

export function isStepDone(user: User | null, step: { kind: LessonKind; slug: string }): boolean {
  if (!user) return false;
  if (step.kind === "plan") return user.progress[step.slug]?.status === "done";
  return !!user.done[step.kind]?.includes(step.slug);
}

export function chapterProgress(user: User | null, chapter: Chapter) {
  return { done: chapter.steps.filter((s) => isStepDone(user, s)).length, total: chapter.steps.length };
}

export const levelPassed = (user: User | null, level: { id: number }) => !!user?.done.level?.includes(String(level.id));
/** The chapter's own test is passed. */
export const chapterPassed = (user: User | null, n: number) => !!user?.done.chapter?.includes(String(n));

/** The level the learner is on (a visitor: the first); null when the whole course is done. */
export const currentLevel = <L extends { id: number }>(user: User | null, levels: L[]): L | null => (user ? (levels.find((l) => l.id === user.path.level) ?? null) : (levels[0] ?? null));

/** The chapter the learner is at; null when only the level-up test is left, or nothing at all. */
export function currentChapter(user: User | null, levels: CourseLevel[]): CourseChapter | null {
  const n = user ? user.path.chapter : 1;
  return levels.flatMap((l) => l.chapters).find((c) => c.n === n) ?? null;
}

export type NextPage = { href: string; label: string; labelBn: string; kind: LessonKind | "test" | "chapter" | "level"; n?: number };

/**
 * Where a chapter goes on for the learner: its first lesson that isn't done
 * (after lesson number `from`, if given, then from the start), its test when
 * all are done, and after the test the next chapter or the level-up test.
 */
export function nextPage(user: User | null, levels: CourseLevel[], n: number, from = 0): NextPage | null {
  const level = levels.find((l) => l.chapters.some((c) => c.n === n));
  const chapter = level?.chapters.find((c) => c.n === n);
  if (!level || !chapter) return null;
  const order = [...chapter.steps.slice(from), ...chapter.steps.slice(0, from)];
  const open = order.find((s) => !isStepDone(user, s));
  if (open) return { ...open, n: chapter.steps.indexOf(open) + 1 };
  if (!chapterPassed(user, n)) return { href: `/chapter/${n}/test`, label: "Test", labelBn: "অধ্যায়ের টেস্ট", kind: "test" };
  const after = levels.flatMap((l) => l.chapters).find((c) => c.n === n + 1);
  if (level.chapters.at(-1) === chapter && !levelPassed(user, level)) return { href: `/levels/${level.id}`, label: `${level.code} level-up test`, labelBn: `${level.code} লেভেল-আপ টেস্ট`, kind: "level" };
  return after ? { href: `/chapter/${after.n}`, label: after.title, labelBn: after.titleBn, kind: "chapter", n: after.n } : null;
}

/** C1, the last of the levels 0–6. */
const TOP_LEVEL = 6;
/**
 * The level to talk to the learner at (AI partner, teacher): the course level
 * they are on, or the smart level test's result if that is higher.
 */
export const talkLevel = (user: User | null) => (user ? Math.max(user.path.level ?? TOP_LEVEL, user.testLevel ?? 0) : 0);

/** What each kind of lesson is called and shown with. */
export const STEP_KIND: Record<LessonKind, { icon: IconName; bn: string }> = {
  basics: { icon: "star", bn: "শুরুর পাঠ" },
  grammar: { icon: "pencil", bn: "নিয়ম" },
  plan: { icon: "talk", bn: "কথায় লাগান" },
  words: { icon: "words", bn: "শব্দ" },
  phrases: { icon: "phrase", bn: "কাজের বাক্য" },
  sounds: { icon: "mic", bn: "উচ্চারণ" },
  reading: { icon: "book", bn: "গল্প" },
  listening: { icon: "headphones", bn: "শোনা" },
  conversation: { icon: "users", bn: "কথোপকথন" },
};
