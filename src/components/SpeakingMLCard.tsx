"use client";

import Link from "next/link";
import { bnNum as bn } from "@/lib/bn";
import type { CefrCode, SpeakingML } from "@/lib/types";
import { Icon } from "./Icon";
import { SERIES } from "./SpeakingCharts";

const LEVELS: CefrCode[] = ["Pre-A1", "A1", "A2", "B1", "B2", "C1"];
/** The flag colour each level has all over the site. */
const FLAG: Record<CefrCode, number> = { "Pre-A1": 0, A1: 1, A2: 2, B1: 4, B2: 5, C1: 6 };
const VOICE = new Set(["wpm", "pauses", "fillers", "clarity", "pron"]);
const fmtDate = (iso: string) => new Date(iso).toLocaleDateString("bn-BD", { day: "numeric", month: "short" });
const n = (v: number | null, unit: string) => (v == null ? "–" : `${bn(v)}${unit && unit !== "%" ? " " : ""}${unit}`);

/**
 * The level a model trained on every learner's speaking gives, how it moved
 * week by week, what to raise for the next level, the learner's speaking style
 * and what learners of that style who improved did.
 */
export function SpeakingMLCard({ data }: { data: SpeakingML | null }) {
  if (!data) return <div className="h-56 animate-pulse rounded-2xl bg-paper" aria-busy="true" />;
  return (
    <section aria-labelledby="ml-h">
      <h2 id="ml-h" className="text-2xl">
        বলায় আপনি কোন লেভেলে
      </h2>
      {data.ready ? (
        <>
          <p className="text-muted">
            শেষ চার সপ্তাহের {bn(data.window.turns)}টা উত্তর থেকে একটা ML মডেলের হিসাব।
          </p>
          <Ready data={data} />
        </>
      ) : (
        <p className="mt-1 max-w-2xl">
          আর {bn(data.need ?? 1)}টা ইংরেজি উত্তর দিলেই হিসাব শুরু হবে।{" "}
          <Link href="/partner" className="link">
            পার্টনারের সাথে
          </Link>{" "}
          কয়েক মিনিট কথা বললেই হয়ে যাবে।
        </p>
      )}
      <Method data={data} />
    </section>
  );
}

function Ready({ data }: { data: SpeakingML }) {
  const level = data.level!;
  return (
    <div className="mt-5 space-y-10">
      <div className="grid gap-x-12 gap-y-8 lg:grid-cols-[1fr_1.3fr]">
        <div>
          <p className="flex items-center gap-4" data-l={FLAG[level.code]}>
            <span className="rounded-xl bg-flag px-4 pb-1.5 text-5xl leading-tight font-bold">{level.code}</span>
            <span className="text-sm">
              {level.sureBn}
              {data.lastCheck ? (
                <span className="block text-muted">
                  শেষ লেভেল চেকে {data.lastCheck.level} ({fmtDate(data.lastCheck.at)})
                </span>
              ) : null}
            </span>
          </p>
          <Probs probs={level.probs} current={level.code} />
        </div>
        <div className="min-w-0">
          <h3 className="text-lg">সপ্তাহে সপ্তাহে</h3>
          {data.trajectory.length >= 2 ? <Trajectory points={data.trajectory} /> : <p className="text-muted">আরও ক’সপ্তাহ কথা বললে এখানে দেখা যাবে লেভেল কীভাবে বদলাচ্ছে।</p>}
        </div>
      </div>

      {data.next?.plan.length ? (
        <div>
          <h3 className="text-lg">{data.next.level}-তে যেতে যা বাড়াতে হবে</h3>
          <ul className="mt-2 grid border-y-[1.5px] border-line sm:grid-cols-3 sm:divide-x-[1.5px] sm:divide-line">
            {data.next.plan.map((p) => (
              <li key={p.id} className="py-3 max-sm:border-b-[1.5px] max-sm:border-line max-sm:last:border-0 sm:px-5 sm:first:pl-0">
                <p>{p.bn}</p>
                <p className="flex items-center gap-2 text-xl font-bold">
                  <span className="font-normal text-muted">{n(p.from, p.unit)}</span>
                  <Icon name="arrow-right" className="size-4 text-muted" />
                  {n(p.to, p.unit)}
                </p>
              </li>
            ))}
          </ul>
        </div>
      ) : level.code === "C1" ? (
        <p>আপনি সবচেয়ে উঁচু লেভেলে। এখন লক্ষ্য একে ধরে রাখা আর আরও স্বাভাবিক করা।</p>
      ) : null}

      {data.style ? <Style style={data.style} /> : null}
      {data.features ? <Measures features={data.features} next={data.next?.level ?? null} /> : null}
    </div>
  );
}

