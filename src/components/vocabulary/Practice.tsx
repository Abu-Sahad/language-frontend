"use client";

import { useEffect, useRef, useState } from "react";
import { answerVocab, getVocabPractice } from "@/lib/api";
import { bnNum } from "@/lib/bn";
import { celebrate } from "@/lib/celebrate";
import { judgeWord } from "@/lib/judgeWord";
import type { VocabQuestion } from "@/lib/types";
import { Ring } from "../Ring";
import { SpeakButton, speak } from "../SpeakButton";
import type { Vocab } from "./Vocabulary";

/** The quick check comes five words at a time, each five chosen by the answers before it. */
const CHECK_STEP = 5;
const CHECK_TOTAL = 15;

type Item = VocabQuestion & { again?: boolean };
type Result = { ok: boolean; close?: boolean; picked: string | null };

const KIND_BN: Record<VocabQuestion["kind"], string> = {
  mean: "মানে বাছুন",
  listen: "শুনে মানে বাছুন",
  gap: "ফাঁকা জায়গার শব্দ বাছুন",
  recall: "ইংরেজিতে লিখুন",
  check: "শব্দটা জানেন?",
};

/** Pick what to practise, then a round of ten mixed questions. */
export function Practice({ vocab, learnerId, onRevise }: { vocab: Vocab; learnerId: string; onRevise: () => void }) {
  const [round, setRound] = useState<{ from: string; items: VocabQuestion[] } | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [level, setLevel] = useState<string | null>(null);

  const states = Object.values(vocab.shelf?.words ?? {}).map((s) => s[0]);
  const mine = states.filter((s) => s !== "known").length;
  const here = level ?? vocab.list.levels[vocab.shelf?.level ?? 0].code;

  async function start(from: string) {
    setBusy(from);
    setError(null);
    try {
      const r = await getVocabPractice(learnerId, from, from === "check" ? CHECK_STEP : 10);
      if (r.items.length) setRound(r);
      else setError("এই তালিকায় এখন কোনো শব্দ নেই।");
    } catch (e) {
      setError(e instanceof Error ? e.message : "প্রশ্ন আনা যায়নি");
    } finally {
      setBusy(null);
    }
  }

  if (round)
    return (
      <Round
        key={round.items.map((x) => x.en).join()}
        items={round.items}
        check={round.from === "check"}
        learnerId={learnerId}
        onAgain={() => void start(round.from)}
        onRevise={onRevise}
        onClose={() => {
          setRound(null);
          vocab.reload();
        }}
      />
    );

  const choices = [
    { from: "mine", icon: "📚", title: "আমার পড়া শব্দ", body: mine ? `দাগ দেওয়া ${bnNum(mine)}টা থেকে মিশিয়ে` : "আগে কয়েকটা শব্দে “পড়েছি” দাগ দিন", off: mine < 1 },
    { from: "weak", icon: "🧠", title: "যেগুলো ভুলে যাচ্ছি", body: "স্মৃতির মডেল যেগুলোকে সবচেয়ে দুর্বল মনে করছে", off: mine < 1 },
    { from: "next", icon: "🧭", title: "ঠিক পরের নতুন শব্দ", body: "আপনার নাগালের মধ্যে, কিন্তু এখনো অজানা", off: false },
    { from: "check", icon: "⚡", title: "শব্দ যাচাই", body: "১৫টা শব্দ, ২ মিনিট: কোনগুলো আগে থেকেই জানেন", off: false },
  ];

  return (
    <div className="space-y-5">
      <ul className="grid gap-4 sm:grid-cols-2">
        {choices.map((c, i) => (
          <li key={c.from} className="animate-rise" style={{ animationDelay: `${i * 60}ms` }}>
            <button
              type="button"
              disabled={c.off || !!busy}
              onClick={() => void start(c.from)}
              className="group flex h-full w-full items-center gap-4 rounded-2xl border border-line bg-white p-5 text-left transition hover:-translate-y-0.5 hover:border-teal hover:shadow-md disabled:pointer-events-none disabled:opacity-55"
            >
              <span aria-hidden className={`flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-teal-soft text-3xl transition group-hover:scale-110 ${busy === c.from ? "animate-pulse" : ""}`}>
                {c.icon}
              </span>
              <span>
                <span className="block text-lg font-bold">{c.title}</span>
                <span className="bn block text-sm text-muted">{c.body}</span>
              </span>
            </button>
          </li>
        ))}
      </ul>
      <div className="card flex flex-wrap items-end gap-3">
        <label className="min-w-0 flex-1">
          <span className="block font-semibold">লেভেল বা বিষয় ধরে</span>
          <select value={here} onChange={(e) => setLevel(e.target.value)} className="mt-2 w-full rounded-xl border border-line bg-white px-3 py-2.5">
            {vocab.list.levels.map((l, i) => (
              <optgroup key={l.code} label={l.code}>
                <option value={l.code}>{l.code}: সব বিষয়</option>
                {vocab.list.topics
                  .filter((t) => t.level === i)
                  .map((t) => (
                    <option key={t.id} value={`topic:${t.id}`}>
                      {t.icon} {t.titleBn}
                    </option>
                  ))}
              </optgroup>
            ))}
          </select>
        </label>
        <button type="button" disabled={!!busy} className="btn-primary" onClick={() => void start(here.startsWith("topic:") ? here : `level:${here}`)}>
          অনুশীলন শুরু
        </button>
      </div>
      {error ? (
        <p role="alert" className="animate-shake text-bad">
          {error}
        </p>
      ) : null}
    </div>
  );
}

