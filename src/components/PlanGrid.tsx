"use client";

import Link from "next/link";
import type { DayStatus, Plan } from "@/lib/types";
import { useLearner } from "./LearnerProvider";

const statusStyle: Record<DayStatus, string> = {
  done: "border-good bg-good-soft",
  partial: "border-warn bg-warn-soft",
  not_started: "border-line bg-white",
};

const statusLabel: Record<DayStatus, string> = {
  done: "Done",
  partial: "অর্ধেক",
  not_started: "",
};

const bn = (n: number) => n.toLocaleString("bn-BD");

// The plan in weekly units, like a coursebook: each week has a theme, a goal
// and its grammar, and ends with a review + test day. The three phases are
// the big stages above the weeks.
export function PlanGrid({ plan }: { plan: Plan }) {
  const { user } = useLearner();

  return (
    <div className="space-y-10">
      <ol className="grid gap-3 sm:grid-cols-3">
        {plan.phases.map((phase) => (
          <li key={phase.id} className="rounded-2xl border border-line bg-white p-4">
            <p className="text-sm font-semibold text-brand">
              Phase {phase.id} · Day {phase.days[0]}–{phase.days[1]}
            </p>
            <p className="mt-1 font-semibold">{phase.titleBn}</p>
            <p className="bn mt-1 text-sm text-muted">{phase.goalBn}</p>
          </li>
        ))}
      </ol>

      <div className="flex flex-wrap gap-4 text-sm">
        <Legend className="border-good bg-good-soft" label="Done (সব কাজ শেষ)" />
        <Legend className="border-warn bg-warn-soft" label="অর্ধেক" />
        <Legend className="border-line bg-white" label="শুরু হয়নি" />
        <Legend className="border-dashed border-brand bg-brand-soft" label="Review + Test দিন" />
      </div>

      {plan.weeks.map((week) => {
        const days = plan.days.filter((d) => d.week === week.n);
        const finished = days.filter((d) => user?.progress[d.day]?.status === "done").length;
        return (
          <section key={week.n} aria-labelledby={`week-${week.n}`}>
            <p className="text-sm font-semibold text-brand">
              সপ্তাহ {bn(week.n)} · Day {week.days[0]}–{week.days[1]} · {week.level}
              {user ? (
                <span className="font-normal text-muted">
                  {" "}
                  · {bn(finished)}/{bn(days.length)} দিন শেষ
                </span>
              ) : null}
            </p>
            <h2 id={`week-${week.n}`} className="text-2xl font-bold">
              {week.titleBn} <span className="text-lg font-semibold text-muted">({week.title})</span>
            </h2>
            <p className="bn mt-1">
              <strong>লক্ষ্য:</strong> {week.goalBn}
            </p>
            <p className="mt-1 text-sm text-muted">Grammar: {week.grammarBn}</p>
            <ul className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {days.map((d) => {
                const status: DayStatus = user?.progress[d.day]?.status ?? "not_started";
                const isReview = d.type !== "lesson";
                return (
                  <li key={d.day}>
                    <Link
                      href={`/day/${d.day}`}
                      className={`flex h-full flex-col rounded-2xl border-2 p-4 transition hover:-translate-y-0.5 hover:shadow-md ${
                        status === "not_started" && isReview ? "border-dashed border-brand bg-brand-soft" : statusStyle[status]
                      }`}
                    >
                      <span className="flex items-center justify-between text-sm">
                        <span className="font-semibold text-muted">Day {d.day}</span>
                        {statusLabel[status] ? (
                          <span className={`font-semibold ${status === "done" ? "text-good" : "text-warn"}`}>{statusLabel[status]}</span>
                        ) : null}
                      </span>
                      <span className="mt-1 font-semibold">{d.title}</span>
                      <span className="bn text-sm text-muted">{d.titleBn}</span>
                      {d.canDo ? <span className="bn mt-2 border-t border-line pt-2 text-xs text-muted">🎯 {d.canDo}</span> : null}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </section>
        );
      })}
    </div>
  );
}

function Legend({ className, label }: { className: string; label: string }) {
  return (
    <span className="inline-flex items-center gap-2">
      <span className={`h-4 w-4 rounded border-2 ${className}`} />
      {label}
    </span>
  );
}
