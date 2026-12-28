"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { bnNum } from "@/lib/bn";
import { answerListening, ApiError, getListeningState } from "@/lib/api";
import { celebrate } from "@/lib/celebrate";
import type { ListenLevel, ListeningAbility, ListeningItem, ListeningResult, ListeningState, ListeningSummary } from "@/lib/types";
import { CEFR, LEVEL_CHIP } from "@/lib/cefr";
import { useLearner } from "./LearnerProvider";
import { SpeakButton, speakSequence, stopSpeaking } from "./SpeakButton";

const LEVELS: ListenLevel[] = [...CEFR];
const SURE_BN = { low: "এখনো কম তথ্য", medium: "মোটামুটি নিশ্চিত", high: "বেশ নিশ্চিত" } as const;

/** The learner's listening level and how comfortable each level is (from the IRT model). */
function AbilityCard({ ability }: { ability: ListeningAbility }) {
  return (
    <section className="card" aria-labelledby="listen-ability">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 id="listen-ability" className="text-lg font-bold">
          👂 আপনার শোনার লেভেল (ML): <span className="text-brand">{ability.answered ? ability.level : "—"}</span>
        </h2>
        <span className="chip bg-paper text-xs">
          {bnNum(ability.answered)} উত্তর · {SURE_BN[ability.sure]}
        </span>
      </div>
      <p className="bn mt-1 text-sm text-muted">
        {ability.answered
          ? "প্রতিটা লেভেলের প্রশ্নে মডেলের হিসাবে আপনি কত ভাগ পারবেন। ৭০%-এর কাছের অংশগুলোতে সবচেয়ে বেশি শেখা হয়।"
          : "এখনো কোনো উত্তর নেই, তাই হিসাবটা আপনার লেভেল টেস্ট (না থাকলে শুরুর লেভেল) থেকে। কয়েকটা শুনে উত্তর দিলেই নিজের মতো হয়ে যাবে।"}
      </p>
      <ul className="mt-3 grid grid-cols-5 gap-1.5 sm:gap-2">
        {ability.comfort.map((c) => (
          <li key={c.level} className="rounded-xl bg-paper p-1.5 text-center sm:p-2">
            <p className="text-xs font-semibold text-muted">{c.level}</p>
            <p className={`font-bold tabular-nums sm:text-xl ${c.p >= 80 ? "text-good" : c.p >= 55 ? "text-brand" : "text-warn"}`}>{bnNum(c.p)}%</p>
            <div className="mt-1 h-1.5 rounded-full bg-line/60" aria-hidden>
              <div className={`h-1.5 rounded-full ${c.p >= 80 ? "bg-good" : c.p >= 55 ? "bg-brand" : "bg-warn"}`} style={{ width: `${c.p}%` }} />
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}

/** The /listening list: every piece by level, with the learner's predicted score and the model's pick. */
export function ListeningBoard({ items }: { items: ListeningSummary[] }) {
  const { user } = useLearner();
  const [state, setState] = useState<{ id: string; data: ListeningState } | null>(null);
  useEffect(() => {
    if (!user) return;
    let alive = true;
    getListeningState(user.id).then(
      (data) => alive && setState({ id: user.id, data }),
      () => {}
    );
    return () => {
      alive = false;
    };
  }, [user]);
  const mine = user && state?.id === user.id ? state.data : null;
  const byId = new Map(mine?.items.map((x) => [x.id, x]));
  const next = mine?.next ? items.find((x) => x.id === mine.next) : undefined;
  const nextInfo = next ? byId.get(next.id) : undefined;

  return (
    <div className="space-y-6">
      {mine ? <AbilityCard ability={mine.ability} /> : null}
      {next && nextInfo ? (
        <Link href={`/listening/${next.id}`} className="card flex flex-wrap items-center gap-4 border-brand bg-brand-soft transition hover:-translate-y-0.5">
          <span className="text-4xl" aria-hidden>
            {next.icon}
          </span>
          <div className="min-w-0 flex-[1_1_12rem]">
            <p className="text-xs font-semibold text-brand">🎯 মডেল আপনার জন্য বেছেছে</p>
            <p className="text-lg font-semibold">{next.title}</p>
            <p className="bn text-sm text-muted">
              {next.titleBn} · {next.level} · প্রায় {bnNum(nextInfo.predicted)}% পারবেন: কঠিনও না, সহজও না
            </p>
          </div>
          <span className="btn-primary">শুনুন →</span>
        </Link>
      ) : null}
      {!user ? (
        <p className="bn rounded-xl bg-warn-soft p-3 text-sm">
          প্রোফাইল খুললে উত্তর যাচাই হবে, আর মডেল আপনার শোনার লেভেল মেপে ঠিক মাপের অংশ বেছে দেবে।{" "}
          <Link href="/" className="font-semibold text-brand underline">
            হোম পাতায় নাম দিন
          </Link>
        </p>
      ) : null}
      {LEVELS.map((level) => {
        const list = items.filter((x) => x.level === level);
        if (!list.length) return null;
        return (
          <section key={level} aria-labelledby={`lv-${level}`}>
            <h2 id={`lv-${level}`} className="flex items-center gap-2 text-xl font-bold">
              <span className={`chip ${LEVEL_CHIP[level]}`}>{level}</span>
              {mine ? <span className="text-sm font-normal text-muted">এই লেভেলে আপনি প্রায় {bnNum(mine.ability.comfort.find((c) => c.level === level)?.p ?? 0)}% পারবেন</span> : null}
            </h2>
            <ol className="mt-3 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {list.map((x) => {
                const s = byId.get(x.id);
                return (
                  <li key={x.id}>
                    <Link
                      href={`/listening/${x.id}`}
                      className={`card group flex h-full flex-col transition hover:-translate-y-0.5 hover:border-brand ${x.id === mine?.next ? "border-brand" : ""}`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <span className="text-4xl" aria-hidden>
                          {x.icon}
                        </span>
                        {s?.done ? (
                          <span className={`chip text-xs ${s.score === s.of ? "bg-good-soft text-good" : "bg-paper"}`}>
                            ✓ {bnNum(s.score ?? 0)}/{bnNum(s.of)}
                          </span>
                        ) : null}
                      </div>
                      <h3 className="mt-2 text-lg font-semibold group-hover:text-brand">{x.title}</h3>
                      <p className="bn text-sm text-muted">{x.titleBn}</p>
                      <p className="mt-auto pt-3 text-xs text-muted">
                        {x.kind === "dialogue" ? "🗣️ কথোপকথন" : "🎙️ একজনের কথা"} · {bnNum(x.lines)} লাইন · {bnNum(x.questions)} প্রশ্ন
                        {s ? ` · অনুমান ${bnNum(s.predicted)}%` : ""}
                      </p>
                    </Link>
                  </li>
                );
              })}
            </ol>
          </section>
        );
      })}
    </div>
  );
}

const SPEEDS = [
  { rate: 0.75, bn: "ধীরে" },
  { rate: 0.9, bn: "মাঝারি" },
  { rate: 1, bn: "স্বাভাবিক" },
];

/** One piece: listen (text hidden), answer, then see the answers, the model's update and the transcript. */
export function ListeningPlayer({ item }: { item: ListeningItem }) {
  const { user, refresh } = useLearner();
  const [rate, setRate] = useState(0.9);
  const [plays, setPlays] = useState(0);
  const [line, setLine] = useState<number | null>(null);
  const [answers, setAnswers] = useState<(number | null)[]>(() => item.questions.map(() => null));
  const [result, setResult] = useState<ListeningResult | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => () => stopSpeaking(), []);

  function play(from = 0) {
    setPlays((p) => p + 1);
    const lines = item.lines.slice(from);
    speakSequence(
      lines.map((l) => ({ text: l.en, pitch: item.speakers[l.who]?.pitch ?? 1, rate })),
      (i) => setLine(from + i),
      () => setLine(null)
    );
  }
  function stop() {
    stopSpeaking();
    setLine(null);
  }

  async function submit() {
    if (!user || answers.some((a) => a == null)) return;
    setBusy(true);
    setError(null);
    stop();
    try {
      const r = await answerListening(user.id, item.id, answers as number[], Math.max(1, plays));
      setResult(r);
      if (r.right === item.questions.length) celebrate();
      if (r.xp) refresh();
    } catch (e) {
      setError(e instanceof ApiError ? e.message : (e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  function again() {
    setResult(null);
    setAnswers(item.questions.map(() => null));
    setPlays(0);
  }

  const speaking = line != null ? item.lines[line] : null;
  const ready = answers.every((a) => a != null);

  return (
    <div className="space-y-6">
      <section className="card space-y-4" aria-label="শুনুন">
        <div className="flex flex-wrap items-center gap-2">
          {line == null ? (
            <button type="button" className="btn-primary" onClick={() => play()}>
              ▶ {plays ? "আবার শুনুন" : "শুনুন"}
            </button>
          ) : (
            <button type="button" className="btn-primary" onClick={stop}>
              ■ থামান
            </button>
          )}
          <div className="flex gap-1" role="group" aria-label="গতি">
            {SPEEDS.map((s) => (
              <button
                key={s.rate}
                type="button"
                onClick={() => setRate(s.rate)}
                aria-pressed={rate === s.rate}
                className={`chip text-xs ${rate === s.rate ? "bg-brand text-white" : "bg-paper"}`}
              >
                {s.bn}
              </button>
            ))}
          </div>
          <span className="ml-auto text-sm text-muted">শুনেছেন {plays} বার</span>
        </div>
        <div className="flex flex-wrap gap-2" aria-live="polite">
          {Object.entries(item.speakers).map(([who, s]) => (
            <span key={who} className={`chip ${speaking?.who === who ? "bg-brand text-white" : "bg-paper text-muted"}`}>
              {speaking?.who === who ? "🔊 " : ""}
              {s.name}
            </span>
          ))}
          {line != null ? (
            <span className="text-sm text-muted">
              লাইন {bnNum(line + 1)}/{bnNum(item.lines.length)}
            </span>
          ) : null}
        </div>
        <p className="bn text-sm text-muted">
          💡 প্রথমবার লেখা ছাড়া শুনুন। না বুঝলে আবার শুনুন বা গতি কমান: কতবার শুনলেন সেটাও মডেল হিসাবে নেয়। লেখা আর বাংলা উত্তর দেওয়ার পরে দেখাবে।
        </p>
      </section>

      <section className="card space-y-5" aria-label="প্রশ্ন">
        <h2 className="text-lg font-bold">প্রশ্ন</h2>
        {item.questions.map((q, qi) => {
          const r = result?.results[qi];
          return (
            <fieldset key={qi} className="space-y-2">
              <legend className="font-semibold">
                {bnNum(qi + 1)}. {q.q}
              </legend>
              <div className={`grid gap-2 ${q.options.length === 3 ? "sm:grid-cols-3" : "sm:grid-cols-2"}`}>
                {q.options.map((o, oi) => {
                  const picked = answers[qi] === oi;
                  const cls = r
                    ? oi === r.answer
                      ? "border-good bg-good-soft"
                      : picked
                        ? "border-bad bg-bad-soft"
                        : "border-line opacity-70"
                    : picked
                      ? "border-brand bg-brand-soft"
                      : "border-line hover:border-brand";
                  return (
                    <button
                      key={oi}
                      type="button"
                      disabled={!!result || busy}
                      onClick={() => setAnswers((a) => a.map((v, i) => (i === qi ? oi : v)))}
                      aria-pressed={picked}
                      className={`rounded-xl border-2 p-3 text-left transition ${cls}`}
                    >
                      {r && oi === r.answer ? "✓ " : r && picked ? "✗ " : ""}
                      {o}
                    </button>
                  );
                })}
              </div>
              {r ? <p className={`bn rounded-xl p-2 text-sm ${r.correct ? "bg-good-soft" : "bg-warn-soft"}`}>{r.whyBn}</p> : null}
            </fieldset>
          );
        })}
        {!result ? (
          user ? (
            <button type="button" className="btn-primary" disabled={!ready || busy} onClick={() => void submit()}>
              {busy ? "যাচাই হচ্ছে…" : ready ? "উত্তর যাচাই করুন" : "সব প্রশ্নের উত্তর দিন"}
            </button>
          ) : (
            <p className="bn rounded-xl bg-warn-soft p-3 text-sm">
              উত্তর যাচাই করতে প্রোফাইল লাগবে।{" "}
              <Link href="/" className="font-semibold text-brand underline">
                হোম পাতায় নাম দিন
              </Link>
            </p>
          )
        ) : null}
        {error ? <p className="bn text-sm text-bad">{error}</p> : null}
      </section>

      {result ? (
        <section className="card animate-rise space-y-3" aria-label="ফলাফল">
          <p className="text-2xl font-bold">
            {bnNum(result.right)}/{bnNum(item.questions.length)} ঠিক {result.right === item.questions.length ? "🎉" : ""}
          </p>
          <p className="bn text-sm">
            👂 শোনার লেভেল (ML): {result.before.level} → <span className="font-semibold text-brand">{result.after.level}</span>
            {result.after.theta > result.before.theta + 0.01 ? " ↑" : result.after.theta < result.before.theta - 0.01 ? " ↓" : ""} ·{" "}
            {SURE_BN[result.after.sure]}
            {result.xp ? ` · +${bnNum(result.xp)} XP` : ""}
            {result.attempt > 1 ? ` · ${bnNum(result.attempt)} নম্বর চেষ্টা (মডেল প্রথমবারের উত্তরকেই বেশি গুরুত্ব দেয়)` : ""}
          </p>
          <div className="flex flex-wrap gap-2">
            <button type="button" className="btn-ghost" onClick={again}>
              ↺ আবার চেষ্টা
            </button>
            <Link href="/listening" className="btn-primary">
              পরের listening →
            </Link>
          </div>
        </section>
      ) : null}

      {result ? (
        <section className="card space-y-3" aria-label="লেখা">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-lg font-bold">📜 যা বলা হয়েছিল</h2>
            <button type="button" className="btn-ghost text-sm" onClick={() => (line == null ? play() : stop())}>
              {line == null ? "▶ লেখা দেখে শুনুন" : "■ থামান"}
            </button>
          </div>
          <ol className="space-y-2">
            {item.lines.map((l, i) => (
              <li key={i} className={`flex items-start gap-3 rounded-xl p-2 ${line === i ? "bg-brand-soft" : ""}`}>
                <span className="w-20 shrink-0 pt-0.5 text-sm font-semibold text-muted">{item.speakers[l.who]?.name ?? l.who}</span>
                <div className="min-w-0 flex-1">
                  <p>{l.en}</p>
                  <p className="bn text-sm text-muted">{l.bn}</p>
                </div>
                <SpeakButton text={l.en} />
              </li>
            ))}
          </ol>
        </section>
      ) : null}
    </div>
  );
}
