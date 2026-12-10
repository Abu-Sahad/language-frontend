"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { getSpeaking } from "@/lib/api";
import type { SpeakingProgress, SpeakingWeek } from "@/lib/types";
import { WeeklyPlan } from "./WeeklyPlan";

// Dashboard: how the learner's speaking is growing. The latest level check
// (with earlier ones), and per week: answers given to the AI, how long they
// were and how many needed no correction.

const bn = (n: number) => n.toLocaleString("bn-BD");
/** Share of corrected-free answers among those the AI judged (level-check answers are not judged). */
const judgedOf = (w: SpeakingWeek) => w.judged ?? w.answers;
const pct = (w: SpeakingWeek) => (judgedOf(w) ? Math.round((w.clean / judgedOf(w)) * 100) : 0);
const shortDate = (iso: string) => new Date(`${iso}T00:00:00`).toLocaleDateString("bn-BD", { day: "numeric", month: "short" });

function Delta({ now, before, unit = "" }: { now: number; before: number; unit?: string }) {
  if (!before || now === before) return null;
  const up = now > before;
  return (
    <span className={`text-xs font-semibold ${up ? "text-good" : "text-bad"}`}>
      {up ? "▲" : "▼"} {bn(Math.abs(Math.round((now - before) * 10) / 10))}
      {unit}
    </span>
  );
}

