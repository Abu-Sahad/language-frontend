"use client";

import Link from "next/link";
import { bnNum } from "@/lib/bn";
import type { CefrCode, SpeakingML } from "@/lib/types";

const LEVELS: CefrCode[] = ["Pre-A1", "A1", "A2", "B1", "B2", "C1"];
const LEVEL_BN: Record<CefrCode, string> = { "Pre-A1": "একদম শুরু", A1: "শুরুর স্তর", A2: "প্রাথমিক", B1: "মাঝারি", B2: "দক্ষ", C1: "উন্নত" };
const VOICE = new Set(["wpm", "pauses", "fillers", "clarity", "pron"]);
const fmtDate = (iso: string) => new Date(iso).toLocaleDateString("bn-BD", { day: "numeric", month: "short" });
const n = (v: number | null, unit: string) => (v == null ? "—" : `${v}${unit && unit !== "%" ? " " : ""}${unit}`);

/**
 * The speaking ML analysis: the level a model trained on every learner's
 * speaking gives, how it moved week by week, what to raise for the next level,
 * the learner's speaking style and what learners of that style who improved did.
 */
export function SpeakingMLCard({ data }: { data: SpeakingML | null }) {
  if (!data) return <div className="card h-56 animate-pulse" aria-busy="true" />;
  return (
    <section className="card space-y-6" aria-labelledby="ml-h">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <div>
          <p className="eyebrow">ML · সব শিক্ষার্থীর ডেটা থেকে শেখা</p>
          <h2 id="ml-h" className="mt-1 text-xl font-bold">
            🧠 আপনার কথা বলার ML বিশ্লেষণ
          </h2>
        </div>
        <span className="text-xs text-muted">
          শেষ ৪ সপ্তাহ · {bnNum(data.window.turns)}টা উত্তর{data.window.minutes ? ` · মাইকে ${bnNum(data.window.minutes)} মি.` : ""}
        </span>
      </div>

      {!data.ready ? (
        <div className="rounded-2xl bg-paper p-4">
          <p className="bn font-semibold">আরও {bnNum(data.need ?? 1)}টা ইংরেজি উত্তর দিলে ML বিশ্লেষণ শুরু হবে।</p>
          <p className="bn mt-1 text-sm text-muted">শেষ ৪ সপ্তাহে অন্তত ৫টা উত্তর লাগে — শিক্ষকের ক্লাসে বা পার্টনারের সাথে কয়েক মিনিট কথা বলুন।</p>
          <div className="mt-3 flex flex-wrap gap-2">
            <Link href="/teacher" className="btn-primary text-sm">
              👩‍🏫 ক্লাসে যান
            </Link>
            <Link href="/partner" className="btn-ghost text-sm">
              📞 পার্টনার
            </Link>
          </div>
        </div>
      ) : (
        <Ready data={data} />
      )}

      <Method data={data} />
    </section>
  );
}

