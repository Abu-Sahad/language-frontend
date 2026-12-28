"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useLearner } from "@/components/LearnerProvider";
import { BarList, ColumnChart, LineChart, LineLegend, SERIES, SERIES_2, shortDate } from "@/components/SpeakingCharts";
import { SpeakingMLCard } from "@/components/SpeakingMLCard";
import { SpeakingPlanCard } from "@/components/SpeakingPlanCard";
import { useStoredState } from "@/lib/useStoredState";
import { bnNum } from "@/lib/bn";
import { getSpeakingML, getSpeakingStats } from "@/lib/api";
import type { SpeakingML, SpeakingRange, SpeakingStats } from "@/lib/types";
import { PageHeader } from "@/components/PageHeader";

const RANGES: { id: SpeakingRange; label: string }[] = [
  { id: 7, label: "৭ দিন" },
  { id: 14, label: "১৪ দিন" },
  { id: 30, label: "৩০ দিন" },
  { id: 90, label: "৯০ দিন" },
  { id: "all", label: "শুরু থেকে" },
];
const isRange = (v: unknown): v is SpeakingRange => RANGES.some((r) => r.id === v);

const PARTS: { id: "grammar" | "fluency" | "complexity" | "vocabulary" | "pronunciation"; label: string }[] = [
  { id: "grammar", label: "ব্যাকরণ" },
  { id: "fluency", label: "সাবলীলতা" },
  { id: "complexity", label: "বাক্যের দৈর্ঘ্য" },
  { id: "vocabulary", label: "শব্দভান্ডার" },
  { id: "pronunciation", label: "উচ্চারণ" },
];
const LEVEL_BN = { "Pre-A1": "একদম শুরু", A1: "শুরুর স্তর", A2: "প্রাথমিক", B1: "মাঝারি", B2: "দক্ষ", C1: "উন্নত" } as const;
const SURE_BN = { low: "আরও কথা বললে নিশ্চিত হবে", medium: "মোটামুটি নিশ্চিত", high: "যথেষ্ট তথ্য থেকে" } as const;

export default function SpeakingPage() {
  const { user, loading } = useLearner();
  if (loading) return <div className="card h-64 animate-pulse" aria-busy="true" />;
  if (!user)
    return (
      <div className="card mx-auto max-w-xl text-center">
        <p className="text-4xl" aria-hidden>
          🎙️
        </p>
        <h1 className="mt-2 text-2xl font-bold">Speaking বিশ্লেষণ দেখতে প্রোফাইল খুলুন</h1>
        <p className="mt-1 text-muted">AI শিক্ষক আর পার্টনারের সাথে আপনার কথা থেকে এখানে উন্নতির হিসাব দেখা যাবে।</p>
        <Link href="/" className="btn-primary mt-4">
          হোম পাতায় শুরু করুন
        </Link>
      </div>
    );
  return <Stats key={user.id} userId={user.id} />;
}

function Stats({ userId }: { userId: string }) {
  const [range, setRange] = useStoredState<SpeakingRange>("speaking.range", 30, isRange);
  const [data, setData] = useState<SpeakingStats | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loadingRange, setLoadingRange] = useState<SpeakingRange | null>(range);
  const [ml, setMl] = useState<SpeakingML | null>(null);

  useEffect(() => {
    getSpeakingML(userId).then(setMl, () => {});
  }, [userId]);

  useEffect(() => {
    let alive = true;
    getSpeakingStats(userId, range)
      .then((d) => {
        if (!alive) return;
        setData(d);
        setError(null);
      })
      .catch((e: unknown) => alive && setError(e instanceof Error ? e.message : "লোড হয়নি"))
      .finally(() => alive && setLoadingRange(null));
    return () => {
      alive = false;
    };
  }, [userId, range]);

  function pick(r: SpeakingRange) {
    if (r === range) return;
    setLoadingRange(r);
    setRange(r);
  }

  return (
    <div className="space-y-6">
      <PageHeader
        path="/speaking"
        icon="🎙️"
        title="আপনার কথা বলার উন্নতি"
        intro="শিক্ষকের ক্লাস, AI পার্টনার আর চ্যাটবটে আপনি যা বলেন, আর মাইকে আপনার গতি ও থামা: এসব থেকে প্রতিদিনের হিসাব, ভুলের ধরন আর উন্নতির গতি।"
        aside={
          <Link href="/speaking/report" className="btn-primary">
            📄 রোজকার রিপোর্ট
          </Link>
        }
      />

      <SpeakingPlanCard userId={userId} compact={false} />

      <SpeakingMLCard data={ml} />

      <div className="flex flex-wrap gap-2" role="group" aria-label="সময়সীমা">
        {RANGES.map((r) => (
          <button key={String(r.id)} type="button" onClick={() => pick(r.id)} className={r.id === range ? "tab tab-active" : "tab"} aria-pressed={r.id === range}>
            {r.label}
          </button>
        ))}
      </div>

      {error ? <p className="card text-bad">{error}</p> : null}
      {!data ? (
        <div className="card h-72 animate-pulse" aria-busy="true" />
      ) : (
        <div className={loadingRange != null ? "space-y-6 opacity-60 transition-opacity" : "space-y-6 transition-opacity"} aria-busy={loadingRange != null}>
          {data.totals.turns === 0 && data.totals.micUses === 0 ? <Empty /> : <Body data={data} ml={ml} />}
        </div>
      )}
    </div>
  );
}