function Probs({ probs, current }: { probs: { level: CefrCode; p: number }[]; current: CefrCode }) {
  const pct = (p: number) => bn(Math.round(p * 100));
  return (
    <div className="mt-5" role="img" aria-label={`প্রতিটা লেভেলের সম্ভাবনা: ${probs.map((p) => `${p.level} ${pct(p.p)}%`).join(", ")}`}>
      <div className="flex h-24 items-end gap-1.5 border-b-[1.5px] border-line">
        {probs.map((p) => (
          <div key={p.level} data-l={FLAG[p.level]} className="flex flex-1 flex-col items-center justify-end" title={`${p.level}: ${pct(p.p)}%`}>
            <span className="text-xs">{p.p >= 0.05 ? `${pct(p.p)}%` : ""}</span>
            <div className="w-full max-w-9 rounded-t bg-flag" style={{ height: `${Math.max(2, p.p * 72)}px` }} />
          </div>
        ))}
      </div>
      <div className="mt-1 flex gap-1.5">
        {probs.map((p) => (
          <span key={p.level} className={`flex-1 text-center text-xs ${p.level === current ? "font-bold" : "text-muted"}`}>
            {p.level}
          </span>
        ))}
      </div>
    </div>
  );
}

/** Expected level (0 Pre-A1 … 5 C1) week by week. */
function Trajectory({ points }: { points: SpeakingML["trajectory"] }) {
  const W = 420;
  const H = 150;
  const m = { l: 48, r: 12, t: 10, b: 24 };
  const lo = Math.max(0, Math.floor(Math.min(...points.map((p) => p.expected))));
  const hi = Math.min(5, Math.ceil(Math.max(...points.map((p) => p.expected))));
  const top = hi === lo ? Math.min(5, hi + 1) : hi;
  const bottom = hi === lo ? Math.max(0, lo - 1) : lo;
  const X = (i: number) => m.l + (i / Math.max(1, points.length - 1)) * (W - m.l - m.r);
  const Y = (v: number) => m.t + (1 - (v - bottom) / Math.max(1, top - bottom)) * (H - m.t - m.b);
  const ticks = Array.from({ length: top - bottom + 1 }, (_, k) => bottom + k);
  const path = points.map((p, i) => `${i ? "L" : "M"}${X(i).toFixed(1)},${Y(p.expected).toFixed(1)}`).join(" ");
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="mt-2 w-full max-w-xl" role="img" aria-label={points.map((p) => `${fmtDate(p.date)} ${p.level}`).join(", ")}>
      {ticks.map((t) => (
        <g key={t}>
          <line x1={m.l} x2={W - m.r} y1={Y(t)} y2={Y(t)} stroke="var(--color-line)" />
          <text x={m.l - 8} y={Y(t) + 4} textAnchor="end" fontSize="12" fill="var(--color-muted)">
            {LEVELS[t]}
          </text>
        </g>
      ))}
      <path d={path} pathLength={100} strokeDasharray="100" className="draw" fill="none" stroke={SERIES} strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
      {points.map((p, i) => (
        <g key={p.date}>
          <title>{`${fmtDate(p.date)}: ${p.level}, ${bn(p.turns)}টা উত্তর`}</title>
          <circle cx={X(i)} cy={Y(p.expected)} r="12" fill="transparent" />
          <circle cx={X(i)} cy={Y(p.expected)} r="4" fill={SERIES} stroke="white" strokeWidth="2" />
        </g>
      ))}
      <text x={m.l} y={H - 5} fontSize="12" fill="var(--color-muted)">
        {fmtDate(points[0].date)}
      </text>
      <text x={W - m.r} y={H - 5} textAnchor="end" fontSize="12" fill="var(--color-muted)">
        {fmtDate(points.at(-1)!.date)}
      </text>
    </svg>
  );
}

function Fold({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <details className="group border-y-[1.5px] border-line">
      <summary className="flex list-none items-center justify-between gap-3 py-3 font-bold">
        {title}
        <Icon name="down" className="transition group-open:rotate-180" />
      </summary>
      <div className="overflow-x-auto pb-4">{children}</div>
    </details>
  );
}