function Ready({ data }: { data: SpeakingML }) {
  const level = data.level!;
  return (
    <>
      <div className="grid gap-6 lg:grid-cols-[1fr_1.3fr]">
        <div>
          <p className="text-sm text-muted">মডেলের আন্দাজে আপনার speaking লেভেল</p>
          <p className="mt-1 flex items-baseline gap-2">
            <span className="text-4xl font-bold">{level.code}</span>
            <span className="bn text-lg">{LEVEL_BN[level.code]}</span>
          </p>
          <p className="bn text-sm text-muted">{level.sureBn}</p>
          <Probs probs={level.probs} current={level.code} />
          <p className="bn mt-2 text-xs text-muted">
            তুলনায়: পুরনো নিয়মে {data.ruleLevel ?? "—"}
            {data.lastCheck ? ` · শেষ লেভেল পরীক্ষা ${data.lastCheck.level} (${fmtDate(data.lastCheck.at)})` : " · লেভেল পরীক্ষা এখনো দেননি"}
          </p>
        </div>
        <div>
          <p className="text-sm font-semibold">সপ্তাহে সপ্তাহে লেভেল (প্রতিটা বিন্দু তার আগের ৪ সপ্তাহের কথা থেকে)</p>
          {data.trajectory.length >= 2 ? (
            <Trajectory points={data.trajectory} />
          ) : (
            <p className="bn mt-2 text-sm text-muted">আরও ক&apos;সপ্তাহ কথা বললে এখানে লেভেলের ধারা দেখা যাবে।</p>
          )}
        </div>
      </div>

      {data.next?.plan.length ? (
        <div className="rounded-2xl border border-brand/30 bg-brand-soft p-4">
          <h3 className="font-bold">🎯 {data.next.level}-তে পৌঁছাতে যা বাড়াতে হবে</h3>
          <p className="bn mt-1 text-sm text-muted">মডেল হিসাব করেছে কোন মাপগুলোর ওজন বেশি আর কোথায় আপনার জায়গা আছে — এই তিনটে একসাথে এতটা হলে আপনি পরের লেভেলের সীমা পার হবেন।</p>
          <ul className="mt-3 grid gap-3 sm:grid-cols-3">
            {data.next.plan.map((p) => (
              <li key={p.id} className="rounded-xl bg-white p-3">
                <p className="bn text-sm font-semibold">{p.bn}</p>
                <p className="mt-1 text-lg">
                  {n(p.from, p.unit)} <span className="text-muted">→</span> <b className="text-brand">{n(p.to, p.unit)}</b>
                </p>
                <p className="bn text-xs text-muted">{p.lower ? "কমাতে হবে" : "বাড়াতে হবে"}</p>
              </li>
            ))}
          </ul>
        </div>
      ) : level.code === "C1" ? (
        <p className="bn rounded-2xl bg-good-soft p-4 text-good">আপনি সবচেয়ে উঁচু লেভেলে — এখন লক্ষ্য একে ধরে রাখা আর আরও স্বাভাবিক করা।</p>
      ) : null}

      {data.features ? <Measures features={data.features} next={data.next?.level ?? null} /> : null}

      {data.style ? <Style style={data.style} /> : null}
    </>
  );
}