function Empty() {
  return (
    <div className="card text-center">
      <p className="text-4xl" aria-hidden>
        🗣️
      </p>
      <h2 className="mt-2 text-xl font-bold">এই সময়ে এখনো কথা বলা হয়নি</h2>
      <p className="mx-auto mt-1 max-w-md text-muted">শিক্ষকের ক্লাসে বা AI পার্টনারের সাথে কয়েক মিনিট ইংরেজিতে কথা বলুন। তারপর এখানে আপনার হিসাব আর রিপোর্ট তৈরি হবে।</p>
      <div className="mt-4 flex flex-wrap justify-center gap-2">
        <Link href="/teacher" className="btn-primary">
          👩‍🏫 ক্লাসে যান
        </Link>
        <Link href="/partner" className="btn-ghost">
          📞 পার্টনারের সাথে কথা
        </Link>
      </div>
    </div>
  );
}

function Body({ data, ml }: { data: SpeakingStats; ml: SpeakingML | null }) {
  const { series, totals, growth, range } = data;
  // Charts start at the first day with data, so a new learner sees no empty weeks.
  const from = series[0] && series[0].date > range.from ? series[0].date : range.from;
  const to = range.to;
  const pts = (f: (d: (typeof series)[number]) => number | null) => series.map((d) => ({ date: d.date, value: f(d) }));
  const lastTwo = series.filter((d) => d.scores.overall != null).slice(-2);

  return (
    <>
      <section className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-6" aria-label="সংক্ষেপে">
        <Stat
          label="Speaking স্কোর"
          value={data.score ?? "—"}
          sub={growth ? `${growth.perWeek >= 0 ? "▲ +" : "▼ "}${bnNum(growth.perWeek)} সপ্তাহে` : lastTwo.length < 2 ? "আরও ক'দিন লাগবে" : ""}
          hint="১০০-র মধ্যে, শেষ কয়েক দিনের গড় (EMA)"
        />
        {ml?.ready && ml.level ? (
          <Stat label="লেভেল (ML)" value={ml.level.code} sub={`${LEVEL_BN[ml.level.code]} · ${SURE_BN[ml.level.sure]}`} hint="শেষ ৪ সপ্তাহ, সব শিক্ষার্থীর ডেটায় শেখা মডেল" />
        ) : (
          <Stat
            label="আনুমানিক লেভেল"
            value={data.level?.level ?? "—"}
            sub={data.level ? `${LEVEL_BN[data.level.level]} · ${SURE_BN[data.level.sure]}` : ""}
          />
        )}
        <Stat label="উত্তর দিয়েছেন" value={totals.turns} sub={`${bnNum(totals.spoken)}টা মুখে বলা · ${bnNum(totals.activeDays)} দিন`} />
        <Stat label="মুখে বলেছেন" value={`${bnNum(totals.minutes)} মি.`} sub={`মাইক ${bnNum(totals.micUses)} বার`} />
        <Stat label="নির্ভুল উত্তর" value={totals.accuracy != null ? `${bnNum(totals.accuracy)}%` : "—"} sub="AI যেগুলো সংশোধন করেনি" />
        <Stat label="গড় উত্তর" value={totals.mlu != null ? `${bnNum(totals.mlu)} শব্দ` : "—"} sub={totals.wpm ? `গতি ${bnNum(totals.wpm)} শব্দ/মিনিট` : "মাইকে বললে গতি দেখাবে"} />
      </section>

      <section className="card space-y-3" aria-labelledby="growth-h">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 id="growth-h" className="text-lg font-semibold">
              উন্নতির গ্রাফ: Speaking স্কোর
            </h2>
            <p className="text-sm text-muted">প্রতিদিনের স্কোর (০–১০০), আর সব দিনের ওপর দিয়ে টানা সরলরেখা (linear regression) — উন্নতির গতি বোঝায়।</p>
          </div>
          <LineLegend
            items={[
              { label: "দিনের স্কোর", color: SERIES },
              ...(growth ? [{ label: "ট্রেন্ড (মডেল)", color: SERIES_2, dashed: true }] : []),
            ]}
          />
        </div>
        <LineChart points={pts((d) => d.scores.overall)} from={from} to={to} label="স্কোর" max={100} height={210} trend={growth?.line} />
        {growth ? (
          <div className="grid gap-3 rounded-xl bg-paper p-3 text-sm sm:grid-cols-3">
            <p>
              <b className="text-ink">{growth.perWeek >= 0 ? "▲" : "▼"} সপ্তাহে {bnNum(Math.abs(growth.perWeek))} পয়েন্ট</b>
              <br />
              <span className="text-muted">{growth.perWeek >= 1 ? "উন্নতি হচ্ছে" : growth.perWeek <= -1 ? "একটু পিছিয়েছে — নিয়মিত কথা বলুন" : "প্রায় একই জায়গায়"}</span>
            </p>
            <p>
              <b className="text-ink">৭ দিন পরে আনুমানিক {bnNum(growth.forecast)}</b>
              <br />
              <span className="text-muted">এভাবে চালিয়ে গেলে (পূর্বাভাস)</span>
            </p>
            <p>
              <b className="text-ink">মডেলের মিল {bnNum(Math.round(growth.fit * 100))}%</b>
              <br />
              <span className="text-muted">{growth.fit >= 0.5 ? "ধারা বেশ পরিষ্কার" : "দিনে দিনে ওঠানামা বেশি, তাই আনুমানিক"}</span>
            </p>
          </div>
        ) : (
          <p className="rounded-xl bg-paper p-3 text-sm text-muted">উন্নতির গতি মাপতে অন্তত ৩ দিনের কথা লাগবে।</p>
        )}
        {growth ? <Parts growth={growth} /> : null}
      </section>

      <section className="grid gap-4 md:grid-cols-2" aria-label="প্রতিদিনের মাপ">
        <Mini title="নির্ভুল উত্তর" note="যত উত্তরে AI কোনো ভুল ধরেনি" unit="%" max={100} points={pts((d) => d.accuracy)} from={from} to={to} />
        <Mini title="গড় উত্তরের দৈর্ঘ্য" note="প্রতি উত্তরে শব্দ — লম্বা মানে আত্মবিশ্বাস" unit="" points={pts((d) => d.mlu)} from={from} to={to} goal={{ value: 8, label: "লক্ষ্য ৮+" }} />
        <Mini title="কথার গতি" note="শব্দ/মিনিট, মাইকে বলা উত্তর থেকে (৯০–১৪০ স্বাভাবিক)" unit="" points={pts((d) => d.wpm)} from={from} to={to} />
        <Mini title="উচ্চারণ" note="উচ্চারণ যাচাই আর AI শোনার স্পষ্টতা (০–১০০)" unit="" max={100} points={pts((d) => d.scores.pronunciation ?? null)} from={from} to={to} />
      </section>

      <section className="grid gap-4 lg:grid-cols-2">
        <div className="card">
          <h2 className="text-lg font-semibold">কোন ধরনের ভুল বেশি</h2>
          <p className="text-sm text-muted">AI-এর সংশোধনের সাথে আপনার বাক্য শব্দে শব্দে মিলিয়ে ভুলের ধরন বের করা হয়েছে।</p>
          <div className="mt-4">
            <BarList
              empty="এই সময়ে কোনো ভুল ধরা পড়েনি 🎉"
              rows={data.categories.map((c) => ({
                key: c.id,
                label: (
                  <Link href={`/grammar/${c.grammar}`} className="hover:text-brand hover:underline">
                    {c.label}
                  </Link>
                ),
                value: c.count,
                note: c.trend === "down" ? "↓ কমছে" : c.trend === "up" ? "↑ বাড়ছে" : "→ একই রকম",
                title: `${bnNum(c.count)}বার · প্রতি ১০ উত্তরে ${bnNum(c.perTen)}`,
              }))}
            />
          </div>
        </div>
        <div className="card">
          <h2 className="text-lg font-semibold">কোন tense কতবার বলেছেন</h2>
          <p className="text-sm text-muted">কথা বলতে সব tense লাগে। ধূসর = কোর্সে এখনো আসেনি।</p>
          <div className="mt-4">
            <BarList
              rows={data.tenses.map((t) => ({
                key: t.id,
                label: (
                  <span>
                    {t.name} <span className="text-muted">· {t.nameBn}</span>
                  </span>
                ),
                value: t.count,
                muted: !t.learned,
                note: !t.learned ? `পাঠ ${bnNum(t.day)}` : t.count === 0 ? "এখনো বলেননি" : undefined,
              }))}
            />
          </div>
        </div>
      </section>

      <section className="grid gap-4 lg:grid-cols-[1.5fr_1fr]">
        <div className="card">
          <h2 className="text-lg font-semibold">প্রতিদিন কতগুলো উত্তর</h2>
          <p className="text-sm text-muted">নিয়মিত কথা বলাই সবচেয়ে বড় ওষুধ: দিনে ১৫+ উত্তর লক্ষ্য রাখুন।</p>
          <div className="mt-3">
            <ColumnChart points={pts((d) => d.turns)} from={from} to={to} label="উত্তর" unit="টা" />
          </div>
        </div>
        <div className="card">
          <h2 className="text-lg font-semibold">কোথায় কথা বলেছেন</h2>
          <div className="mt-3">
            <BarList
              unit="টা"
              rows={[
                { key: "teacher", label: "👩‍🏫 শিক্ষকের ক্লাস", value: totals.sources.teacher },
                { key: "partner", label: "📞 AI পার্টনার", value: totals.sources.partner },
                { key: "chat", label: "💬 চ্যাটবট", value: totals.sources.chat },
                { key: "check", label: "🎯 লেভেল পরীক্ষা", value: totals.sources.check },
              ].filter((r) => r.value > 0)}
            />
          </div>
          {data.checks.length ? (
            <div className="mt-4 border-t border-line pt-3 text-sm">
              <p className="font-semibold">লেভেল পরীক্ষার ফল</p>
              <ul className="mt-1 space-y-0.5 text-muted">
                {data.checks.slice(0, 4).map((c) => (
                  <li key={c.at}>
                    {shortDate(c.at.slice(0, 10))}: <b className="text-ink">{c.level}</b>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
        </div>
      </section>

      <section className="card">
        <h2 className="text-lg font-semibold">দিনের রিপোর্টগুলো</h2>
        <p className="text-sm text-muted">প্রতিটা দিনের “কী ভুল হয়েছে” আর পরের দিনের উন্নতির পরিকল্পনা।</p>
        <ul className="mt-3 flex flex-wrap gap-2">
          {data.reportDates.slice(0, 21).map((d) => (
            <li key={d}>
              <Link href={`/speaking/report?date=${d}`} className="chip hover:border-brand/40 hover:bg-brand-soft">
                📄 {shortDate(d)}
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <Table data={data} />
      <Method />
    </>
  );
}

function Stat({ label, value, sub, hint }: { label: string; value: string | number; sub?: string; hint?: string }) {
  return (
    <div className="card p-4" title={hint}>
      <p className="text-xs text-muted">{label}</p>
      <p className="mt-0.5 text-2xl font-bold text-ink">{typeof value === "number" ? bnNum(value) : value}</p>
      {sub ? <p className="mt-0.5 text-xs text-muted">{sub}</p> : null}
    </div>
  );
}

function Mini(props: { title: string; note: string; unit: string; max?: number; points: { date: string; value: number | null }[]; from: string; to: string; goal?: { value: number; label: string } }) {
  return (
    <div className="card">
      <h3 className="font-semibold">{props.title}</h3>
      <p className="text-xs text-muted">{props.note}</p>
      <div className="mt-2">
        <LineChart points={props.points} from={props.from} to={props.to} label={props.title} unit={props.unit} max={props.max} height={150} goal={props.goal} />
      </div>
    </div>
  );
}

function Parts({ growth }: { growth: NonNullable<SpeakingStats["growth"]> }) {
  const parts = PARTS.map((p) => ({ ...p, v: growth.components[p.id] })).filter((p) => p.v != null) as { id: string; label: string; v: number }[];
  if (!parts.length) return null;
  const best = [...parts].sort((a, b) => b.v - a.v)[0];
  const worst = [...parts].sort((a, b) => a.v - b.v)[0];
  return (
    <div className="text-sm">
      <p className="font-semibold">কোন দিকে কত উন্নতি (সপ্তাহে)</p>
      <ul className="mt-1 flex flex-wrap gap-2">
        {parts.map((p) => (
          <li key={p.id} className="chip">
            {p.v > 0.5 ? "▲" : p.v < -0.5 ? "▼" : "→"} {p.label} {p.v > 0 ? "+" : ""}
            {p.v}
          </li>
        ))}
      </ul>
      {best.v > 0.5 && worst.id !== best.id ? (
        <p className="mt-2 text-muted">
          সবচেয়ে এগোচ্ছে <b className="text-ink">{best.label}</b>
          {worst.v < 1 ? (
            <>
              ; বেশি মনোযোগ দরকার <b className="text-ink">{worst.label}</b>-এ
            </>
          ) : null}
          ।
        </p>
      ) : null}
    </div>
  );
}

function Table({ data }: { data: SpeakingStats }) {
  return (
    <details className="card">
      <summary className="cursor-pointer font-semibold">📋 সব সংখ্যা টেবিলে দেখুন</summary>
      <div className="mt-3 overflow-x-auto">
        <table className="w-full min-w-[640px] text-sm">
          <thead className="text-left text-muted">
            <tr className="border-b border-line">
              {["তারিখ", "স্কোর", "উত্তর", "শব্দ", "গড় দৈর্ঘ্য", "নির্ভুল", "ভুল/১০০ শব্দ", "গতি", "থামা/মিনিট", "উচ্চারণ"].map((h) => (
                <th key={h} className="py-1.5 pr-3 font-medium">
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {[...data.series].reverse().map((d) => (
              <tr key={d.date} className="border-b border-line/60">
                <td className="py-1.5 pr-3">
                  <Link href={`/speaking/report?date=${d.date}`} className="text-brand hover:underline">
                    {shortDate(d.date)}
                  </Link>
                </td>
                <td className="pr-3 font-semibold">{d.scores.overall ?? "—"}</td>
                <td className="pr-3">{d.turns}</td>
                <td className="pr-3">{d.words}</td>
                <td className="pr-3">{d.mlu ?? "—"}</td>
                <td className="pr-3">{d.accuracy != null ? `${d.accuracy}%` : "—"}</td>
                <td className="pr-3">{d.errPer100 ?? "—"}</td>
                <td className="pr-3">{d.wpm ?? "—"}</td>
                <td className="pr-3">{d.pausesPerMin ?? "—"}</td>
                <td className="pr-3">{d.scores.pronunciation ?? "—"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </details>
  );
}

function Method() {
  return (
    <details className="card text-sm">
      <summary className="cursor-pointer font-semibold">🔬 কীভাবে মাপা হয়</summary>
      <ul className="mt-2 list-disc space-y-1 pl-5 text-muted">
        <li>
          <b className="text-ink">ভুলের ধরন:</b> আপনার বাক্য আর AI-এর সংশোধিত বাক্য শব্দে শব্দে মেলানো হয় (LCS diff), তারপর নিয়ম দিয়ে ভুলের ধরন চেনা হয় — tense, a/an/the, preposition, am/is/are, do/does/did, শব্দের ক্রম ইত্যাদি।
        </li>
        <li>
          <b className="text-ink">গতি ও থামা:</b> AI শোনা (Whisper) প্রতিটা শব্দের সময় দেয়; তা থেকে শব্দ/মিনিট আর ০.৬ সেকেন্ডের বেশি থামা গোনা হয়। ব্রাউজারের মাইকের গতি আনুমানিক।
        </li>
        <li>
          <b className="text-ink">স্কোর:</b> ব্যাকরণ ৩০%, সাবলীলতা ২০%, বাক্যের দৈর্ঘ্য ২০%, শব্দভান্ডার ১৫%, উচ্চারণ ১৫% (যে অংশের তথ্য নেই সেটা বাদ)। কম উত্তরের দিনে নির্ভুলতার হার আপনার সাধারণ হারের দিকে টানা হয় (Bayesian smoothing), যাতে এক-দুটো বাক্যে বেশি ওঠানামা না হয়।
        </li>
        <li>
          <b className="text-ink">উন্নতি ও পূর্বাভাস:</b> দিনের স্কোরের ওপর weighted linear regression (বেশি উত্তরের দিনের ওজন বেশি) আর EMA দিয়ে ধারা মাপা হয়।
        </li>
        <li>
          <b className="text-ink">লেভেল:</b> ওপরের ML মডেল (সব শিক্ষার্থীর লেভেল পরীক্ষার ফল থেকে শেখা) থেকে; তথ্য কম থাকলে স্কোর আর গড় বাক্যের দৈর্ঘ্য থেকে CEFR-এর আন্দাজ। শিক্ষকের “লেভেল পরীক্ষা” দিলে মডেলও আরও ভালো শেখে।
        </li>
      </ul>
    </details>
  );
}
