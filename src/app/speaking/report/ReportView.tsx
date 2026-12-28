"use client";

// One day's speaking report, as a document: what went well, what went wrong
// (by mistake type, with the learner's own sentences), fluency and
// pronunciation, then the plan for the next day, and the AI teacher's summary.

import Link from "next/link";
import { useEffect, useState } from "react";
import { useLearner } from "@/components/LearnerProvider";
import { SpeakButton } from "@/components/SpeakButton";
import { getSpeakingReport, makeSpeakingAi } from "@/lib/api";
import { bnNum } from "@/lib/bn";
import type { SpeakingAi, SpeakingReport, SpeakingScores } from "@/lib/types";

const MONTHS = ["জানুয়ারি", "ফেব্রুয়ারি", "মার্চ", "এপ্রিল", "মে", "জুন", "জুলাই", "আগস্ট", "সেপ্টেম্বর", "অক্টোবর", "নভেম্বর", "ডিসেম্বর"];
const DAYS = ["রবিবার", "সোমবার", "মঙ্গলবার", "বুধবার", "বৃহস্পতিবার", "শুক্রবার", "শনিবার"];
const longDate = (d: string) => {
  const t = new Date(`${d}T00:00:00Z`);
  return `${bnNum(t.getUTCDate())} ${MONTHS[t.getUTCMonth()]} ${t.getUTCFullYear().toLocaleString("bn-BD", { useGrouping: false })}, ${DAYS[t.getUTCDay()]}`;
};
const PARTS: { id: keyof SpeakingScores; label: string }[] = [
  { id: "grammar", label: "ব্যাকরণ" },
  { id: "fluency", label: "সাবলীলতা" },
  { id: "complexity", label: "বাক্যের দৈর্ঘ্য" },
  { id: "vocabulary", label: "শব্দভান্ডার" },
  { id: "pronunciation", label: "উচ্চারণ" },
];

export function ReportView({ date }: { date?: string }) {
  const { user, loading } = useLearner();
  if (loading) return <div className="card h-64 animate-pulse" aria-busy="true" />;
  if (!user)
    return (
      <div className="card mx-auto max-w-xl text-center">
        <h1 className="text-2xl font-bold">রিপোর্ট দেখতে প্রোফাইল খুলুন</h1>
        <Link href="/" className="btn-primary mt-4">
          হোম পাতায় যান
        </Link>
      </div>
    );
  return <Report userId={user.id} date={date} />;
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

  if (error) return <p className="card text-bad">{error}</p>;
  if (!r) return <div className="card h-96 animate-pulse" aria-busy="true" />;

  return (
    <article className="print-report mx-auto max-w-4xl space-y-5">
      <div className="no-print flex flex-wrap items-center justify-between gap-2">
        <Link href="/speaking" className="text-sm text-brand hover:underline">
          ← Speaking পরিসংখ্যান
        </Link>
        <div className="flex flex-wrap gap-2">
          {r.nav.prev ? (
            <Link href={`/speaking/report?date=${r.nav.prev}`} className="btn-ghost px-3 py-1.5 text-sm">
              ← আগের দিন
            </Link>
          ) : null}
          {r.nav.next ? (
            <Link href={`/speaking/report?date=${r.nav.next}`} className="btn-ghost px-3 py-1.5 text-sm">
              পরের দিন →
            </Link>
          ) : null}
          {!r.empty ? (
            <button type="button" className="btn-ghost px-3 py-1.5 text-sm" onClick={() => window.print()}>
              🖨️ প্রিন্ট / PDF
            </button>
          ) : null}
        </div>
      </div>

      <header className="card">
        <p className="text-sm font-semibold text-brand">🎙️ Speaking রিপোর্ট</p>
        <h1 className="text-2xl font-bold sm:text-3xl">{longDate(r.date)}</h1>
        <p className="mt-1 text-muted">{r.isToday ? "আজ এ পর্যন্ত যা বলেছেন তার বিশ্লেষণ (দিন শেষে আরও পূর্ণ হবে)।" : "এই দিনে আপনি যা বলেছেন তার বিশ্লেষণ, আর পরের দিনের উন্নতির পরিকল্পনা।"}</p>
      </header>

      {r.empty ? (
        <div className="card text-center">
          <p className="text-muted">এই দিনে কোনো কথা বলা হয়নি।</p>
          <div className="mt-3 flex flex-wrap justify-center gap-2">
            <Link href="/teacher" className="btn-primary">
              👩‍🏫 ক্লাসে কথা বলুন
            </Link>
            <Link href="/partner" className="btn-ghost">
              📞 পার্টনারের সাথে কথা
            </Link>
          </div>
        </div>
      ) : (
        <Full r={r} userId={userId} />
      )}
    </article>
  );
}

