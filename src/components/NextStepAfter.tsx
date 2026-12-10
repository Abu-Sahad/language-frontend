"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { getLevels } from "@/lib/api";
import { isStepDone, stepHref } from "@/lib/levelProgress";
import type { Level } from "@/lib/types";
import { useLearner } from "./LearnerProvider";

let cache: Promise<Level[]> | null = null;
function loadLevels() {
  cache ??= getLevels().catch((e: unknown) => {
    cache = null;
    throw e;
  });
  return cache;
}

/**
 * After a lesson is finished: a button to the next unfinished step of the
 * roadmap level this lesson belongs to (or to that level's test).
 */
export function NextStepAfter({ kind, slug }: { kind: string; slug: string }) {
  const { user } = useLearner();
  const [levels, setLevels] = useState<Level[] | null>(null);

  useEffect(() => {
    let live = true;
    loadLevels().then(
      (l) => {
        if (live) setLevels(l);
      },
      () => {}
    );
    return () => {
      live = false;
    };
  }, []);

  if (!levels) return null;
  const level = levels.find((l) => l.steps.some((s) => s.kind === kind && s.slug === slug));
  if (!level) return null;
  const at = level.steps.findIndex((s) => s.kind === kind && s.slug === slug);
  const after = [...level.steps.slice(at + 1), ...level.steps.slice(0, at)];
  const next = after.find((s) => isStepDone(user, s) === false);

  if (!next) {
    return (
      <Link href={`/levels#level-${level.id}`} className="btn-primary">
        🏁 লেভেল {level.id}-এর টেস্ট দিন →
      </Link>
    );
  }
  return (
    <Link href={stepHref(user, next)} className="btn-primary">
      পরের ধাপ: {next.label} →
    </Link>
  );
}
