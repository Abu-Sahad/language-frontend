"use client";

import Link from "next/link";
import { bnNum as bn } from "@/lib/bn";
import { nextPage } from "@/lib/levelProgress";
import type { LessonKind } from "@/lib/types";
import { useLevels } from "./CourseProvider";
import { Icon } from "./Icon";
import { useLearner } from "./LearnerProvider";

/** After a finished lesson: a button to the chapter's next open lesson, or to its test when none is left. */
export function NextStepAfter({ kind, slug }: { kind: LessonKind; slug: string }) {
  const { user } = useLearner();
  const levels = useLevels();
  const chapter = levels.flatMap((l) => l.chapters).find((c) => c.steps.some((s) => s.kind === kind && s.slug === slug));
  if (!chapter) return null;
  const at = chapter.steps.findIndex((s) => s.kind === kind && s.slug === slug);
  // This lesson may still be on its way to the server: it is not the next one.
  const steps = chapter.steps.filter((_, i) => i !== at);
  const others = levels.map((l) => ({ ...l, chapters: l.chapters.map((c) => (c.n === chapter.n ? { ...c, steps } : c)) }));
  const next = nextPage(user, others, chapter.n, at);
  if (!next) return null;
  const label =
    next.kind === "test" || next.kind === "level" ? next.labelBn : next.kind === "chapter" ? `অধ্যায় ${bn(next.n!)}: ${next.labelBn}` : `পরের পাঠ: ${next.kind === "grammar" ? next.label : next.labelBn}`;
  return (
    <Link href={next.href} className="btn-primary">
      {label}
      <Icon name="arrow-right" />
    </Link>
  );
}
