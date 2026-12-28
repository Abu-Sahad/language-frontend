"use client";

import Link from "next/link";
import { bnNum } from "@/lib/bn";
import type { DayMore as More } from "@/lib/types";
import { useLearner } from "./LearnerProvider";

/** The day's matching practice elsewhere on the site, ticked when finished. */
export function DayMore({ items }: { items: More[] }) {
  const { user } = useLearner();
  if (items.length === 0) return null;
  const total = items.reduce((n, m) => n + m.minutes, 0);

  return (
    <section className="card border-violet/30 bg-violet-soft" aria-labelledby="day-more">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 id="day-more" className="text-xl font-semibold">
          🎯 আজকের বাড়তি কাজ
        </h2>
        <span className="chip bg-white text-violet">মোট ~{bnNum(total)} মিনিট</span>
      </div>
      <p className="bn mt-1 text-sm text-muted">আজকের বিষয়ের সাথে মিলিয়ে বাছাই করা। শেষ হলে ✓ পড়বে।</p>
      <ul className="mt-3 grid gap-2 md:grid-cols-3">
        {items.map((m) => {
          const done = m.kind !== "chat" && !!user?.done[m.kind].includes(m.slug);
          return (
            <li key={m.href}>
              <Link
                href={m.href}
                className={`flex h-full items-start gap-3 rounded-xl border bg-white p-3 transition hover:-translate-y-0.5 hover:border-violet ${
                  done ? "border-good" : "border-line"
                }`}
              >
                <span className="text-2xl" aria-hidden>
                  {done ? "✅" : m.icon}
                </span>
                <span>
                  <span className={`block font-semibold ${done ? "text-good" : ""}`}>{m.label}</span>
                  <span className="bn block text-sm text-muted">
                    {m.labelBn} · {bnNum(m.minutes)} মিনিট
                  </span>
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
