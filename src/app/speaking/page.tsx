"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Choices } from "@/components/Controls";
import { Figures } from "@/components/Figures";
import { Icon } from "@/components/Icon";
import { useLearner } from "@/components/LearnerProvider";
import { NeedProfile } from "@/components/NeedProfile";
import { PageHeader } from "@/components/PageHeader";
import { BarList, ColumnChart, LineChart, LineLegend, SERIES, SERIES_2, shortDate } from "@/components/SpeakingCharts";
import { SpeakingMLCard } from "@/components/SpeakingMLCard";
import { SpeakingPlanCard } from "@/components/SpeakingPlanCard";
import { getSpeakingML, getSpeakingStats } from "@/lib/api";
import { bnNum as bn } from "@/lib/bn";
import type { SpeakingML, SpeakingRange, SpeakingStats } from "@/lib/types";
import { useStoredState } from "@/lib/useStoredState";

const RANGES: { id: SpeakingRange; label: string }[] = [
  { id: 7, label: "৭ দিন" },
  { id: 14, label: "১৪ দিন" },
  { id: 30, label: "৩০ দিন" },
  { id: 90, label: "৯০ দিন" },
  { id: "all", label: "শুরু থেকে" },
];
const isRange = (v: unknown): v is SpeakingRange => RANGES.some((r) => r.id === v);

const PARTS = [
  ["grammar", "ব্যাকরণ"],
  ["fluency", "সাবলীলতা"],
  ["complexity", "বাক্যের দৈর্ঘ্য"],
  ["vocabulary", "শব্দ"],
  ["pronunciation", "উচ্চারণ"],
] as const;
const SURE_BN = { low: "আরও কথা বললে নিশ্চিত হবে", medium: "মোটামুটি নিশ্চিত", high: "যথেষ্ট কথা থেকে" } as const;
const signed = (n: number) => (n > 0 ? `+${bn(n)}` : n < 0 ? `−${bn(-n)}` : bn(0));

export default function SpeakingPage() {
  const { user, loading } = useLearner();
  return (
    <>
      <PageHeader
        path="/speaking"
        title="কথা বলার অগ্রগতি"
        intro="ক্লাসে, পার্টনারের সাথে আর চ্যাটে আপনি যা বলেন, তা থেকে হিসাব: কোথায় ভুল, কতটা সাবলীল, কতটা এগোলেন।"
        aside={
          user ? (
            <Link href="/speaking/report" className="btn-ghost">
              রোজকার রিপোর্ট
            </Link>
          ) : null
        }
      />
      {loading ? (
        <div className="h-64 animate-pulse rounded-2xl bg-paper" aria-busy="true" />
      ) : user ? (
        <Stats key={user.id} userId={user.id} />
      ) : (
        <NeedProfile why="আপনার কথার হিসাব আপনার নামেই জমা থাকে।" />
      )}
    </>
  );
}

function Stats({ userId }: { userId: string }) {
  const [range, setRange] = useStoredState<SpeakingRange>("speaking.range", 30, isRange);
  const [data, setData] = useState<SpeakingStats | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(true);
  const [ml, setMl] = useState<SpeakingML | null>(null);
  const none = data !== null && data.totals.turns === 0 && data.totals.micUses === 0;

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
      .finally(() => alive && setBusy(false));
    return () => {
      alive = false;
    };
  }, [userId, range]);

  return (
    <div className="space-y-12">
      <SpeakingPlanCard userId={userId} compact={false} />
      {none && !ml?.ready ? null : <SpeakingMLCard data={ml} />}
      {none && range === "all" ? null : <Choices
        label="কত দিনের হিসাব"
        value={range}
        options={RANGES}
        onChange={(r) => {
          if (r === range) return;
          setBusy(true);
          setRange(r);
        }}
      />}
      {error ? <p className="text-bad">{error}</p> : null}
      {!data ? (
        error ? null : <div className="h-72 animate-pulse rounded-2xl bg-paper" aria-busy="true" />
      ) : (
        <div className={`space-y-12 transition-opacity ${busy ? "opacity-60" : ""}`} aria-busy={busy}>
          {none ? <Empty /> : <Body data={data} ml={ml} />}
        </div>
      )}
    </div>
  );
}

