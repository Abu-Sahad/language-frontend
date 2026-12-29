"use client";

// One day's speaking report, as a document: what went well, what went wrong
// (by mistake type, with the learner's own sentences), fluency and
// pronunciation, then the plan for the next day, and the AI teacher's summary.

import Link from "next/link";
import { useEffect, useState, type ReactNode } from "react";
import { Bar } from "@/components/Bar";
import { Figures } from "@/components/Figures";
import { Icon } from "@/components/Icon";
import { useLearner } from "@/components/LearnerProvider";
import { NeedProfile } from "@/components/NeedProfile";
import { PageHeader } from "@/components/PageHeader";
import { SpeakButton } from "@/components/SpeakButton";
import { getSpeakingReport, makeSpeakingAi } from "@/lib/api";
import { bnNum as bn } from "@/lib/bn";
import type { SpeakingAi, SpeakingReport, SpeakingScores } from "@/lib/types";

const MONTHS = ["জানুয়ারি", "ফেব্রুয়ারি", "মার্চ", "এপ্রিল", "মে", "জুন", "জুলাই", "আগস্ট", "সেপ্টেম্বর", "অক্টোবর", "নভেম্বর", "ডিসেম্বর"];
const DAYS = ["রবিবার", "সোমবার", "মঙ্গলবার", "বুধবার", "বৃহস্পতিবার", "শুক্রবার", "শনিবার"];
const longDate = (d: string) => {
  const t = new Date(`${d}T00:00:00Z`);
  return `${bn(t.getUTCDate())} ${MONTHS[t.getUTCMonth()]}, ${DAYS[t.getUTCDay()]}`;
};
const PARTS: { id: keyof SpeakingScores; label: string }[] = [
  { id: "grammar", label: "ব্যাকরণ" },
  { id: "fluency", label: "সাবলীলতা" },
  { id: "complexity", label: "বাক্যের দৈর্ঘ্য" },
  { id: "vocabulary", label: "শব্দ" },
  { id: "pronunciation", label: "উচ্চারণ" },
];
const PARENT = { href: "/speaking", label: "কথা বলার অগ্রগতি" };

export function ReportView({ date }: { date?: string }) {
  const { user, loading } = useLearner();
  if (loading) return <div className="h-64 animate-pulse rounded-2xl bg-paper" aria-busy="true" />;
  if (!user)
    return (
      <>
        <PageHeader path="/speaking/report" parent={PARENT} title="দিনের রিপোর্ট" />
        <NeedProfile why="রিপোর্ট তৈরি হয় আপনার নিজের কথা থেকে।" />
      </>
    );
  return <Report key={`${user.id}|${date ?? ""}`} userId={user.id} date={date} />;
}

function Report({ userId, date }: { userId: string; date?: string }) {
  const [r, setR] = useState<SpeakingReport | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    getSpeakingReport(userId, date)
      .then((d) => alive && setR(d))
      .catch((e: unknown) => alive && setError(e instanceof Error ? e.message : "লোড হয়নি"));
    return () => {
      alive = false;
    };
  }, [userId, date]);

  if (error) return <p className="text-bad">{error}</p>;
  if (!r) return <div className="h-96 animate-pulse rounded-2xl bg-paper" aria-busy="true" />;

  return (
    <article className="print-report">
      <PageHeader
        path="/speaking/report"
        line={r.empty}
        parent={PARENT}
        title={longDate(r.date)}
        intro={r.isToday ? "আজ এ পর্যন্ত যা বলেছেন, তার হিসাব। আরও বললে আরও ভরবে।" : "এই দিনে যা বলেছেন তার হিসাব, আর পরের দিনে কী করবেন।"}
      >
        <div className="no-print mt-4 flex flex-wrap gap-2">
          {r.nav.prev ? (
            <Link href={`/speaking/report?date=${r.nav.prev}`} className="btn-ghost">
              <Icon name="arrow-left" />
              আগের দিন
            </Link>
          ) : null}
          {r.nav.next ? (
            <Link href={`/speaking/report?date=${r.nav.next}`} className="btn-ghost">
              পরের দিন
              <Icon name="arrow-right" />
            </Link>
          ) : null}
          {!r.empty ? (
            <button type="button" className="btn-ghost" onClick={() => window.print()}>
              <Icon name="print" />
              প্রিন্ট বা PDF
            </button>
          ) : null}
        </div>
      </PageHeader>
      {r.empty ? (
        <section>
          <h2 className="text-xl">এই দিনে কোনো কথা বলা হয়নি</h2>
          <Link href="/partner" className="btn-primary mt-3">
            <Icon name="phone" />
            পার্টনারের সাথে কথা
          </Link>
        </section>
      ) : (
        <Full r={r} userId={userId} />
      )}
    </article>
  );
}