function Round({ items, check, learnerId, onAgain, onRevise, onClose }: { items: VocabQuestion[]; check: boolean; learnerId: string; onAgain: () => void; onRevise: () => void; onClose: () => void }) {
  const [queue, setQueue] = useState<Item[]>(items);
  const [done, setDone] = useState<{ q: VocabQuestion; ok: boolean }[]>([]);
  const [result, setResult] = useState<Result | null>(null);
  const [xp, setXp] = useState(0);
  const [loading, setLoading] = useState(false);
  /** The last answer on its way to the server: the next words are chosen with it. */
  const saving = useRef<Promise<unknown>>(Promise.resolve());
  const total = check ? CHECK_TOTAL : items.length;
  const [unsaved, setUnsaved] = useState<{ en: string; ok: boolean; kind: VocabQuestion["kind"]; picked?: string }[]>([]);
  const q = queue[0];

  function answer(r: Result) {
    if (!q || result) return;
    setResult(r);
    if (q.kind !== "listen") speak(q.say);
    // A missed word comes back at the end of the round; only the first try is recorded.
    if (q.again) return;
    setDone((d) => [...d, { q, ok: r.ok }]);
    const body = { en: q.en, ok: r.ok, kind: q.kind, ...(r.picked ? { picked: r.picked } : {}) };
    const sent = answerVocab(learnerId, body)
      .then((x) => setXp((n) => n + x.xp))
      .catch(() => setUnsaved((u) => [...u, body]));
    saving.current = Promise.all([saving.current, sent]);
  }

  async function next() {
    if (!result) return;
    const [now, ...rest] = queue;
    if (check && !rest.length && done.length < CHECK_TOTAL) {
      setLoading(true);
      await saving.current;
      const seen = new Set(done.map((d) => d.q.en));
      const more = await getVocabPractice(learnerId, "check", CHECK_STEP).catch(() => null);
      setQueue(more?.items.filter((x) => !seen.has(x.en)) ?? []);
      setLoading(false);
      setResult(null);
      return;
    }
    setQueue(result.ok || check || now.again ? rest : [...rest, { ...now, again: true }]);
    setResult(null);
  }

  async function saveAgain() {
    const left: typeof unsaved = [];
    for (const body of unsaved) {
      try {
        const x = await answerVocab(learnerId, body);
        setXp((n) => n + x.xp);
      } catch {
        left.push(body);
      }
    }
    setUnsaved(left);
  }

  if (!q) return <RoundEnd done={done} xp={xp} check={check} unsaved={unsaved.length} onSave={() => void saveAgain()} onAgain={onAgain} onRevise={onRevise} onClose={onClose} />;

  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <div className="flex items-center gap-3">
        <button type="button" onClick={onClose} className="rounded-lg p-2 text-muted hover:bg-white hover:text-ink" aria-label="অনুশীলন বন্ধ করুন">
          ✕
        </button>
        <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-line" role="progressbar" aria-valuemin={0} aria-valuemax={total} aria-valuenow={done.length} aria-label="কতটা হলো">
          <div className="h-full rounded-full bg-gradient-to-r from-teal to-brand transition-[width] duration-500" style={{ width: `${(done.length / total) * 100}%` }} />
        </div>
        <span className="text-sm font-bold text-teal">+{bnNum(xp)} XP</span>
      </div>
      <div className={loading ? "pointer-events-none opacity-60 transition-opacity" : ""} aria-busy={loading}>
        <Question key={`${q.en}|${q.again ?? ""}`} q={q} result={result} onAnswer={answer} onNext={() => void next()} />
      </div>
    </div>
  );
}