function Empty() {
  return (
    <section>
      <h2 className="text-2xl">এই সময়ে এখনো কথা বলা হয়নি</h2>
      <p className="mt-1 max-w-2xl">পার্টনার বা শিক্ষকের সাথে কয়েক মিনিট ইংরেজিতে কথা বলুন। তারপর এখানে আপনার হিসাব আর রিপোর্ট তৈরি হবে।</p>
      <div className="mt-4 flex flex-wrap gap-2">
        <Link href="/partner" className="btn-primary">
          <Icon name="phone" />
          পার্টনারের সাথে কথা
        </Link>
        <Link href="/teacher" className="btn-ghost">
          শিক্ষকের ক্লাস
        </Link>
      </div>
    </section>
  );
}

function Body({ data, ml }: { data: SpeakingStats; ml: SpeakingML | null }) {
  const { series, totals, growth, range } = data;
  // Charts start at the first day with data, so a new learner sees no empty weeks.
  const from = series[0] && series[0].date > range.from ? series[0].date : range.from;
  const to = range.to;
  const pts = (f: (d: (typeof series)[number]) => number | null) => series.map((d) => ({ date: d.date, value: f(d) }));
  const level = ml?.ready && ml.level ? { code: ml.level.code, sure: ml.level.sure } : data.level ? { code: data.level.level, sure: data.level.sure } : null;

  return (
    <>
      <Figures
        label="সংক্ষেপে"
        items={[
          { label: "স্কোর, ১০০-তে", value: data.score != null ? bn(data.score) : "–", sub: growth ? `সপ্তাহে ${signed(growth.perWeek)}` : "আরও ক’দিন লাগবে" },
          { label: "বলার লেভেল", value: level?.code ?? "–", sub: level ? SURE_BN[level.sure] : "" },
          { label: "উত্তর দিয়েছেন", value: bn(totals.turns), sub: `${bn(totals.activeDays)} দিনে, ${bn(totals.spoken)}টা মুখে` },
          { label: "মুখে বলেছেন", value: `${bn(totals.minutes)} মিনিট`, sub: `মাইকে ${bn(totals.micUses)} বার` },
          { label: "নির্ভুল উত্তর", value: totals.accuracy != null ? `${bn(totals.accuracy)}%` : "–", sub: "যেগুলো ঠিক করতে হয়নি" },
          { label: "উত্তরে গড়ে", value: totals.mlu != null ? `${bn(totals.mlu)} শব্দ` : "–", sub: totals.wpm ? `মিনিটে ${bn(totals.wpm)} শব্দ` : "মাইকে বললে গতি দেখাবে" },
        ]}
      />

      <section aria-labelledby="growth-h">
        <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
          <h2 id="growth-h" className="text-2xl">
            স্কোর কীভাবে বদলাচ্ছে
          </h2>
          {growth ? (
            <LineLegend
              items={[
                { label: "দিনের স্কোর", color: SERIES },
                { label: "ধারা", color: SERIES_2, dashed: true },
              ]}
            />
          ) : null}
        </div>
        {series.length > 1 ? <div className="mt-3">
          <LineChart points={pts((d) => d.scores.overall)} from={from} to={to} label="স্কোর" max={100} height={220} trend={growth?.line} />
        </div> : null}
        {growth ? (
          <>
            <p className="mt-3">
              {growth.perWeek >= 1 ? "উন্নতি হচ্ছে" : growth.perWeek <= -1 ? "একটু পিছিয়েছেন, নিয়মিত কথা বলুন" : "প্রায় একই জায়গায় আছেন"}: সপ্তাহে <b>{signed(growth.perWeek)}</b> পয়েন্ট। এভাবে চললে সাত দিন পরে প্রায় <b>{bn(growth.forecast)}</b>।
              {growth.fit < 0.5 ? " দিনে দিনে ওঠানামা বেশি, তাই এটা আন্দাজ।" : ""}
            </p>
            <ul className="mt-2 flex flex-wrap gap-x-6 gap-y-1 text-sm" aria-label="সপ্তাহে কোন দিকে কত বদল">
              {PARTS.map(([id, label]) => {
                const v = growth.components[id];
                return v == null ? null : (
                  <li key={id}>
                    {label} <b className={v > 0.5 ? "text-good" : v < -0.5 ? "text-bad" : "text-muted"}>{signed(v)}</b>
                  </li>
                );
              })}
            </ul>
          </>
        ) : (
          <p className="mt-2 text-muted">{series.length > 1 ? "কতটা এগোচ্ছেন মাপতে অন্তত তিন দিনের কথা লাগবে।" : "আরেক দিন কথা বললেই এখানে রেখা আঁকা শুরু হবে, আর তিন দিন হলে জানবেন কতটা এগোচ্ছেন।"}</p>
        )}
      </section>

      {series.length > 1 ? <section className="grid gap-x-12 gap-y-9 md:grid-cols-2" aria-label="প্রতিদিনের মাপ">
        <Mini title="নির্ভুল উত্তর" note="যেগুলোয় AI ভুল পায়নি" unit="%" max={100} points={pts((d) => d.accuracy)} from={from} to={to} />
        <Mini title="উত্তর কত লম্বা" note="প্রতি উত্তরে গড়ে কয়টা শব্দ" unit="" points={pts((d) => d.mlu)} from={from} to={to} goal={{ value: 8, label: "লক্ষ্য ৮" }} />
        <Mini title="কথার গতি" note="মিনিটে শব্দ; ৯০ থেকে ১৪০ স্বাভাবিক" unit="" points={pts((d) => d.wpm)} from={from} to={to} />
        <Mini title="উচ্চারণ" note="কতটা পরিষ্কার শোনা যায়, ১০০-তে" unit="" max={100} points={pts((d) => d.scores.pronunciation ?? null)} from={from} to={to} />
      </section> : null}

      <div className="grid gap-x-12 gap-y-10 lg:grid-cols-2">
        <section>
          <h2 className="text-xl">কোন ভুল বেশি হয়</h2>
          <p className="mb-3 text-sm text-muted">নামে চাপ দিলে নিয়মের পাঠটা খুলবে।</p>
          <BarList
            empty="এই সময়ে কোনো ভুল ধরা পড়েনি।"
            rows={data.categories.map((c) => ({
              key: c.id,
              label: (
                <Link href={`/grammar/${c.grammar}`} className="font-bold hover:underline">
                  {c.label}
                </Link>
              ),
              value: c.count,
              note: c.trend === "down" ? "কমছে" : c.trend === "up" ? "বাড়ছে" : "একই রকম",
              title: `${bn(c.count)} বার, প্রতি দশ উত্তরে ${bn(c.perTen)}`,
            }))}
          />
        </section>
        <section>
          <h2 className="text-xl">কোন tense কতবার বলেছেন</h2>
          <p className="mb-3 text-sm text-muted">ধূসরগুলো এখনো কোর্সে আসেনি।</p>
          <BarList
            rows={data.tenses.map((t) => ({
              key: t.id,
              label: (
                <>
                  <b>{t.name}</b> <span className="text-muted">{t.nameBn}</span>
                </>
              ),
              value: t.count,
              muted: !t.learned,
              note: t.learned && t.count === 0 ? "এখনো বলেননি" : undefined,
            }))}
          />
        </section>
        <section>
          <h2 className="text-xl">রোজ কতগুলো উত্তর</h2>
          <p className="mb-3 text-sm text-muted">দিনে ১৫টা বা বেশি হলে সবচেয়ে ভালো।</p>
          <ColumnChart points={pts((d) => d.turns)} from={from} to={to} label="উত্তর" unit="টা" />
        </section>
        <section>
          <h2 className="mb-3 text-xl">কোথায় বলেছেন</h2>
          <BarList
            unit="টা"
            rows={[
              { key: "teacher", label: "শিক্ষকের ক্লাস", value: totals.sources.teacher },
              { key: "partner", label: "পার্টনারের সাথে কথা", value: totals.sources.partner },
              { key: "chat", label: "চ্যাট", value: totals.sources.chat },
              { key: "check", label: "লেভেল চেক", value: totals.sources.check },
            ].filter((r) => r.value > 0)}
          />
          {data.checks.length ? (
            <p className="mt-4 text-sm">
              লেভেল চেকের ফল:{" "}
              {data.checks
                .slice(0, 4)
                .map((c) => `${c.level} (${shortDate(c.at.slice(0, 10))})`)
                .join(", ")}
            </p>
          ) : null}
        </section>
      </div>

      {data.reportDates.length ? (
        <section>
          <h2 className="text-xl">দিনের রিপোর্ট</h2>
          <ul className="mt-3 flex flex-wrap gap-2">
            {data.reportDates.slice(0, 21).map((d) => (
              <li key={d}>
                <Link href={`/speaking/report?date=${d}`} className="block rounded-lg border-[1.5px] border-edge px-3 pb-0.5 font-bold hover:bg-flag">
                  {shortDate(d)}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <div className="border-b-[1.5px] border-line">
        <Table data={data} />
        <Method />
      </div>
    </>
  );
}

function Mini(props: { title: string; note: string; unit: string; max?: number; points: { date: string; value: number | null }[]; from: string; to: string; goal?: { value: number; label: string } }) {
  return (
    <div className="min-w-0">
      <h3 className="text-lg">{props.title}</h3>
      <p className="mb-2 text-sm text-muted">{props.note}</p>
      <LineChart points={props.points} from={props.from} to={props.to} label={props.title} unit={props.unit} max={props.max} height={150} goal={props.goal} />
    </div>
  );
}

const FOLD = "group border-t-[1.5px] border-line";
const FOLD_HEAD = "flex list-none items-center justify-between gap-3 py-3 font-bold";

function Table({ data }: { data: SpeakingStats }) {
  const n = (v: number | null | undefined, unit = "") => (v == null ? "–" : bn(v) + unit);
  return (
    <details className={FOLD}>
      <summary className={FOLD_HEAD}>
        সব সংখ্যা এক ছকে
        <Icon name="down" className="transition group-open:rotate-180" />
      </summary>
      <div className="overflow-x-auto pb-4">
        <table className="table-plain min-w-[46rem] text-sm!">
          <thead>
            <tr>
              {["তারিখ", "স্কোর", "উত্তর", "শব্দ", "গড় দৈর্ঘ্য", "নির্ভুল", "ভুল, ১০০ শব্দে", "গতি", "থামা, মিনিটে", "উচ্চারণ"].map((h) => (
                <th key={h}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {[...data.series].reverse().map((d) => (
              <tr key={d.date}>
                <td className="whitespace-nowrap">
                  <Link href={`/speaking/report?date=${d.date}`} className="link">
                    {shortDate(d.date)}
                  </Link>
                </td>
                <td className="font-bold">{n(d.scores.overall)}</td>
                <td>{n(d.turns)}</td>
                <td>{n(d.words)}</td>
                <td>{n(d.mlu)}</td>
                <td>{n(d.accuracy, "%")}</td>
                <td>{n(d.errPer100)}</td>
                <td>{n(d.wpm)}</td>
                <td>{n(d.pausesPerMin)}</td>
                <td>{n(d.scores.pronunciation)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </details>
  );
}

function Method() {
  const rows = [
    ["ভুলের ধরন", "আপনার বাক্য আর ঠিক করা বাক্য শব্দে শব্দে মিলিয়ে দেখা হয় কোথায় বদল: tense, a/an/the, preposition, শব্দের ক্রম, ইত্যাদি।"],
    ["গতি ও থামা", "মাইকের কথার প্রতিটা শব্দ কখন বলা হলো, তা থেকে। ০.৬ সেকেন্ডের বেশি চুপ থাকলে সেটা একটা থামা।"],
    ["স্কোর", "ব্যাকরণ ৩০%, সাবলীলতা ২০%, বাক্যের দৈর্ঘ্য ২০%, শব্দ ১৫%, উচ্চারণ ১৫%। যেটার তথ্য নেই, সেটা বাদ যায়।"],
    ["ধারা", "দিনের স্কোরগুলোর ওপর দিয়ে টানা সরলরেখা। যেদিন বেশি বলেছেন, সেদিনের ওজন বেশি।"],
  ];
  return (
    <details className={FOLD}>
      <summary className={FOLD_HEAD}>
        কীভাবে মাপা হয়
        <Icon name="down" className="transition group-open:rotate-180" />
      </summary>
      <dl className="max-w-3xl space-y-2 pb-4">
        {rows.map(([t, d]) => (
          <div key={t}>
            <dt className="font-bold">{t}</dt>
            <dd className="text-muted">{d}</dd>
          </div>
        ))}
      </dl>
    </details>
  );
}