type Full = Extract<SpeakingReport, { empty: false }>;

function Change({ now, then, unit = "", better = "up" }: { now: number | null; then: number | null | undefined; unit?: string; better?: "up" | "down" }) {
  if (now == null || then == null) return null;
  const d = Math.round((now - then) * 10) / 10;
  if (Math.abs(d) < 0.5) return "আগের দিনের মতোই";
  return (
    <span className={(better === "up" ? d > 0 : d < 0) ? "text-good" : "text-bad"}>
      আগের দিনের চেয়ে {d > 0 ? "+" : "−"}
      {bn(Math.abs(d))}
      {unit}
    </span>
  );
}

function Part({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  return (
    <section aria-labelledby={id} className="break-inside-avoid-page">
      <h2 id={id} className="text-2xl">
        {title}
      </h2>
      {children}
    </section>
  );
}

/** A sentence as said, and as it should be. */
function Fixed({ said, right }: { said: string; right: string | null }) {
  return (
    <>
      <p className="flex items-start gap-2 leading-snug text-muted">
        <Icon name="close" className="mt-0.5 text-bad" />
        <span className="line-through decoration-bad decoration-2">{said}</span>
      </p>
      {right ? (
        <p className="mt-1 flex items-start gap-2 leading-snug font-bold">
          <Icon name="check" className="mt-0.5 text-good" />
          <span className="flex-1">{right}</span>
          {right.endsWith("…") ? null : <SpeakButton text={right} className="no-print -my-1.5" />}
        </p>
      ) : null}
    </>
  );
}

function Full({ r, userId }: { r: Full; userId: string }) {
  const { m, s, prev, avg7 } = r;
  const v = (x: number | null | undefined, unit = "") => (x == null ? "–" : bn(x) + unit);
  return (
    <div className="space-y-12">
      <section aria-label="এক নজরে">
        <Figures
          label="এক নজরে"
          cols="grid-cols-2 sm:grid-cols-4"
          items={[
            { label: "স্কোর, ১০০-তে", value: v(s.overall), sub: <Change now={s.overall} then={prev?.s.overall} /> },
            { label: "আনুমানিক লেভেল", value: r.level?.level ?? "–" },
            { label: "ইংরেজিতে উত্তর", value: bn(m.turns), sub: `${bn(m.spoken)}টা মুখে, ${bn(m.words)} শব্দ` },
            { label: "নির্ভুল উত্তর", value: v(m.accuracy, "%"), sub: <Change now={m.accuracy} then={prev?.m.accuracy} unit="%" /> },
            { label: "উত্তরে গড়ে", value: v(m.mlu, " শব্দ"), sub: <Change now={m.mlu} then={prev?.m.mlu} /> },
            { label: "১০০ শব্দে ভুল", value: v(m.errPer100), sub: <Change now={m.errPer100} then={prev?.m.errPer100} better="down" /> },
            { label: "মিনিটে শব্দ", value: v(m.voice.wpm), sub: <Change now={m.voice.wpm} then={prev?.m.voice.wpm} /> },
            { label: "মুখে বলেছেন", value: `${bn(m.voice.minutes)} মিনিট` },
          ]}
        />
        <ul className="mt-5 grid gap-x-8 gap-y-3 sm:grid-cols-5">
          {PARTS.filter((p) => s[p.id] != null).map((p) => (
            <li key={p.id} className="text-sm">
              <p className="flex justify-between">
                {p.label}
                <b>{bn(s[p.id] ?? 0)}</b>
              </p>
              <Bar value={(s[p.id] ?? 0) / 100} label={p.label} fill="bg-flag" className="mt-1 h-2.5" />
            </li>
          ))}
        </ul>
        {avg7 ? (
          <p className="mt-3 text-sm text-muted">
            আগের সাত দিনের গড়: স্কোর {v(avg7.overall)}, নির্ভুল {v(avg7.accuracy, "%")}, উত্তরে {v(avg7.mlu)} শব্দ।
          </p>
        ) : null}
      </section>

      <AiPart r={r} userId={userId} />

      {r.wins.length || r.best.length ? (
        <Part id="wins-h" title="যা ভালো হয়েছে">
          {r.wins.length ? (
            <ul className="mt-2 space-y-1">
              {r.wins.map((w) => (
                <li key={w} className="flex gap-2">
                  <Icon name="check" className="mt-1 text-good" />
                  {w}
                </li>
              ))}
            </ul>
          ) : null}
          {r.best.length ? (
            <div className="mt-3 max-w-2xl overflow-hidden rounded-xl border-[1.5px] border-ink">
              {r.best.map((b) => (
                <p key={b} className="flex items-center justify-between gap-2 border-b-[1.5px] border-line px-4 py-1.5 text-lg font-bold last:border-0">
                  {b}
                  <SpeakButton text={b} className="no-print" />
                </p>
              ))}
            </div>
          ) : null}
        </Part>
      ) : null}

      <Part id="wrong-h" title="যেখানে ভুল হয়েছে">
        {r.mistakes.length ? (
          <div className="mt-3 border-t-[1.5px] border-ink">
            {r.mistakes.map((c) => (
              <div key={c.id} className="grid gap-x-10 gap-y-3 border-b-[1.5px] border-ink py-4 md:grid-cols-[1fr_1.4fr]">
                <div>
                  <h3 className="text-lg">
                    {c.label} <span className="font-normal text-muted">{bn(c.count)} বার</span>
                  </h3>
                  <p className="mt-0.5">{c.ruleBn}</p>
                  <Link href={`/grammar/${c.grammar}`} className="link no-print">
                    পাঠটা পড়ুন
                  </Link>
                </div>
                <ul className="space-y-4">
                  {c.examples.map((e, i) => (
                    <li key={i}>
                      <Fixed said={e.said} right={e.corrected} />
                      {e.tip ? <p className="mt-1 pl-7 text-sm">{e.tip}</p> : null}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        ) : (
          <p className="mt-1">
            {m.judged
              ? "এই দিনে কোনো ভুল ধরা পড়েনি। দারুণ!"
              : m.turns
                ? "এই দিনের উত্তরগুলো যাচাই হয়নি, যেমন লেভেল চেকের উত্তর।"
                : "এই দিনে শুধু মাইকে অনুশীলন হয়েছে। ভুল ধরতে শিক্ষক বা পার্টনারের সাথে কথা বলুন।"}
          </p>
        )}
      </Part>

      <div className="grid gap-x-12 gap-y-10 md:grid-cols-2">
        <Part id="flu-h" title="কতটা সাবলীল">
          {r.fluency.wpm != null || r.fluency.pausesPerMin != null ? (
            <>
              <dl className="mt-2 border-t-[1.5px] border-ink">
                {[
                  ["গতি", `মিনিটে ${v(r.fluency.wpm)} শব্দ`],
                  ["থামা", `মিনিটে ${v(r.fluency.pausesPerMin)} বার`],
                  ["লম্বা থামা, দেড় সেকেন্ডের বেশি", `${bn(r.fluency.longPauses)}টা`],
                  ["um বা একই শব্দ দুবার", `১০০ শব্দে ${v(r.fluency.fillersPer100)}`],
                ].map(([t, d]) => (
                  <div key={t} className="flex justify-between gap-4 border-b-[1.5px] border-line py-1.5">
                    <dt>{t}</dt>
                    <dd className="font-bold">{d}</dd>
                  </div>
                ))}
              </dl>
              {r.fluency.pausesAfter.length ? <p className="mt-2">এই শব্দগুলোর পরে থেমেছেন: {r.fluency.pausesAfter.map((p) => p.word).join(", ")}</p> : null}
              {r.fluency.notes.map((n) => (
                <p key={n} className="mt-1 text-muted">
                  {n}
                </p>
              ))}
            </>
          ) : (
            <p className="mt-1">গতি আর থামা মাপতে হলে মাইকে বলতে হবে। এই দিনে মুখে বলা কথা যথেষ্ট ছিল না।</p>
          )}
        </Part>
        <Part id="voc-h" title="শব্দ, tense, উচ্চারণ">
          <div className="mt-2 space-y-2.5">
            {m.courseWords.length ? <p>কোর্সের যে শব্দগুলো নিজে বলেছেন: {m.courseWords.slice(0, 15).join(", ")}</p> : null}
            {m.overused.map((o) => (
              <p key={o.word}>
                “{o.word}” বলেছেন {bn(o.count)} বার। এর বদলে: <b>{o.try.join(", ")}</b>
              </p>
            ))}
            <p>
              এই দিনে বলা tense: {r.tenses.filter((t) => t.count).map((t) => `${t.name} (${bn(t.count)})`).join(", ") || "একটাও চেনা যায়নি"}
            </p>
            {r.pron.score != null || r.pron.clarity != null ? (
              <p>
                উচ্চারণ ১০০-তে {bn(r.pron.score ?? r.pron.clarity ?? 0)}।{r.pron.wrongWords.length ? ` ঠিক আসেনি: ${r.pron.wrongWords.join(", ")}` : ""}
              </p>
            ) : null}
          </div>
        </Part>
      </div>

      <Plan r={r} />
    </div>
  );
}

function Plan({ r }: { r: Full }) {
  const p = r.plan;
  const goals = [
    `অন্তত ${bn(p.targets.answers)}টা উত্তর ইংরেজিতে`,
    p.targets.accuracy != null ? `নির্ভুল উত্তর ${bn(p.targets.accuracy)}% বা বেশি` : null,
    p.targets.mlu != null ? `উত্তরে গড়ে ${bn(p.targets.mlu)} শব্দ` : null,
    p.targets.wpm != null ? `মিনিটে প্রায় ${bn(p.targets.wpm)} শব্দ` : null,
  ].filter((g): g is string => !!g);
  return (
    <Part id="plan-h" title={`${longDate(p.forDate)}: যা করবেন`}>
      {p.focus.length ? (
        <ol className="mt-3 border-t-[1.5px] border-ink">
          {p.focus.map((f, i) => (
            <li key={f.id} className="grid gap-x-10 gap-y-3 border-b-[1.5px] border-line py-4 md:grid-cols-[1fr_1.4fr]">
              <div>
                <h3 className="text-lg">
                  {bn(i + 1)}. {f.label}
                </h3>
                <p className="text-sm text-muted">{f.whyBn}</p>
                <p className="mt-1.5">{f.ruleBn}</p>
                <p className="mt-1.5 font-bold">{f.targetBn}</p>
                <p className="no-print mt-1 flex flex-wrap gap-x-5">
                  {f.links.map((l) => (
                    <Link key={l.href} href={l.href} className="link">
                      {l.label}
                    </Link>
                  ))}
                </p>
              </div>
              {f.drills.length ? (
                <div>
                  <p className="mb-2 text-sm font-bold">ঠিক করা বাক্যগুলো তিনবার জোরে বলুন</p>
                  <ul className="space-y-3">
                    {f.drills.map((d, k) => (
                      <li key={k}>
                        <Fixed said={d.said} right={d.corrected} />
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null}
            </li>
          ))}
        </ol>
      ) : (
        <p className="mt-1">বারবার হওয়া কোনো ভুল নেই। পরের দিন বেশি বলুন, লম্বা উত্তর দিন, নতুন শব্দ ব্যবহার করুন।</p>
      )}
      {p.tenseChallenge ? (
        <div className="mt-5 rounded-xl bg-soft px-4 py-3">
          <p className="font-bold">এই tense-এ বলে দেখুন: {p.tenseChallenge.name}</p>
          <p>{p.tenseChallenge.textBn}</p>
          <p className="text-sm">{p.tenseChallenge.formula}</p>
          <Link href={p.tenseChallenge.href} className="link no-print">
            অনুশীলন করি
          </Link>
        </div>
      ) : null}
      <p className="mt-5 font-bold">লক্ষ্য</p>
      <ul className="list-disc pl-5">
        {goals.map((g) => (
          <li key={g}>{g}</li>
        ))}
      </ul>
    </Part>
  );
}

function AiPart({ r, userId }: { r: Full; userId: string }) {
  const [ai, setAi] = useState<SpeakingAi | null>(r.ai);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function make() {
    setBusy(true);
    setError(null);
    try {
      setAi((await makeSpeakingAi(userId, r.date)).ai);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  if (!ai && !r.aiAvailable) return null;
  const list = (title: string, lines: string[]) =>
    lines.length ? (
      <div>
        <h3 className="font-bold">{title}</h3>
        <ul className="mt-0.5 list-disc space-y-1 pl-5">
          {lines.map((w) => (
            <li key={w}>{w}</li>
          ))}
        </ul>
      </div>
    ) : null;
  return (
    <section className={`rounded-2xl bg-soft p-5 sm:p-6 ${ai ? "" : "no-print"}`} aria-labelledby="ai-h">
      <h2 id="ai-h" className="text-xl">
        শিক্ষকের মন্তব্য
      </h2>
      {ai ? (
        <div className="mt-2 space-y-4">
          <p className="text-lg">{ai.summaryBn}</p>
          <div className="grid gap-x-10 gap-y-4 md:grid-cols-2">
            {list("ভুলগুলো কেন হলো", ai.wrongBn)}
            {list("পরের দিন যা করবেন", ai.tomorrowBn)}
          </div>
          {ai.practice.length ? (
            <div className="overflow-hidden rounded-xl border-[1.5px] border-ink bg-white">
              {ai.practice.map((p) => (
                <div key={p.en} className="flex items-center justify-between gap-2 border-b-[1.5px] border-line px-4 py-2 last:border-0">
                  <p>
                    <b className="block text-lg leading-snug">{p.en}</b>
                    <span className="text-muted">{p.bn}</span>
                  </p>
                  <SpeakButton text={p.en} className="no-print" />
                </div>
              ))}
            </div>
          ) : null}
          {r.aiAvailable ? (
            <button type="button" onClick={() => void make()} disabled={busy} className="no-print text-sm font-bold text-muted hover:text-ink hover:underline">
              {busy ? "লিখছেন…" : "আবার লিখে দিন"}
            </button>
          ) : null}
        </div>
      ) : (
        <>
          <p className="mt-1">AI শিক্ষক এই দিনের বাক্যগুলো পড়ে বাংলায় লিখে দেবেন: ভুল কেন হলো, আর কোন বাক্যগুলো অনুশীলন করবেন।</p>
          {r.m.turns >= 3 ? (
            <button type="button" onClick={() => void make()} disabled={busy} className="btn-primary mt-3">
              {busy ? "লিখছেন…" : "মন্তব্য লিখে দিন"}
            </button>
          ) : (
            <p className="mt-2 text-sm">এর জন্য অন্তত তিনটা ইংরেজি উত্তর লাগবে, এখন আছে {bn(r.m.turns)}টা।</p>
          )}
        </>
      )}
      {error ? <p className="mt-2 text-bad">{error}</p> : null}
    </section>
  );
}
