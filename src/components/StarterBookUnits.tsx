"use client";

import Link from "next/link";
import { isStepDone, STEP_KIND } from "@/lib/levelProgress";
import type { StarterBook } from "@/lib/types";
import { useLearner } from "./LearnerProvider";

const bn = (n: number) => n.toLocaleString("bn-BD");
type Lesson = StarterBook["rows"][number]["lessons"][number];
const keyOf = (l: Lesson) => `${l.kind}:${l.slug}`;

/** A starter book: every unit with the lessons here that teach the same thing, ticked as they are finished. */
export function StarterBookUnits({ book }: { book: StarterBook }) {
  const { user } = useLearner();
  const lessons = new Map(book.rows.flatMap((r) => r.lessons.map((l) => [keyOf(l), l])));
  const tracked = [...lessons.values()].map((l) => isStepDone(user, l)).filter((d) => d !== null);
  const done = tracked.filter(Boolean).length;

  return (
    <details className="card reveal group">
      <summary className="flex cursor-pointer list-none items-start justify-between gap-4">
        <span className="min-w-0">
          <span className="block text-xl font-bold group-hover:text-brand">{book.title}</span>
          <span className="block text-muted">{book.by}</span>
          <span className="bn mt-1 block">
            {book.whyBn} {bn(book.units)}টা Unit
            {user ? (
              <span className="font-semibold text-good">
                {" "}
                · {bn(done)}/{bn(tracked.length)} পাঠ শেষ
              </span>
            ) : null}
          </span>
        </span>
        <span className="mt-1 text-xl text-muted transition group-open:rotate-180" aria-hidden>
          ▾
        </span>
      </summary>
      <ul className="mt-4 divide-y divide-line border-t border-line">
        {book.rows.map((r) => (
          <li key={r.units} className="grid grid-cols-[5.25rem_1fr] gap-3 py-2 sm:grid-cols-[7rem_1fr]">
            <span className="py-1 text-sm font-semibold text-muted">{/^\d/.test(r.units) ? `Unit ${r.units}` : r.units}</span>
            <ul>
              {r.lessons.map((l) => (
                <LessonRow key={keyOf(l)} lesson={l} done={isStepDone(user, l) === true} />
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
      <Link href={l.href} className="group/row flex items-start gap-2 rounded-lg px-1 py-1 transition hover:bg-brand-soft">
        <span className={`w-5 shrink-0 text-center ${done ? "font-bold text-good" : ""}`} role="img" aria-label={done ? "শেষ" : STEP_KIND[l.kind].bn}>
          {done ? "✓" : STEP_KIND[l.kind].icon}
        </span>
        <span className="min-w-0 flex-1">
          <span className="font-semibold group-hover/row:text-brand">{l.label}</span>
          {l.labelBn ? <span className="bn block text-sm text-muted sm:ml-2 sm:inline">{l.labelBn}</span> : null}
        </span>
        <span className="shrink-0 pt-0.5 text-sm text-muted">অধ্যায় {bn(l.chapter)}</span>
      </Link>
    </li>
  );
}
