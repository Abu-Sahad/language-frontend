import type { ChapterQuestion, Exercise } from "./types";

/** A question of a quiz, a test or the practice bank as an exercise for the Runner. */
export const asExercise = (q: ChapterQuestion & { from?: { href: string; label: string } }): Exercise => ({
  type: "choice",
  q: q.q,
  bn: "",
  options: q.options,
  answer: q.answer,
  whyBn: q.whyBn ?? "",
  item: q.item,
  from: q.from,
});
