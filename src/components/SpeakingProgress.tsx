"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { getSpeaking } from "@/lib/api";
import { bnNum as bn } from "@/lib/bn";
import type { SpeakingProgress, SpeakingWeek } from "@/lib/types";
import { Figures } from "./Figures";
import { ColumnChart } from "./SpeakingCharts";
import { WeeklyPlan } from "./WeeklyPlan";

// On the learner's own page: the latest level check, and per week the answers
// given to the AI, how long they were and how many needed no correction.

/** Answers the AI judged (those of a level check are not judged). */
const judgedOf = (w: SpeakingWeek) => w.judged ?? w.answers;
const pct = (w: SpeakingWeek) => (judgedOf(w) ? Math.round((w.clean / judgedOf(w)) * 100) : 0);

function Change({ now, before, unit = "" }: { now: number; before: number; unit?: string }) {
  if (!before || now === before) return null;
  const up = now > before;
  return (
    <span className={up ? "text-good" : "text-bad"}>
      আগের সপ্তাহের চেয়ে {up ? "+" : "−"}
      {bn(Math.abs(Math.round((now - before) * 10) / 10))}
      {unit}
    </span>
  );
}

export function SpeakingProgressCard({ userId }: { userId: string }) {
  const [data, setData] = useState<SpeakingProgress | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let alive = true;
    getSpeaking(userId).then(
      (d) => alive && setData(d),
      () => alive && setFailed(true)
    );
    return () => {
      alive = false;
    };
  }, [userId]);

  if (failed) return null;
  if (!data) return <div className="h-56 animate-pulse rounded-2xl bg-paper" aria-busy="true" />;

  const latest = data.checks[0];
  const daysSince = latest ? Math.floor((new Date().getTime() - new Date(latest.at).getTime()) / 86_400_000) : null;
  const due = daysSince === null || daysSince >= 7;
  const { weeks } = data;
  const now = weeks.at(-1)!;
  const before = weeks.at(-2);
  const any = weeks.some((w) => w.answers > 0);

  return (
    <section data-l="1" aria-labelledby="speak-progress">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 id="speak-progress" className="text-xl">
          মুখে বলার অগ্রগতি
        </h2>
        <Link href="/speaking" className="link text-sm">
          পুরো হিসাব ও রিপোর্ট
        </Link>
      </div>
      <div className="mt-3 grid gap-8 lg:grid-cols-[1fr_1.7fr]">
        <div>
          {latest ? (
            <>
              <p className="flex items-center gap-3">
                <span className="rounded-xl bg-flag px-3 pb-1 text-4xl leading-tight font-bold">{latest.level}</span>
                <span className="text-sm leading-snug text-muted">
                  শেষ লেভেল চেক
                  <br />
                  {daysSince === 0 ? "আজ" : `${bn(daysSince ?? 0)} দিন আগে`}
                </span>
              </p>
              {data.checks.length > 1 ? (
                <p className="mt-2 text-sm">
                  আগেরগুলো:{" "}
                  {data.checks
                    .slice(1, 5)
                    .map((c) => c.level)
                    .join(", ")}
                </p>
              ) : null}
              <p className="mt-2 line-clamp-3">{latest.report.summary}</p>
            </>
          ) : (
            <>
              <p className="font-bold">বলায় আপনার লেভেল এখনো মাপা হয়নি</p>
              <p>সাতটা প্রশ্ন, পাঁচ মিনিট। শেষে ম্যাডাম জানাবেন আপনি কোন লেভেলে।</p>
            </>
          )}
          <Link href="/teacher?lesson=check" className={`mt-3 ${due ? "btn-primary" : "btn-ghost"}`}>
            {latest ? "আবার লেভেল চেক" : "লেভেল চেক দিন"}
          </Link>
        </div>
        <div className="min-w-0">
          <Figures
            label="এই সপ্তাহে"
            cols="grid-cols-1 sm:grid-cols-3"
            items={[
              { label: "এই সপ্তাহে উত্তর", value: bn(now.answers), sub: <Change now={now.answers} before={before?.answers ?? 0} /> },
              { label: "উত্তরে গড়ে শব্দ", value: bn(now.avgWords), sub: <Change now={now.avgWords} before={before?.avgWords ?? 0} /> },
              { label: "ভুল ছাড়া", value: judgedOf(now) ? `${bn(pct(now))}%` : "–", sub: <Change now={pct(now)} before={before && judgedOf(before) ? pct(before) : 0} unit="%" /> },
            ]}
          />
          {any ? (
            <div className="mt-5">
              <p className="font-bold">সপ্তাহে কতগুলো ইংরেজি উত্তর দিয়েছেন</p>
              <ColumnChart points={weeks.map((w) => ({ date: w.from, value: w.answers }))} from={weeks[0].from} to={now.from} label="উত্তর" unit="টা" every={7} />
            </div>
          ) : (
            <p className="mt-4">
              এখনো কোনো ইংরেজি উত্তর নেই।{" "}
              <Link href="/partner" className="link">
                পার্টনারের সাথে কথা
              </Link>{" "}
              বললে এখানে সপ্তাহে সপ্তাহে উন্নতি দেখা যাবে।
            </p>
          )}
        </div>
      </div>
      {latest?.report.plan?.length ? (
        <div className="mt-6">
          <WeeklyPlan items={latest.report.plan} />
        </div>
      ) : null}
    </section>
  );
}
