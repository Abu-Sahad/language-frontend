"use client";

import Link from "next/link";
import { useState } from "react";
import { bnNum as bn } from "@/lib/bn";
import { isStepDone } from "@/lib/levelProgress";
import type { LessonKind } from "@/lib/types";
import { useLevels } from "./CourseProvider";
import { Icon } from "./Icon";
import { useLearner } from "./LearnerProvider";

type Row = { slug: string; href: string; n: number; title: string; sub: string; note?: string; done: boolean };

/**
 * Every lesson of one kind, level by level, in the order the chapters have
 * them. The number in front is the chapter's; a finished lesson has its
 * number on a flag.
 */
export function Catalog({
  kind,
  notes = {},
  first = "en",
  find,
}: {
  kind: LessonKind;
  /** More about a lesson, by slug: its length, its words. */
  notes?: Record<string, string>;
  /** Which name is the big one. */
  first?: "en" | "bn";
  /** With a line to look for a lesson by name; its placeholder. */
  find?: string;
}) {
  const levels = useLevels();
  const { user } = useLearner();
  const [query, setQuery] = useState("");
  const q = query.trim().toLowerCase();

  const groups = levels
    .map((l) => ({
      ...l,
      rows: l.chapters.flatMap((c) =>
        c.steps
          .filter((s) => s.kind === kind && !s.review)
          .map(
            (s): Row => ({
              slug: s.slug,
              href: s.href,
              n: c.n,
              title: first === "en" ? s.label : s.labelBn,
              sub: first === "en" ? s.labelBn : s.label,
              note: notes[s.slug],
              done: isStepDone(user, s),
            })
          )
          .filter((r) => !q || [r.title, r.sub, r.note].some((t) => t?.toLowerCase().includes(q)))
      ),
    }))
    .filter((g) => g.rows.length);

  return (
    <div>
      {find ? (
        <label className="relative mb-5 block max-w-md">
          <span className="sr-only">নাম লিখে খুঁজুন</span>
          <Icon name="search" className="pointer-events-none absolute top-1/2 left-3.5 size-5 -translate-y-1/2" />
          <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder={find} className="field pl-11" />
        </label>
      ) : null}
      {groups.length > 1 && !q ? (
        <nav aria-label="লেভেলে যান" className="mb-8 flex flex-wrap gap-2">
          {groups.map((g) => (
            <a key={g.id} href={`#lv-${g.id}`} data-l={g.id} className="flag py-0.5 transition hover:brightness-95">
              {g.code}
            </a>
          ))}
        </nav>
      ) : null}
      {!groups.length ? <p className="text-lg">এই নামে কিছু নেই। অন্য শব্দ লিখে দেখুন।</p> : null}
      <div className="space-y-10">
        {groups.map((g) => (
          <section key={g.id} id={`lv-${g.id}`} data-l={g.id} aria-labelledby={`lv-${g.id}-h`} className="scroll-mt-24">
            <h2 id={`lv-${g.id}-h`} className="flex items-center gap-2.5 border-b-[1.5px] border-line pb-2 text-xl">
              <span className="flag text-base">{g.code}</span>
              {g.titleBn}
              <span className="ml-auto text-sm font-bold text-muted">
                {user ? `${bn(g.rows.filter((r) => r.done).length)}/` : ""}
                {bn(g.rows.length)}
              </span>
            </h2>
            <ul className="grid sm:grid-cols-2 sm:gap-x-10">
              {g.rows.map((r) => (
                <li key={r.slug} className="border-b-[1.5px] border-line">
                  <Link href={r.href} className="group flex h-full items-start gap-3.5 rounded-lg py-3 transition-colors hover:bg-soft sm:-mx-3 sm:px-3">
                    <span
                      className={`grid size-9 shrink-0 place-items-center rounded-lg border-[1.5px] leading-none font-bold ${r.done ? "border-flag bg-flag" : "border-edge bg-white"}`}
                      title={`Chapter ${r.n}`}
                    >
                      {bn(r.n)}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block leading-snug font-bold">{r.title}</span>
                      <span className="block text-sm leading-snug text-muted">
                        {r.sub}
                        {r.note ? ` · ${r.note}` : ""}
                      </span>
                    </span>
                    {r.done ? <Icon name="check" className="mt-1.5 size-5 text-good" /> : <Icon name="arrow-right" className="mt-1.5 size-5 opacity-0 transition group-hover:translate-x-0.5 group-hover:opacity-100" />}
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </div>
  );
}