type Full = Extract<SpeakingReport, { empty: false }>;

const dash = (n: number | null | undefined) => (n == null ? "—" : bnNum(n));

function Delta({ now, then, unit = "", better = "up" }: { now: number | null; then: number | null | undefined; unit?: string; better?: "up" | "down" }) {
  if (now == null || then == null) return null;
  const d = Math.round((now - then) * 10) / 10;
  if (Math.abs(d) < 0.5) return <span className="text-xs text-muted">→ আগের মতো</span>;
  const good = better === "up" ? d > 0 : d < 0;
  return (
    <span className={`text-xs font-medium ${good ? "text-good" : "text-bad"}`}>
      {d > 0 ? "▲" : "▼"} {bnNum(Math.abs(d))}
      {unit} {good ? "ভালো" : "কম"}
    </span>
  );
}

function Num({ label, value, children }: { label: string; value: string | number; children?: React.ReactNode }) {
  return (
    <div className="rounded-xl bg-paper p-3">
      <p className="text-xs text-muted">{label}</p>
      <p className="text-xl font-bold text-ink">{typeof value === "number" ? bnNum(value) : value}</p>
      {children}
    </div>
  );
}

function Full({ r, userId }: { r: Full; userId: string }) {
  const { m, s, prev, avg7 } = r;
  return (
    <>
      <section className="card space-y-4" aria-labelledby="sum-h">
        <h2 id="sum-h" className="text-lg font-semibold">
          এক নজরে
        </h2>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          <Num label="Speaking স্কোর (১০০-তে)" value={s.overall ?? "—"}>
            <Delta now={s.overall} then={prev?.s.overall} />
          </Num>
          <Num label="আনুমানিক লেভেল" value={r.level?.level ?? "—"} />
          <Num label="ইংরেজিতে উত্তর" value={m.turns}>
            <span className="text-xs text-muted">{bnNum(m.spoken)} মুখে · {bnNum(m.words)} শব্দ</span>
          </Num>
          <Num label="নির্ভুল উত্তর" value={m.accuracy != null ? `${bnNum(m.accuracy)}%` : "—"}>
            <Delta now={m.accuracy} then={prev?.m.accuracy} unit="%" />
          </Num>
          <Num label="গড় উত্তর" value={m.mlu != null ? `${bnNum(m.mlu)} শব্দ` : "—"}>
            <Delta now={m.mlu} then={prev?.m.mlu} />
          </Num>
          <Num label="ভুল / ১০০ শব্দ" value={m.errPer100 ?? "—"}>
            <Delta now={m.errPer100} then={prev?.m.errPer100} better="down" />
          </Num>
          <Num label="কথার গতি" value={m.voice.wpm != null ? `${bnNum(m.voice.wpm)}/মি.` : "—"}>
            <Delta now={m.voice.wpm} then={prev?.m.voice.wpm} />
          </Num>
          <Num label="মুখে বলেছেন" value={`${bnNum(m.voice.minutes)} মি.`} />
        </div>
        <div>
          <p className="text-sm font-semibold">স্কোরের ভাগ</p>
          <ul className="mt-2 grid gap-2 sm:grid-cols-5">
            {PARTS.filter((p) => s[p.id] != null).map((p) => (
              <li key={p.id} className="text-sm">
                <div className="flex justify-between">
                  <span className="text-muted">{p.label}</span>
                  <b>{bnNum(s[p.id] ?? 0)}</b>
                </div>
                <div className="mt-1 h-2 overflow-hidden rounded-full bg-line" aria-hidden>
                  <div className="h-full rounded-r bg-brand" style={{ width: `${s[p.id]}%` }} />
                </div>
              </li>
            ))}
          </ul>
        </div>
        {avg7 ? (
          <p className="text-sm text-muted">
            আগের ৭ দিনের গড়: স্কোর {dash(avg7.overall)}, নির্ভুল {dash(avg7.accuracy)}%, গড় উত্তর {dash(avg7.mlu)} শব্দ
            {avg7.wpm ? `, গতি ${bnNum(avg7.wpm)}/মি.` : ""}।
          </p>
        ) : null}
      </section>

      <AiPart r={r} userId={userId} />

      {r.wins.length || r.best.length ? (
        <section className="card" aria-labelledby="wins-h">
          <h2 id="wins-h" className="text-lg font-semibold">
            ✅ যা ভালো হয়েছে
          </h2>
          {r.wins.length ? (
            <ul className="mt-2 list-disc space-y-1 pl-5">
              {r.wins.map((w) => (
                <li key={w}>{w}</li>
              ))}
            </ul>
          ) : null}
          {r.best.length ? (
            <div className="mt-3">
              <p className="text-sm text-muted">আজকের সেরা (নির্ভুল) বাক্যগুলো:</p>
              <ul className="mt-1 space-y-1">
                {r.best.map((b) => (
                  <li key={b} className="flex items-center gap-2 rounded-lg bg-good-soft px-3 py-1.5 text-sm">
                    <span aria-hidden>✓</span> <span className="flex-1">{b}</span>
                    <SpeakButton text={b} className="no-print" />
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
        </section>
      ) : null}

      <section className="card" aria-labelledby="wrong-h">
        <h2 id="wrong-h" className="text-lg font-semibold">
          ❌ কী ভুল হয়েছে
        </h2>
        {r.mistakes.length ? (
          <div className="mt-3 space-y-4">
            {r.mistakes.map((c) => (
              <div key={c.id} className="rounded-xl border border-line p-4">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <h3 className="font-semibold">{c.label}</h3>
                  <span className="chip">{c.count}বার</span>
                </div>
                <p className="mt-1 text-sm text-muted">{c.ruleBn}</p>
                <ul className="mt-3 space-y-2">
                  {c.examples.map((e, i) => (
                    <li key={i} className="rounded-lg bg-paper p-3 text-sm">
                      <p>
                        <span className="mr-1 text-bad" aria-label="আপনি বলেছেন">
                          ✗
                        </span>
                        <span className="text-muted line-through decoration-bad/50">{e.said}</span>
                      </p>
                      {e.corrected ? (
                        <p className="mt-0.5 flex items-center gap-2">
                          <span className="text-good" aria-label="ঠিক">
                            ✓
                          </span>
                          <span className="font-medium">{e.corrected}</span>
                          <SpeakButton text={e.corrected} className="no-print" />
                        </p>
                      ) : null}
                      {e.words.length ? (
                        <p className="mt-1 text-xs text-muted">
                          বদল:{" "}
                          {e.words.map((w, k) => (
                            <span key={k} className="mr-2">
                              {w.said ? <s>{w.said}</s> : <i>(ছিল না)</i>} → <b className="text-ink">{w.fixed || "(বাদ)"}</b>
                            </span>
                          ))}
                        </p>
                      ) : null}
                      {e.tip ? <p className="mt-1 text-xs text-muted">💡 {e.tip}</p> : null}
                      <p className="mt-1 text-xs text-muted">{e.source}</p>
                    </li>
                  ))}
                </ul>
                <Link href={`/grammar/${c.grammar}`} className="no-print mt-2 inline-block text-sm text-brand hover:underline">
                  নিয়মটা বিস্তারিত দেখুন →
                </Link>
              </div>
            ))}
          </div>
        ) : (
          <p className="mt-2 text-muted">{m.judged
              ? "এই দিনে AI কোনো ভুল ধরেনি। দারুণ! 🎉"
              : m.turns
                ? "এই দিনের উত্তরগুলো যাচাই হয়নি (যেমন লেভেল পরীক্ষা)।"
                : "এই দিনে শিক্ষক, পার্টনার বা চ্যাটবটের সাথে ইংরেজিতে কোনো উত্তর নেই — শুধু মাইকে অনুশীলন। ভুল ধরতে AI-এর সাথে কথা বলুন।"}</p>
        )}
      </section>

      <section className="grid gap-4 md:grid-cols-2">
        <div className="card" aria-labelledby="flu-h">
          <h2 id="flu-h" className="text-lg font-semibold">
            🗣️ সাবলীলতা
          </h2>
          {r.fluency.wpm != null || r.fluency.pausesPerMin != null ? (
            <>
              <dl className="mt-2 grid grid-cols-2 gap-2 text-sm">
                <div>
                  <dt className="text-muted">গতি</dt>
                  <dd className="font-semibold">{r.fluency.wpm ?? "—"} শব্দ/মিনিট</dd>
                </div>
                <div>
                  <dt className="text-muted">থামা</dt>
                  <dd className="font-semibold">{r.fluency.pausesPerMin ?? "—"} বার/মিনিট</dd>
                </div>
                <div>
                  <dt className="text-muted">লম্বা থামা (১.৫ সে.+)</dt>
                  <dd className="font-semibold">{bnNum(r.fluency.longPauses)}টা</dd>
                </div>
                <div>
                  <dt className="text-muted">um / একই শব্দ দুবার</dt>
                  <dd className="font-semibold">{r.fluency.fillersPer100 ?? "—"} / ১০০ শব্দ</dd>
                </div>
              </dl>
              {r.fluency.pausesAfter.length ? (
                <p className="mt-2 text-sm">
                  যে শব্দের পরে থেমেছেন: {r.fluency.pausesAfter.map((p) => `“${p.word}” (${p.count})`).join(", ")}
                </p>
              ) : null}
              <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-muted">
                {r.fluency.notes.map((n) => (
                  <li key={n}>{n}</li>
                ))}
              </ul>
            </>
          ) : (
            <p className="mt-2 text-sm text-muted">এই দিনে মাইকে বলা হয়নি, বা গতি মাপার মতো যথেষ্ট কথা ছিল না। কথা মুখে বললে গতি আর থামা মাপা যাবে।</p>
          )}
        </div>
        <div className="card" aria-labelledby="voc-h">
          <h2 id="voc-h" className="text-lg font-semibold">
            📚 শব্দ, tense ও উচ্চারণ
          </h2>
          <div className="mt-2 space-y-2 text-sm">
            {m.courseWords.length ? (
              <p>
                <span className="text-muted">কোর্সের যে শব্দগুলো নিজে বলেছেন: </span>
                {m.courseWords.slice(0, 15).join(", ")}
              </p>
            ) : null}
            {m.overused.map((o) => (
              <p key={o.word}>
                “{o.word}” {bnNum(o.count)}বার বলেছেন — এর বদলে চেষ্টা করুন: <b>{o.try.join(", ")}</b>
              </p>
            ))}
            <div>
              <p className="text-muted">এই দিনে বলা tense:</p>
              <ul className="mt-1 flex flex-wrap gap-1.5">
                {r.tenses.map((t) => (
                  <li key={t.id} className={`chip ${t.count ? "" : "opacity-60"}`}>
                    {t.count ? "✓" : "○"} {t.name}
                    {t.count ? ` ×${bnNum(t.count)}` : ""}
                  </li>
                ))}
              </ul>
            </div>
            {r.pron.score != null || r.pron.clarity != null ? (
              <p>
                <span className="text-muted">উচ্চারণ: </span>
                {r.pron.score != null ? `যাচাইয়ে ${bnNum(r.pron.score)}/১০০ (${bnNum(r.pron.tries)} বার)` : ""}
                {r.pron.score != null && r.pron.clarity != null ? " · " : ""}
                {r.pron.clarity != null ? `AI শোনার স্পষ্টতা ${bnNum(r.pron.clarity)}/১০০` : ""}
                {r.pron.wrongWords.length ? (
                  <>
                    <br />
                    <span className="text-muted">ঠিক আসেনি: </span>
                    {r.pron.wrongWords.join(", ")}
                  </>
                ) : null}
              </p>
            ) : null}
          </div>
        </div>
      </section>

      <Plan r={r} />
    </>
  );
}

function Plan({ r }: { r: Full }) {
  const p = r.plan;
  return (
    <section className="card border-brand/30" aria-labelledby="plan-h">
      <p className="text-sm font-semibold text-brand">{longDate(p.forDate)}</p>
      <h2 id="plan-h" className="text-xl font-bold">
        🎯 পরের দিনের উন্নতির পরিকল্পনা
      </h2>
      <p className="mt-1 text-sm text-muted">শেষ কয়েক দিনের ভুলের হার, কতটা বাড়ছে বা কমছে, আর কথা বলায় কতটা জরুরি — এসব মিলিয়ে বাছাই করা। AI শিক্ষকও পরের ক্লাসে এগুলোতে বেশি জোর দেবেন।</p>
      {p.focus.length ? (
        <ol className="mt-4 space-y-3">
          {p.focus.map((f, i) => (
            <li key={f.id} className="rounded-xl border border-line p-4">
              <h3 className="font-semibold">
                {bnNum(i + 1)}. {f.label}
              </h3>
              <p className="mt-0.5 text-sm text-muted">{f.whyBn}</p>
              <p className="mt-2 text-sm">{f.ruleBn}</p>
              {f.drills.length ? (
                <div className="mt-2">
                  <p className="text-sm font-medium">নিজের বাক্য ঠিক করে ৩ বার জোরে বলুন:</p>
                  <ul className="mt-1 space-y-1">
                    {f.drills.map((d, k) => (
                      <li key={k} className="flex flex-wrap items-center gap-2 rounded-lg bg-paper px-3 py-1.5 text-sm">
                        <span className="text-muted line-through">{d.said}</span>
                        <span aria-hidden>→</span>
                        <b>{d.corrected}</b>
                        {!d.corrected.endsWith("…") ? <SpeakButton text={d.corrected} className="no-print" /> : null}
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null}
              <p className="mt-2 text-sm">
                <span className="font-medium">🎯 লক্ষ্য:</span> {f.targetBn}
              </p>
              <div className="no-print mt-2 flex flex-wrap gap-2">
                {f.links.map((l) => (
                  <Link key={l.href} href={l.href} className="chip hover:border-brand/40 hover:bg-brand-soft">
                    {l.label} →
                  </Link>
                ))}
              </div>
            </li>
          ))}
        </ol>
      ) : (
        <p className="mt-3 text-sm">বড় কোনো ভুলের ধারা নেই। পরের দিন বেশি কথা বলুন, লম্বা উত্তর দিন, নতুন শব্দ ব্যবহার করুন।</p>
      )}
      {p.tenseChallenge ? (
        <div className="mt-3 rounded-xl bg-violet-soft p-4 text-sm">
          <p className="font-semibold">⏱️ Tense চ্যালেঞ্জ: {p.tenseChallenge.name}</p>
          <p className="mt-1">{p.tenseChallenge.textBn}</p>
          <p className="mt-1 text-muted">গঠন: {p.tenseChallenge.formula}</p>
          <Link href={p.tenseChallenge.href} className="no-print mt-1 inline-block text-brand hover:underline">
            অনুশীলন করুন →
          </Link>
        </div>
      ) : null}
      <div className="mt-3 rounded-xl bg-paper p-4 text-sm">
        <p className="font-semibold">পরের দিনের সংখ্যার লক্ষ্য</p>
        <ul className="mt-1 list-disc space-y-0.5 pl-5">
          <li>অন্তত {bnNum(p.targets.answers)}টা উত্তর ইংরেজিতে (ক্লাস + পার্টনার)</li>
          {p.targets.accuracy != null ? <li>নির্ভুল উত্তর {bnNum(p.targets.accuracy)}% বা বেশি</li> : null}
          {p.targets.mlu != null ? <li>গড় উত্তর {bnNum(p.targets.mlu)} শব্দ</li> : null}
          {p.targets.wpm != null ? <li>গতি মিনিটে {bnNum(p.targets.wpm)} শব্দের কাছাকাছি</li> : null}
        </ul>
      </div>
      {p.more.length ? (
        <details className="mt-3 text-sm">
          <summary className="cursor-pointer font-medium">আরও যা উন্নতি করা যায় ({p.more.length})</summary>
          <ul className="mt-2 space-y-2">
            {p.more.map((f) => (
              <li key={f.id} className="rounded-lg bg-paper p-3">
                <b>{f.label}</b> — {f.whyBn}
                <br />
                <span className="text-muted">{f.ruleBn}</span>
              </li>
            ))}
          </ul>
        </details>
      ) : null}
    </section>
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
  return (
    <section className="card bg-gradient-to-br from-white to-violet-soft/70" aria-labelledby="ai-h">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <h2 id="ai-h" className="text-lg font-semibold">
          👩‍🏫 AI শিক্ষকের বিশ্লেষণ
        </h2>
        {ai && r.aiAvailable ? (
          <button type="button" onClick={make} disabled={busy} className="no-print text-sm text-brand hover:underline disabled:opacity-50">
            {busy ? "লিখছেন…" : "↻ আবার লিখুন"}
          </button>
        ) : null}
      </div>
      {ai ? (
        <div className="mt-2 space-y-3">
          <p className="leading-relaxed">{ai.summaryBn}</p>
          {ai.wrongBn.length ? (
            <div>
              <p className="text-sm font-semibold">ভুলগুলো কেন হলো</p>
              <ul className="mt-1 list-disc space-y-1 pl-5 text-sm">
                {ai.wrongBn.map((w) => (
                  <li key={w}>{w}</li>
                ))}
              </ul>
            </div>
          ) : null}
          {ai.tomorrowBn.length ? (
            <div>
              <p className="text-sm font-semibold">পরের দিন যা করবেন</p>
              <ol className="mt-1 list-decimal space-y-1 pl-5 text-sm">
                {ai.tomorrowBn.map((w) => (
                  <li key={w}>{w}</li>
                ))}
              </ol>
            </div>
          ) : null}
          {ai.practice.length ? (
            <div>
              <p className="text-sm font-semibold">বলার অনুশীলনের বাক্য</p>
              <ul className="mt-1 space-y-1">
                {ai.practice.map((p) => (
                  <li key={p.en} className="flex items-start gap-2 rounded-lg bg-white/80 px-3 py-1.5 text-sm">
                    <SpeakButton text={p.en} className="no-print" />
                    <span>
                      <b>{p.en}</b>
                      <br />
                      <span className="text-muted">{p.bn}</span>
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
        </div>
      ) : (
        <div className="no-print mt-2">
          <p className="text-sm text-muted">AI শিক্ষক আপনার এই দিনের বাক্যগুলো পড়ে বাংলায় সারাংশ, ভুলের কারণ আর পরের দিনের অনুশীলনের বাক্য লিখে দেবেন।</p>
          {r.m.turns >= 3 ? (
            <button type="button" onClick={make} disabled={busy} className="btn-primary mt-2">
              {busy ? "লিখছেন…" : "✨ AI বিশ্লেষণ তৈরি করুন"}
            </button>
          ) : (
            <p className="mt-2 text-sm">এর জন্য এই দিনে অন্তত ৩টা ইংরেজি উত্তর লাগবে (এখন {r.m.turns}টা)।</p>
          )}
        </div>
      )}
      {error ? <p className="mt-2 text-sm text-bad">{error}</p> : null}
    </section>
  );
}