export function SpeakingProgressCard({ userId }: { userId: string }) {
  const [data, setData] = useState<SpeakingProgress | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    getSpeaking(userId).then(
      (d) => alive && setData(d),
      (e: Error) => alive && setError(e.message)
    );
    return () => {
      alive = false;
    };
  }, [userId]);

  if (error) return null;
  if (!data) return <div className="card h-56 animate-pulse" aria-busy="true" />;

  const latest = data.checks[0];
  const daysSince = latest ? Math.floor((new Date().getTime() - new Date(latest.at).getTime()) / 86_400_000) : null;
  const due = daysSince === null || daysSince >= 7;
  const weeks = data.weeks;
  const thisWeek = weeks.at(-1)!;
  const lastWeek = weeks.at(-2);
  const max = Math.max(10, ...weeks.map((w) => w.answers));
  const any = weeks.some((w) => w.answers > 0);

  return (
    <section className="card">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="text-lg font-semibold">🗣️ মুখে বলার অগ্রগতি</h2>
        <p className="bn text-sm text-muted">শিক্ষকের ক্লাস, পার্টনারের কল আর চ্যাটে দেওয়া ইংরেজি উত্তর থেকে</p>
        <Link href="/speaking" className="text-sm font-semibold text-brand hover:underline">
          📈 পুরো বিশ্লেষণ ও রিপোর্ট →
        </Link>
      </div>

      <div className="mt-4 grid gap-5 lg:grid-cols-[1fr_1.6fr]">
        {/* Level check */}
        <div className="rounded-2xl bg-violet-soft p-4">
          {latest ? (
            <>
              <p className="text-sm text-muted">শেষ লেভেল চেক · {daysSince === 0 ? "আজ" : `${bn(daysSince ?? 0)} দিন আগে`}</p>
              <p className="mt-1 text-5xl font-black text-violet">{latest.level}</p>
              {data.checks.length > 1 ? (
                <p className="mt-1 text-sm" aria-label="আগের লেভেল চেক">
                  {[...data.checks]
                    .slice(0, 5)
                    .reverse()
                    .map((c) => c.level)
                    .join(" → ")}
                </p>
              ) : null}
              <p className="bn mt-2 line-clamp-3 text-sm text-ink/80">{latest.report.summary}</p>
            </>
          ) : (
            <>
              <p className="text-lg font-bold">আপনার লেভেল এখনো মাপা হয়নি</p>
              <p className="bn mt-1 text-sm text-muted">৫ মিনিটে ৭টা প্রশ্ন। ম্যাডাম জানাবেন আপনি A1, A2 নাকি B1-এ আছেন।</p>
            </>
          )}
          <Link href="/teacher?lesson=check" className={`mt-3 ${due ? "btn-primary" : "btn-ghost"}`}>
            🎯 {latest ? (due ? "এই সপ্তাহের লেভেল চেক দিন" : "আবার লেভেল চেক") : "প্রথম লেভেল চেক দিন"}
          </Link>
        </div>

        {/* Weekly answers */}
        <div>
          <div className="grid grid-cols-3 gap-2">
            <div className="rounded-xl bg-paper p-3">
              <p className="text-2xl font-bold">{bn(thisWeek.answers)}</p>
              <p className="text-xs text-muted">এই সপ্তাহে উত্তর</p>
              <Delta now={thisWeek.answers} before={lastWeek?.answers ?? 0} />
            </div>
            <div className="rounded-xl bg-paper p-3">
              <p className="text-2xl font-bold">{bn(thisWeek.avgWords)}</p>
              <p className="text-xs text-muted">গড়ে শব্দ / উত্তর</p>
              <Delta now={thisWeek.avgWords} before={lastWeek?.avgWords ?? 0} />
            </div>
            <div className="rounded-xl bg-paper p-3">
              <p className="text-2xl font-bold">{judgedOf(thisWeek) ? `${bn(pct(thisWeek))}%` : "—"}</p>
              <p className="text-xs text-muted">ভুল ছাড়া</p>
              <Delta now={pct(thisWeek)} before={lastWeek && judgedOf(lastWeek) ? pct(lastWeek) : 0} unit="%" />
            </div>
          </div>

          {any ? (
            <>
              <p className="mt-4 text-sm font-medium">প্রতি সপ্তাহে কতগুলো ইংরেজি উত্তর দিয়েছেন</p>
              <div className="relative mt-2 h-28">
                <div className="absolute inset-0 flex items-end gap-2" role="img" aria-label={`গত ${bn(weeks.length)} সপ্তাহের উত্তর`}>
                  {weeks.map((w) => (
                    <div key={w.from} className="group relative flex h-full flex-1 items-end">
                      <div
                        className={`w-full rounded-t-[4px] ${w.answers ? "bg-violet group-hover:brightness-110" : "bg-line"}`}
                        style={{ height: w.answers ? `${Math.max(4, (w.answers / max) * 100)}%` : "2px" }}
                      />
                      <div className="pointer-events-none absolute bottom-full left-1/2 z-10 mb-1 hidden -translate-x-1/2 rounded-lg bg-ink px-2 py-1 text-xs whitespace-nowrap text-white group-hover:block">
                        {shortDate(w.from)}–{shortDate(w.to)}: {bn(w.answers)}টা উত্তর · গড়ে {bn(w.avgWords)} শব্দ · {bn(pct(w))}% ভুল ছাড়া
                      </div>
                    </div>
                  ))}
                </div>
              </div>
              <div className="mt-1 flex justify-between border-t border-line pt-1 text-[11px] text-muted">
                <span>{shortDate(weeks[0].from)}</span>
                <span>এই সপ্তাহ</span>
              </div>
              <details className="mt-2 text-sm">
                <summary className="cursor-pointer text-muted">টেবিল হিসেবে দেখুন</summary>
                <table className="table-plain mt-2">
                  <thead>
                    <tr>
                      <th>সপ্তাহ</th>
                      <th>উত্তর</th>
                      <th>গড় শব্দ</th>
                      <th>ভুল ছাড়া</th>
                    </tr>
                  </thead>
                  <tbody>
                    {weeks.map((w) => (
                      <tr key={w.from}>
                        <td>
                          {shortDate(w.from)}–{shortDate(w.to)}
                        </td>
                        <td>{bn(w.answers)}</td>
                        <td>{bn(w.avgWords)}</td>
                        <td>{judgedOf(w) ? `${bn(pct(w))}%` : "—"}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </details>
            </>
          ) : (
            <p className="bn mt-4 rounded-xl bg-paper p-3 text-sm text-muted">
              এখনো কোনো ইংরেজি উত্তর নেই।{" "}
              <Link href="/teacher" className="font-semibold text-brand underline">
                শিক্ষকের ক্লাস
              </Link>{" "}
              বা{" "}
              <Link href="/partner" className="font-semibold text-brand underline">
                পার্টনারের সাথে কথা
              </Link>{" "}
              শুরু করলে এখানে সপ্তাহে সপ্তাহে উন্নতি দেখাবে।
            </p>
          )}
        </div>
      </div>

      {latest?.report.plan?.length ? (
        <div className="mt-5 border-t border-line pt-4">
          <WeeklyPlan items={latest.report.plan} />
        </div>
      ) : null}
    </section>
  );
}
