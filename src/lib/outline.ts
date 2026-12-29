import { getLevels } from "./api";
import type { CourseLevel, LessonKind, LevelStep } from "./types";

// Server side: the course as the layout hands it to every page (names of the
// chapters and their lessons), and where a lesson has its page.

export async function getOutline(): Promise<CourseLevel[]> {
  const levels = await getLevels();
  return levels.map(({ id, code, titleBn, chapters }) => ({
    id,
    code,
    titleBn,
    chapters: chapters.map(({ n, level, title, titleBn: bn, steps }) => ({ n, level, title, titleBn: bn, steps })),
  }));
}

/** The page of a lesson inside its chapter, for the old addresses (/grammar/be-verb → /chapter/6/4). */
export async function lessonPage(kind: LessonKind, slug: string): Promise<LevelStep | null> {
  const levels = await getLevels();
  return levels.flatMap((l) => l.chapters.flatMap((c) => c.steps)).find((s) => s.kind === kind && s.slug === slug) ?? null;
}
