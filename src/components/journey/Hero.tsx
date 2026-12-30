"use client";

import type { ReactNode } from "react";
import { chapterPassed } from "@/lib/levelProgress";
import { useLevels } from "../CourseProvider";
import { useLearner } from "../LearnerProvider";
import { Journey, placeOf } from "./Journey";

/** The head of a page on the road: a painted plate with words in its sky, and under them the rickshaw just before the milestone of chapter `n`. */
export function Hero({ n, level, children }: { n: number; level: number; children: ReactNode }) {
  const levels = useLevels();
  const { user } = useLearner();
  return (
    <header className="plate sky overflow-hidden" data-l={level}>
      <span className="fringe" aria-hidden />
      <div className="stagger relative z-10 px-4 pt-11 sm:px-7 sm:pt-14">{children}</div>
      <Journey at={placeOf(levels, n) - 115} level={level} here={n} passed={(c) => chapterPassed(user, c)} className="chapter-road -mt-3" />
    </header>
  );
}