function Measures({ features, next }: { features: NonNullable<SpeakingML["features"]>; next: CefrCode | null }) {
  return (
    <Fold title={`${bn(features.length)}টা মাপে আপনি আর ${next ?? "উঁচু"} লেভেলের শিক্ষার্থী`}>
      <table className="table-plain min-w-[34rem]">
        <thead>
          <tr>
            <th>মাপ</th>
            <th>আপনার</th>
            <th>{next ?? "উঁচু লেভেল"}-এ সাধারণত</th>
            <th />
          </tr>
        </thead>
        <tbody>
          {features.map((f) => {
            const reached = f.value != null && f.typicalNext != null && (f.lower ? f.value <= f.typicalNext : f.value >= f.typicalNext);
            return (
              <tr key={f.id}>
                <td>{f.bn}</td>
                <td className="font-bold">{n(f.value, f.unit)}</td>
                <td>{n(f.typicalNext, f.unit)}</td>
                <td className={f.value == null ? "text-muted" : reached ? "font-bold text-good" : ""}>
                  {f.value == null ? (VOICE.has(f.id) ? "মাইকে বললে মাপা যাবে" : "আরও উত্তর লাগবে") : reached ? "হয়ে গেছে" : f.lower ? "কমাতে হবে" : "বাড়াতে হবে"}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </Fold>
  );
}

function Style({ style }: { style: NonNullable<SpeakingML["style"]> }) {
  const { peers } = style;
  return (
    <div className="grid gap-x-12 gap-y-8 lg:grid-cols-2">
      <div>
        <h3 className="text-lg">আপনার বলার ধরন: {style.nameBn}</h3>
        <p className="mt-1">{style.descBn}</p>
        <p className="mt-2 font-bold">{style.tipBn}</p>
        <ul className="mt-4 space-y-2" aria-label="পাঁচটা দিক, আপনার নিজের গড়ের তুলনায়">
          {style.axes.map((a) => (
            <li key={a.id} className="grid grid-cols-[7rem_1fr] items-center gap-3 text-sm">
              <span>{a.bn}</span>
              {a.value == null ? (
                <span className="text-muted">এখনো তথ্য নেই</span>
              ) : (
                <span className="relative h-3 bg-paper" title={a.value > 0 ? "আপনার শক্তি" : "এখানে একটু পিছিয়ে"}>
                  <span
                    className={`absolute inset-y-0 ${a.value >= 0 ? "left-1/2 rounded-r bg-good" : "right-1/2 rounded-l bg-flag"}`}
                    style={{ width: `${Math.min(50, (Math.abs(a.value) / 2) * 50)}%` }}
                  />
                  <span className="absolute -inset-y-1 left-1/2 w-[1.5px] bg-ink" aria-hidden />
                </span>
              )}
            </li>
          ))}
        </ul>
        <p className="mt-2 text-sm text-muted">মাঝের দাগ আপনার গড়। ডানে আপনার শক্তি, বাঁয়ে যেখানে পিছিয়ে।</p>
      </div>
      <div>
        <h3 className="text-lg">আপনার মতো যাঁরা এগিয়েছেন</h3>
        {peers && peers.acts.length ? (
          <>
            <p className="mt-1">
              {bn(peers.n)} জনের মধ্যে যে {bn(peers.gainers)} জন আট সপ্তাহে সবচেয়ে এগিয়েছেন, তাঁরা এগুলো বেশি করেছেন:
            </p>
            <table className="table-plain mt-2">
              <thead>
                <tr>
                  <th />
                  <th>তাঁরা</th>
                  <th>অন্যরা</th>
                  <th>আপনি</th>
                </tr>
              </thead>
              <tbody>
                {peers.acts.map((a) => (
                  <tr key={a.id}>
                    <td>{a.bn}</td>
                    <td className="font-bold">{n(a.gainers, a.unit)}</td>
                    <td>{n(a.others, a.unit)}</td>
                    <td className={a.you >= a.gainers ? "font-bold text-good" : ""}>{n(a.you, a.unit)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </>
        ) : (
          <p className="mt-1 text-muted">আরও শিক্ষার্থীর আট সপ্তাহের হিসাব জমলে এখানে দেখা যাবে তাঁরা কী আলাদা করেছেন।</p>
        )}
      </div>
    </div>
  );
}

function Method({ data }: { data: SpeakingML }) {
  const q = data.model.quality;
  return (
    <details className="group mt-4 text-sm">
      <summary className="flex w-fit list-none items-center gap-2 font-bold text-muted hover:text-ink">
        হিসাবটা কীভাবে হয়
        <Icon name="down" className="size-4 transition group-open:rotate-180" />
      </summary>
      <div className="mt-2 max-w-3xl space-y-2">
        <p>
          বাক্যের দৈর্ঘ্য, নির্ভুলতা, শব্দের বৈচিত্র্য, গতি, থামা, উচ্চারণ, এরকম বারোটা মাপ থেকে মডেল (ordinal logistic regression) প্রতিটা লেভেলের সম্ভাবনা বের করে। কোন মাপের কত ওজন, সেটা শেখে সবার লেভেল চেকের ফল থেকে।
        </p>
        <p>বলার ধরন বের হয় মিল আছে এমন শিক্ষার্থীদের একসাথে করে (k-means)। তাঁরা যা করেছেন তা আপনারও কাজে লাগবে, এমন নিশ্চয়তা নেই, তবে চেষ্টা করে দেখার মতো।</p>
        <p className="text-muted">
          {data.model.trained ? `এখন ${bn(data.model.labels.rows)}টা লেভেল চেক থেকে শেখা।` : "এখনো যথেষ্ট লেভেল চেক জমেনি, তাই শুরুর হিসাবে চলছে।"}
          {q ? ` ${bn(q.n)}টা চেকে মিলিয়ে দেখা গেছে, ঠিক লেভেল বলেছে ${bn(Math.round(q.model.exact * 100))}% বার, এক লেভেলের মধ্যে ${bn(Math.round(q.model.within1 * 100))}%।` : ""}
        </p>
      </div>
    </details>
  );
}
