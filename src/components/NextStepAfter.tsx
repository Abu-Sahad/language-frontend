"use client";

import Link from "next/link";
import { chapterPassed, isStepDone, stepHref } from "@/lib/levelProgress";
import { useLevels } from "@/lib/useLevels";
import { useLearner } from "./LearnerProvider";

/**
 * After a lesson is finished: a button to the next unfinished step of the
 * chapter this lesson belongs to, or to the chapter's test when none is left.
 */
export function NextStepAfter({ kind, slug }: { kind: string; slug: string }) {
  const { user } = useLearner();
  const levels = useLevels();
  if (!levels) return null;

  const chapters = levels.flatMap((l) => l.chapters);
  const chapter = chapters.find((c) => c.steps.some((s) => s.kind === kind && s.slug === slug));
  if (!chapter) return null;
  const at = chapter.steps.findIndex((s) => s.kind === kind && s.slug === slug);
  const after = [...chapter.steps.slice(at + 1), ...chapter.steps.slice(0, at)];
  const next = after.find((s) => isStepDone(user, s) === false);

  if (next) {
    return (
      <Link href={stepHref(user, next)} className="btn-primary">
        পরের ধাপ: {next.label} →
      </Link>
    );
  }
  const following = chapters.find((c) => c.n === chapter.n + 1);
  if (chapterPassed(user, chapter.n) && following) {
    return (
      <Link href={`/chapter/${following.n}`} className="btn-primary">
        অধ্যায় {following.n.toLocaleString("bn-BD")}: {following.titleBn} →
      </Link>
    );
  }
  return (
    <Link href={`/chapter/${chapter.n}#test`} className="btn-primary">
      🏁 অধ্যায় {chapter.n.toLocaleString("bn-BD")}-এর টেস্ট দিন →
    </Link>
  );
}