function Probs({ probs, current }: { probs: { level: CefrCode; p: number }[]; current: CefrCode }) {
  return (
    <div className="mt-3" role="img" aria-label={`প্রতিটা লেভেলের সম্ভাবনা: ${probs.map((p) => `${p.level} ${Math.round(p.p * 100)}%`).join(", ")}`}>
      <div className="flex h-24 items-end gap-1.5">
        {probs.map((p) => (
          <div key={p.level} className="flex flex-1 flex-col items-center justify-end" title={`${p.level}: ${Math.round(p.p * 100)}%`}>
            <span className="text-xs tabular-nums text-muted">{p.p >= 0.05 ? `${Math.round(p.p * 100)}%` : ""}</span>
            <div className={`w-full rounded-t ${p.level === current ? "bg-brand" : "bg-brand/25"}`} style={{ height: `${Math.max(2, p.p * 72)}px` }} />
          </div>
        ))}
      </div>
      <div className="mt-1 flex gap-1.5 border-t border-line pt-1">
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
  const W = 360;
  const H = 150;
  const m = { l: 44, r: 12, t: 10, b: 22 };
  const lo = Math.max(0, Math.floor(Math.min(...points.map((p) => p.expected))) - 0);
  const hi = Math.min(5, Math.ceil(Math.max(...points.map((p) => p.expected))) + 0);
  const top = hi === lo ? Math.min(5, hi + 1) : hi;
  const bottom = hi === lo ? Math.max(0, lo - 1) : lo;
  const X = (i: number) => m.l + (points.length === 1 ? 0 : (i / (points.length - 1)) * (W - m.l - m.r));
  const Y = (v: number) => m.t + (1 - (v - bottom) / Math.max(1, top - bottom)) * (H - m.t - m.b);
  const ticks = Array.from({ length: top - bottom + 1 }, (_, k) => bottom + k);
  const path = points.map((p, i) => `${i ? "L" : "M"}${X(i).toFixed(1)},${Y(p.expected).toFixed(1)}`).join(" ");
  const last = points.at(-1)!;
  const first = points[0];
  const change = Math.round((last.expected - first.expected) * 10) / 10;
  return (
    <figure className="mt-2">
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label={`লেভেলের ধারা: ${points.map((p) => `${fmtDate(p.date)} ${p.level}`).join(", ")}`}>
        {ticks.map((t) => (
          <g key={t}>
            <line x1={m.l} x2={W - m.r} y1={Y(t)} y2={Y(t)} stroke="currentColor" className="text-line" strokeWidth="1" />
            <text x={m.l - 6} y={Y(t) + 4} textAnchor="end" className="fill-muted text-[11px]">
              {LEVELS[t]}
            </text>
          </g>
        ))}
        <path d={path} fill="none" stroke="var(--color-brand)" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
        {points.map((p, i) => (
          <g key={p.date}>
            <circle cx={X(i)} cy={Y(p.expected)} r="4" fill="var(--color-brand)" stroke="white" strokeWidth="2">
              <title>{`${fmtDate(p.date)}: ${p.level} (${p.expected.toFixed(2)}) · ${p.turns}টা উত্তর`}</title>
            </circle>
            <circle cx={X(i)} cy={Y(p.expected)} r="12" fill="transparent">
              <title>{`${fmtDate(p.date)}: ${p.level} (${p.expected.toFixed(2)}) · ${p.turns}টা উত্তর`}</title>
            </circle>
          </g>
        ))}
        <text x={X(0)} y={H - 4} className="fill-muted text-[11px]">
          {fmtDate(first.date)}
        </text>
        <text x={X(points.length - 1)} y={H - 4} textAnchor="end" className="fill-muted text-[11px]">
          {fmtDate(last.date)}
        </text>
      </svg>
      <figcaption className="bn text-xs text-muted">
        {change > 0.1 ? `▲ এই সময়ে ${change} লেভেল এগিয়েছেন` : change < -0.1 ? `▼ এই সময়ে ${-change} লেভেল পিছিয়েছেন` : "এই সময়ে প্রায় একই জায়গায়"} (১ = পুরো এক লেভেল)
      </figcaption>
    </figure>
  );
}

function Measures({ features, next }: { features: NonNullable<SpeakingML["features"]>; next: CefrCode | null }) {
  const anyLearners = features.some((f) => f.typicalFrom === "learners");
  return (
    <details className="group">
      <summary className="cursor-pointer font-semibold">📏 ১২টা মাপ: আপনি বনাম {next ?? "উঁচু"} লেভেলের শিক্ষার্থী</summary>
      <div className="mt-3 overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-line text-left text-muted">
              <th className="py-1.5 pr-3 font-medium">মাপ</th>
              <th className="py-1.5 pr-3 text-right font-medium">আপনার</th>
              <th className="py-1.5 pr-3 text-right font-medium">{next ?? "—"}-তে সাধারণত</th>
              <th className="py-1.5 font-medium">অবস্থা</th>
            </tr>
          </thead>
          <tbody>
            {features.map((f) => {
              const reached = f.value != null && f.typicalNext != null && (f.lower ? f.value <= f.typicalNext : f.value >= f.typicalNext);
              return (
                <tr key={f.id} className="border-b border-line/60">
                  <td className="bn py-1.5 pr-3">{f.bn}</td>
                  <td className="py-1.5 pr-3 text-right tabular-nums">{n(f.value, f.unit)}</td>
                  <td className="py-1.5 pr-3 text-right tabular-nums text-muted">{n(f.typicalNext, f.unit)}</td>
                  <td className="bn py-1.5 text-xs">
                    {f.value == null ? (
                      <span className="text-muted">{VOICE.has(f.id) ? "মাইকে বললে মাপা যাবে" : "আরও উত্তর লাগবে"}</span>
                    ) : reached ? (
                      <span className="text-good">✓ পৌঁছে গেছেন</span>
                    ) : (
                      <span className="text-warn">{f.lower ? "▼ কমাতে হবে" : "▲ বাড়াতে হবে"}</span>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
        <p className="bn mt-2 text-xs text-muted">
          “সাধারণত” = {anyLearners ? "মডেল যাদের ওই লেভেলে রাখে, সেই আসল শিক্ষার্থীদের গড় (কোথাও ৫ জনের কম হলে মডেলের হিসাব)" : "মডেলের হিসাবে ওই লেভেলের মাঝামাঝি একজন শিক্ষার্থী"}।
        </p>
      </div>
    </details>
  );
}

function Style({ style }: { style: NonNullable<SpeakingML["style"]> }) {
  const peers = style.peers;
  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <div>
        <h3 className="font-bold">🧭 আপনার কথা বলার ধরন: {style.nameBn}</h3>
        <p className="bn mt-1 text-sm">{style.descBn}</p>
        <p className="bn mt-2 rounded-xl bg-paper p-3 text-sm">
          <b>পরামর্শ:</b> {style.tipBn}
        </p>
        <ul className="mt-3 space-y-1.5" aria-label="আপনার পাঁচটা দিক, আপনার নিজের গড়ের তুলনায়">
          {style.axes.map((a) => (
            <li key={a.id} className="grid grid-cols-[6.5rem_1fr_3rem] items-center gap-2 text-sm">
              <span className="bn">{a.bn}</span>
              {a.value == null ? (
                <span className="bn col-span-2 text-xs text-muted">তথ্য নেই{a.id === "fluency" || a.id === "pronunciation" ? " — মাইকে বলুন" : ""}</span>
              ) : (
                <>
                  <span className="relative h-2.5 rounded-full bg-line/60" title={`${a.value > 0 ? "+" : ""}${a.value}`}>
                    <span className="absolute inset-y-0 left-1/2 w-px bg-muted/60" aria-hidden />
                    <span
                      className={`absolute inset-y-0 rounded-full ${a.value >= 0 ? "bg-good" : "bg-warn"}`}
                      style={a.value >= 0 ? { left: "50%", width: `${Math.min(50, (a.value / 2) * 50)}%` } : { right: "50%", width: `${Math.min(50, (-a.value / 2) * 50)}%` }}
                    />
                  </span>
                  <span className="text-right text-xs tabular-nums text-muted">{a.value > 0 ? `+${a.value}` : a.value}</span>
                </>
              )}
            </li>
          ))}
        </ul>
        <p className="bn mt-1 text-xs text-muted">মাঝের দাগ = আপনার নিজের গড়; ডানে = আপনার শক্তি, বাঁয়ে = যেখানে পিছিয়ে (সব শিক্ষার্থীর তুলনায় মাপা)।</p>
      </div>
      <div>
        <h3 className="font-bold">👥 আপনার মতো শিক্ষার্থীরা কী করে এগিয়েছে</h3>
        {peers && peers.acts.length ? (
          <>
            <p className="bn mt-1 text-sm">
              {peers.group === "style" ? `“${style.nameBn}” ধরনের` : "সব"} {bnNum(peers.n)} জন শিক্ষার্থীর মধ্যে যে {bnNum(peers.gainers)} জন ৮ সপ্তাহে সবচেয়ে বেশি এগিয়েছেন, তাঁরা
              অন্যদের চেয়ে বেশি করেছেন:
            </p>
            <table className="mt-2 w-full text-sm">
              <thead>
                <tr className="border-b border-line text-left text-muted">
                  <th className="py-1.5 pr-2 font-medium" />
                  <th className="py-1.5 pr-2 text-right font-medium">এগিয়ে যাওয়ারা</th>
                  <th className="py-1.5 pr-2 text-right font-medium">অন্যরা</th>
                  <th className="py-1.5 text-right font-medium">আপনি</th>
                </tr>
              </thead>
              <tbody>
                {peers.acts.map((a) => (
                  <tr key={a.id} className="border-b border-line/60">
                    <td className="bn py-1.5 pr-2">{a.bn}</td>
                    <td className="py-1.5 pr-2 text-right font-semibold tabular-nums">{n(a.gainers, a.unit)}</td>
                    <td className="py-1.5 pr-2 text-right tabular-nums text-muted">{n(a.others, a.unit)}</td>
                    <td className={`py-1.5 text-right tabular-nums ${a.you >= a.gainers ? "text-good" : ""}`}>{n(a.you, a.unit)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <p className="bn mt-2 text-xs text-muted">এটা সম্পর্ক, নিশ্চিত কারণ নয় — তবে যা অন্যদের কাজে লেগেছে, তা চেষ্টা করে দেখার মতো।</p>
          </>
        ) : (
          <p className="bn mt-1 text-sm text-muted">আরও শিক্ষার্থীর ৮ সপ্তাহের তথ্য জমলে (অন্তত ৯ জন) এখানে দেখাবে, আপনার মতো যাঁরা সবচেয়ে বেশি এগিয়েছেন তাঁরা কী আলাদা করেছেন।</p>
        )}
      </div>
    </div>
  );
}

function Method({ data }: { data: SpeakingML }) {
  const q = data.model.quality;
  return (
    <details className="text-sm">
      <summary className="cursor-pointer font-semibold">🔬 ML মডেলগুলো কীভাবে কাজ করে</summary>
      <div className="bn mt-2 space-y-2 text-muted">
        <p>
          <b className="text-ink">লেভেল মডেল (ordinal logistic regression):</b> আপনার শেষ ৪ সপ্তাহের ১২টা মাপ (বাক্যের দৈর্ঘ্য, নির্ভুলতা, ভুলের হার, শব্দের
          বৈচিত্র্য, জোড়া বাক্য, tense, গতি, থামা, um/uh, স্পষ্টতা, উচ্চারণ) থেকে প্রতিটা লেভেলের সম্ভাবনা। কোন মাপের কত ওজন, তা মডেল নিজে শেখে সব শিক্ষার্থীর
          “লেভেল পরীক্ষা”র ফল থেকে (AI পরীক্ষকের রায় পুরো ওজন, grammar লেভেল টেস্ট কম ওজন)। ডেটা কম থাকলে পুরনো হিসাবের কাছাকাছি থাকে, ডেটা বাড়লে নিজের পথে
          যায়।
        </p>
        <p>
          <b className="text-ink">কথার ধরন (k-means clustering):</b> সব শিক্ষার্থীর পাঁচটা দিক (নির্ভুলতা, সাবলীলতা, বাক্য গঠন, শব্দভান্ডার, উচ্চারণ) মিলিয়ে
          পাঁচটা দলে ভাগ করা হয়। আর প্রতিটা দলে যাঁরা সবচেয়ে বেশি এগিয়েছেন, তাঁদের অভ্যাস তুলনা করা হয় বাকিদের সাথে।
        </p>
        <p>
          <b className="text-ink">যাচাই:</b> প্রতি ৫ জনে ১ জন শিক্ষার্থীকে শেখানোর বাইরে রেখে তাঁদের লেভেল আগে থেকে অনুমান করে মেলানো হয়।
          {q
            ? ` এখন: ${bnNum(q.n)}টা পরীক্ষায় মডেল ঠিক লেভেল বলেছে ${bnNum(Math.round(q.model.exact * 100))}% (এক লেভেলের মধ্যে ${bnNum(Math.round(q.model.within1 * 100))}%), পুরনো নিয়ম ${bnNum(Math.round(q.rule.exact * 100))}%।`
            : " যাচাইয়ের জন্য এখনো যথেষ্ট লেভেল পরীক্ষা জমেনি।"}
        </p>
        <p className="text-xs">
          {data.model.trained ? `${bnNum(data.model.labels.rows)}টা লেভেল-পরীক্ষার তথ্য (${bnNum(data.model.labels.learners)} জন) থেকে শেখা` : "এখনো শুরুর (prior) ওজনে চলছে"} · কথার ধরনের
          মডেলে {bnNum(data.model.learners)} জন শিক্ষার্থী
          {data.model.at ? ` · হালনাগাদ ${new Date(data.model.at).toLocaleString("bn-BD", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" })}` : ""}
          {data.model.computing ? " · এখন নতুন করে শিখছে…" : ""} · প্রতি ৬ ঘণ্টায় বা ১০টা নতুন লেভেল পরীক্ষার পর নিজে থেকে আবার শেখে।
        </p>
      </div>
    </details>
  );
}
