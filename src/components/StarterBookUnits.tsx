"use client";

import Link from "next/link";
import { bnNum as bn } from "@/lib/bn";
import { isStepDone, STEP_KIND } from "@/lib/levelProgress";
import type { StarterBook } from "@/lib/types";
import { Icon } from "./Icon";
import { useLearner } from "./LearnerProvider";

type Lesson = StarterBook["rows"][number]["lessons"][number];
const keyOf = (l: Lesson) => `${l.kind}:${l.slug}`;

/** A starter book: every unit with the lessons here that teach the same thing, ticked as they are finished. */
export function StarterBookUnits({ book }: { book: StarterBook }) {
  const { user } = useLearner();
  const lessons = [...new Map(book.rows.flatMap((r) => r.lessons.map((l) => [keyOf(l), l]))).values()];
  const done = lessons.filter((l) => isStepDone(user, l)).length;

  return (
    <details className="group border-t-[1.5px] border-line">
      <summary className="flex list-none items-start justify-between gap-4 py-4">
        <span className="min-w-0">
          <span className="block text-xl leading-snug font-bold">{book.title}</span>
          <span className="block text-sm text-muted">
            {book.by}, {bn(book.units)}টা Unit
          </span>
          <span className="mt-1 block">{book.whyBn}</span>
          {done ? (
            <span className="mt-1 block font-bold text-good">
              {bn(lessons.length)}টা পাঠের {bn(done)}টা শেষ
            </span>
          ) : null}
        </span>
        <Icon name="down" className="mt-1 size-6 transition group-open:rotate-180" />
      </summary>
      <ul className="border-t-[1.5px] border-line pb-3">
        {book.rows.map((r) => (
          <li key={r.units} className="grid grid-cols-[5.5rem_minmax(0,1fr)] gap-3 border-b-[1.5px] border-line py-1.5 last:border-0 sm:grid-cols-[8rem_minmax(0,1fr)]">
            <span className="py-1 font-bold">{/^\d/.test(r.units) ? `Unit ${r.units}` : r.units}</span>
            <ul>
              {r.lessons.map((l) => (
                <LessonRow key={keyOf(l)} lesson={l} done={isStepDone(user, l)} />
              ))}
            </ul>
          </li>
        ))}
      </ul>
    </details>
  );
}

function LessonRow({ lesson: l, done }: { lesson: Lesson; done: boolean }) {
  return (
    <li>
      <Link href={l.href} className="flex items-start gap-2.5 rounded-lg px-2 py-1 hover:bg-soft">
        <Icon name={done ? "check" : STEP_KIND[l.kind].icon} className={`mt-1 ${done ? "text-good" : "text-muted"}`} />
        <span className="min-w-0 flex-1">
          <b>{l.label}</b> <span className="text-sm text-muted">{l.labelBn}</span>
        </span>
        <span className="flag mt-0.5">Chapter {l.chapter}</span>
      </Link>
    </li>
  );
}