function Question({ q, result, onAnswer, onNext }: { q: Item; result: Result | null; onAnswer: (r: Result) => void; onNext: () => void }) {
  const [text, setText] = useState("");
  const nextRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (q.kind === "listen") speak(q.say);
  }, [q]);
  useEffect(() => {
    if (result) nextRef.current?.focus();
  }, [result]);
  // 1–4 choose an answer.
  useEffect(() => {
    if (result || !q.options) return;
    const onKey = (e: KeyboardEvent) => {
      const o = q.options?.[Number(e.key) - 1];
      if (o && !e.ctrlKey && !e.metaKey && !e.altKey) onAnswer({ ok: o.en === q.en, picked: o.en === q.en ? null : o.en });
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  const inBangla = q.kind !== "gap";
  return (
    <div className="card animate-slide overflow-hidden">
      <p className="text-center text-sm font-semibold text-muted">
        {q.again ? "🔄 আরেকবার: " : ""}
        {KIND_BN[q.kind]}
      </p>

      <div className="mt-5 text-center">
        {q.kind === "listen" ? (
          <>
            <button
              type="button"
              onClick={() => speak(q.say)}
              className="inline-flex h-24 w-24 items-center justify-center rounded-full bg-teal text-4xl text-white shadow-lg shadow-teal/30 transition hover:scale-105 active:scale-95"
              aria-label="আবার শুনুন"
            >
              🔊
            </button>
            <p className="mt-3">
              <SpeakButton text={q.say} slow label="ধীরে" />
            </p>
            {result ? <p className="animate-pop text-3xl font-bold">{q.en}</p> : null}
          </>
        ) : q.kind === "gap" || q.kind === "recall" ? (
          <>
            {q.gap ? <p className="text-2xl leading-relaxed font-semibold">{result ? q.example : q.gap}</p> : null}
            <p className={`bn ${q.gap ? "mt-2 text-lg text-teal" : "text-3xl font-bold"}`}>{q.bn}</p>
          </>
        ) : (
          <p className="flex items-center justify-center gap-1 text-4xl font-bold">
            {q.en}
            <SpeakButton text={q.say} />
          </p>
        )}
      </div>

      {q.options ? (
        <ul className="mt-6 grid gap-2.5 sm:grid-cols-2">
          {q.options.map((o, i) => {
            const right = o.en === q.en;
            const chosen = result?.picked === o.en;
            const look = !result ? "border-line hover:-translate-y-0.5 hover:border-teal hover:shadow-md" : right ? "border-good bg-good-soft animate-pop" : chosen ? "border-bad bg-bad-soft animate-shake" : "border-line opacity-50";
            return (
              <li key={o.en}>
                <button
                  type="button"
                  disabled={!!result}
                  onClick={() => onAnswer({ ok: right, picked: right ? null : o.en })}
                  className={`flex h-full w-full items-center gap-3 rounded-xl border-2 bg-white px-4 py-3 text-left font-semibold transition ${look}`}
                >
                  <span aria-hidden className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-paper text-xs text-muted">
                    {result && right ? "✓" : result && chosen ? "✗" : bnNum(i + 1)}
                  </span>
                  <span className={inBangla ? "bn" : ""}>
                    {inBangla ? o.bn : o.en}
                    {/* After answering, what the other choice was. */}
                    {result && chosen ? <span className="block text-sm font-normal text-muted">{inBangla ? o.en : o.bn}</span> : null}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      ) : (
        <form
          className="mt-6 flex gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            const j = judgeWord(text, q);
            if (text.trim()) onAnswer({ ok: j !== "wrong", close: j === "close", picked: null });
          }}
        >
          <input
            autoFocus
            value={text}
            onChange={(e) => setText(e.target.value)}
            disabled={!!result}
            lang="en"
            autoCapitalize="none"
            autoComplete="off"
            autoCorrect="off"
            spellCheck={false}
            aria-label="ইংরেজি শব্দ"
            placeholder="ইংরেজিতে লিখুন…"
            className={`min-w-0 flex-1 rounded-xl border-2 px-4 py-3 text-lg ${result ? (result.ok ? "border-good bg-good-soft" : "animate-shake border-bad bg-bad-soft") : "border-line"}`}
          />
          {result ? null : (
            <button type="submit" disabled={!text.trim()} className="btn-primary">
              দেখুন
            </button>
          )}
        </form>
      )}

      {!result && (q.kind === "check" || q.kind === "recall") ? (
        <button type="button" onClick={() => onAnswer({ ok: false, picked: null })} className="mx-auto mt-4 block text-sm font-semibold text-muted underline hover:text-ink">
          জানি না
        </button>
      ) : null}

      {result ? (
        <div role="status" className={`animate-rise -mx-5 mt-6 -mb-5 flex flex-wrap items-center justify-between gap-3 px-5 py-4 sm:-mx-6 sm:-mb-6 sm:px-6 ${result.ok ? "bg-good-soft" : "bg-bad-soft"}`}>
          <div className="min-w-0 flex-1">
            <p className={`font-bold ${result.ok ? "text-good" : "text-bad"}`}>
              {result.ok ? (result.close ? `প্রায় ঠিক! বানান: ${q.en}` : "ঠিক!") : `${q.en} = ${q.bn}`}
            </p>
            {q.example ? (
              <p className="text-sm text-ink/80">
                {q.example}
                <SpeakButton text={q.example} className="align-middle" />
              </p>
            ) : null}
          </div>
          <button ref={nextRef} type="button" onClick={onNext} className={result.ok ? "btn-good" : "btn-bad"}>
            পরের →
          </button>
        </div>
      ) : null}
    </div>
  );
}

function RoundEnd({ done, xp, check, unsaved, onSave, onAgain, onRevise, onClose }: { done: { q: VocabQuestion; ok: boolean }[]; xp: number; check: boolean; unsaved: number; onSave: () => void; onAgain: () => void; onRevise: () => void; onClose: () => void }) {
  const right = done.filter((d) => d.ok).length;
  const missed = done.filter((d) => !d.ok);
  const share = done.length ? right / done.length : 0;
  useEffect(() => {
    if (share >= 0.8) celebrate({ pieces: 70 });
  }, [share]);
  return (
    <div className="card animate-pop mx-auto max-w-2xl text-center">
      <Ring value={share} size={130} stroke={12} className={share >= 0.8 ? "text-good" : "text-teal"}>
        <b className="text-3xl text-ink">
          {bnNum(right)}/{bnNum(done.length)}
        </b>
      </Ring>
      <h2 className="mt-4 text-2xl font-bold">{share >= 0.8 ? "দারুণ!" : share >= 0.5 ? "ভালো এগোচ্ছেন" : "সমস্যা নেই, এভাবেই শেখা হয়"}</h2>
      <p className="bn mt-1 text-muted">
        +{bnNum(xp)} XP ·{" "}
        {check
          ? `${bnNum(right)}টা শব্দে “জানি” দাগ পড়েছে, ${bnNum(missed.length)}টা রিভিশনে গেছে।`
          : missed.length
            ? "ভুল হওয়া শব্দগুলো রিভিশনে আছে, কাল আবার আসবে।"
            : "একটাও ভুল হয়নি।"}
      </p>
      {unsaved ? (
        <p role="alert" className="mt-3 rounded-xl bg-warn-soft px-4 py-2 text-warn">
          {bnNum(unsaved)}টা উত্তর সেভ হয়নি।{" "}
          <button type="button" className="font-semibold underline" onClick={onSave}>
            আবার সেভ করুন
          </button>
        </p>
      ) : null}
      {missed.length ? (
        <ul className="mt-5 grid gap-2 text-left sm:grid-cols-2">
          {missed.map(({ q }) => (
            <li key={q.en} className="flex items-center justify-between gap-2 rounded-xl bg-paper px-3 py-2">
              <span>
                <b>{q.en}</b> <span className="bn block text-sm text-muted">{q.bn}</span>
              </span>
              <SpeakButton text={q.say} />
            </li>
          ))}
        </ul>
      ) : null}
      <div className="mt-6 flex flex-wrap justify-center gap-3">
        <button type="button" className="btn-primary" onClick={onAgain}>
          আরেক দফা
        </button>
        <button type="button" className="btn-ghost" onClick={onRevise}>
          🔁 আজকের রিভিশন
        </button>
        <button type="button" className="btn-ghost" onClick={onClose}>
          অন্য অনুশীলন
        </button>
      </div>
    </div>
  );
}
