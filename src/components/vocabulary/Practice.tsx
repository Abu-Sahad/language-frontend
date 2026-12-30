"use client";

import { useEffect, useRef, useState } from "react";
import { answerVocab, getVocabPractice } from "@/lib/api";
import { bnNum as bn } from "@/lib/bn";
import { celebrate } from "@/lib/celebrate";
import { judgeWord } from "@/lib/judgeWord";
import type { VocabQuestion } from "@/lib/types";
import { Bar } from "../Bar";
import { Icon, type IconName } from "../Icon";
import { Options, QuestionLine, Sheet, Verdict } from "../Sheet";
import { SpeakButton, speak } from "../SpeakButton";
import type { Vocab } from "./Vocabulary";

/** The quick check comes five words at a time, each five chosen by the answers before it. */
const CHECK_STEP = 5;
const CHECK_TOTAL = 15;

type Item = VocabQuestion & { again?: boolean };
type Result = { ok: boolean; close?: boolean; picked: string | null };

const KIND_BN: Record<VocabQuestion["kind"], string> = {
  mean: "মানে কোনটা?",
  listen: "শুনে মানে বাছুন",
  gap: "ফাঁকা ঘরে কোন শব্দ?",
  recall: "ইংরেজিতে কী?",
  check: "এই শব্দটা জানেন?",
};

/** Pick what to practise, then a round of ten mixed questions. */
export function Practice({ vocab, learnerId, onRevise }: { vocab: Vocab; learnerId: string; onRevise: () => void }) {
  const [round, setRound] = useState<{ from: string; items: VocabQuestion[] } | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [level, setLevel] = useState<string | null>(null);

  const mine = Object.values(vocab.shelf?.words ?? {}).filter((s) => s[0] !== "known").length;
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

  const choices: { from: string; icon: IconName; title: string; body: string; off?: boolean }[] = [
    { from: "mine", icon: "words", title: "আমার পড়া শব্দ", body: mine ? `দাগ দেওয়া ${bn(mine)}টা থেকে মিশিয়ে দশটা` : "আগে কয়েকটা শব্দে “পড়েছি” দাগ দিন", off: mine < 1 },
    { from: "weak", icon: "repeat", title: "যেগুলো ভুলে যাচ্ছি", body: "আপনার উত্তর দেখে সবচেয়ে কাঁচা শব্দগুলো", off: mine < 1 },
    { from: "next", icon: "arrow-right", title: "ঠিক পরের নতুন শব্দ", body: "নাগালের মধ্যে, কিন্তু এখনো অজানা" },
    { from: "check", icon: "target", title: "কতগুলো জানি, মাপি", body: "পনেরোটা শব্দ, দুই মিনিট" },
  ];

  return (
    <div className="max-w-3xl">
      <ul className="border-t-[1.5px] border-line">
        {choices.map((c) => (
          <li key={c.from} className="border-b-[1.5px] border-line last:border-transparent">
            <button type="button" disabled={c.off || !!busy} onClick={() => void start(c.from)} className="group flex w-full items-center gap-4 px-1 py-4 text-left transition-colors not-disabled:hover:bg-soft disabled:opacity-50">
              <Icon name={c.icon} className={`size-7 text-deep ${busy === c.from ? "animate-pulse" : ""}`} />
              <span className="min-w-0 flex-1 leading-snug">
                <b className="block text-lg">{c.title}</b>
                {c.body}
              </span>
              <Icon name="right" className="text-muted transition group-hover:translate-x-1" />
            </button>
          </li>
        ))}
      </ul>
      <p className="mt-8 font-bold">অথবা লেভেল বা বিষয় ধরে</p>
      <div className="mt-2 flex flex-wrap gap-2">
        <select aria-label="লেভেল বা বিষয়" value={here} onChange={(e) => setLevel(e.target.value)} className="field min-w-0 flex-1 basis-64">
          {vocab.list.levels.map((l, i) => (
            <optgroup key={l.code} label={l.code}>
              <option value={l.code}>{l.code}: সব বিষয়</option>
              {vocab.list.topics
                .filter((t) => t.level === i)
                .map((t) => (
                  <option key={t.id} value={`topic:${t.id}`}>
                    {t.titleBn}
                  </option>
                ))}
            </optgroup>
          ))}
        </select>
        <button type="button" disabled={!!busy} className="btn-primary" onClick={() => void start(here.startsWith("topic:") ? here : `level:${here}`)}>
          শুরু করি
        </button>
      </div>
      {error ? (
        <p role="alert" className="mt-3 text-bad">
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
    <div className="mx-auto max-w-2xl">
      <div className="flex items-center gap-4">
        <button type="button" onClick={onClose} className="-m-2 rounded-lg p-2 text-muted hover:text-ink" aria-label="অনুশীলন বন্ধ করুন">
          <Icon name="close" />
        </button>
        <Bar value={done.length / total} label="কতটা হলো" fill="bg-flag" className="h-3 flex-1" />
        <b className="text-sm">{bn(xp)} XP</b>
      </div>
      <div className={`mt-6 transition-opacity ${loading ? "pointer-events-none opacity-60" : ""}`} aria-busy={loading}>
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

  const { options } = q;
  const right = options?.findIndex((o) => o.en === q.en) ?? -1;
  const pick = (i: number) => {
    if (options?.[i]) onAnswer({ ok: i === right, picked: i === right ? null : options[i].en });
  };
  // 1–4 choose an answer.
  useEffect(() => {
    if (result || !options) return;
    const onKey = (e: KeyboardEvent) => {
      if (!e.ctrlKey && !e.metaKey && !e.altKey) pick(Number(e.key) - 1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  const inBangla = q.kind !== "gap";
  // "I don't know" has no picked option: the right one alone is shown.
  const picked = !result ? null : result.ok ? right : (options?.findIndex((o) => o.en === result.picked) ?? -1);
  return (
    <div>
      <p className="font-bold">
        {q.again ? "আরেকবার: " : ""}
        {KIND_BN[q.kind]}
      </p>
      <Sheet>
        {q.kind === "listen" ? (
          <div className="flex flex-wrap items-center gap-3 pt-2">
            <button type="button" onClick={() => speak(q.say)} className="grid size-16 place-items-center rounded-full bg-ink text-white transition hover:bg-brand" aria-label="আবার শুনুন">
              <Icon name="speaker" className="size-7" />
            </button>
            <SpeakButton text={q.say} slow label="ধীরে" />
            {result ? <b className="animate-rise text-2xl">{q.en}</b> : null}
          </div>
        ) : q.kind === "gap" ? (
          <>
            <p className="ruled -mx-4 animate-slide px-4 text-[1.4375rem] font-bold">{result ? q.example : q.gap}</p>
            <p className="mt-1.5">{q.bn}</p>
          </>
        ) : q.kind === "recall" ? (
          <>
            <p className="animate-slide pt-1 text-2xl font-bold">{q.bn}</p>
            {q.gap && !result ? <p className="text-muted">{q.gap}</p> : null}
            <form
              className="-mx-4 mt-2"
              onSubmit={(e) => {
                e.preventDefault();
                const j = judgeWord(text, q);
                if (text.trim() && !result) onAnswer({ ok: j !== "wrong", close: j === "close", picked: null });
              }}
            >
              <input
                 
                autoFocus
                value={text}
                onChange={(e) => setText(e.target.value)}
                readOnly={!!result}
                lang="en"
                autoCapitalize="none"
                autoComplete="off"
                autoCorrect="off"
                spellCheck={false}
                aria-label="ইংরেজি শব্দ"
                placeholder="এখানে লিখুন"
                className={`ruled h-[1.6em] w-full px-4 text-[1.375rem] font-bold outline-none placeholder:font-normal placeholder:text-muted/60 ${result ? (result.ok ? "text-good" : "text-bad") : ""}`}
              />
              {result ? null : (
                <button type="submit" disabled={!text.trim()} className="btn-primary mt-3 ml-4">
                  মিলিয়ে দেখুন
                </button>
              )}
            </form>
          </>
        ) : (
          <div className="flex items-center">
            <div className="min-w-0 flex-1 animate-slide">
              <QuestionLine q={q.en} />
            </div>
            <SpeakButton text={q.say} />
          </div>
        )}
      </Sheet>

      {options ? <Options className="grid gap-2 sm:grid-cols-2" options={options.map((o) => (inBangla ? o.bn : o.en))} right={right} picked={picked} onPick={pick} /> : null}

      {!result && (q.kind === "check" || q.kind === "recall") ? (
        <button type="button" onClick={() => onAnswer({ ok: false, picked: null })} className="mt-4 font-bold text-muted hover:text-ink hover:underline">
          জানি না
        </button>
      ) : null}

      {result ? (
        <div role="status" className="mt-5 animate-rise space-y-2">
          <Verdict ok={result.ok}>{result.ok ? (result.close ? `প্রায় ঠিক, বানান ${q.en}` : "ঠিক হয়েছে") : `${q.en} মানে ${q.bn}`}</Verdict>
          {q.example && q.kind !== "gap" ? (
            <p>
              {q.example} <SpeakButton text={q.example} className="align-middle" />
            </p>
          ) : null}
          <button ref={nextRef} type="button" onClick={onNext} className="btn-primary mt-1">
            পরেরটা
            <Icon name="arrow-right" />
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
    <div className="mx-auto max-w-2xl animate-rise">
      <p className="text-6xl font-extrabold">
        <span className="hl hl-draw px-1">
          {bn(right)}/{bn(done.length)}
        </span>
      </p>
      <h2 className="mt-4 text-2xl">{share >= 0.8 ? "দারুণ হয়েছে" : share >= 0.5 ? "ভালো এগোচ্ছেন" : "সমস্যা নেই, এভাবেই শেখা হয়"}</h2>
      <p className="mt-1">
        {xp ? `পেলেন ${bn(xp)} XP। ` : ""}
        {check
          ? `${bn(right)}টা শব্দে “জানি” দাগ পড়েছে, ${bn(missed.length)}টা রিভিশনে গেছে।`
          : missed.length
            ? "ভুল হওয়া শব্দগুলো কাল রিভিশনে আসবে।"
            : "একটাও ভুল হয়নি।"}
      </p>
      {unsaved ? (
        <p role="alert" className="mt-3 text-bad">
          {bn(unsaved)}টা উত্তর সেভ হয়নি।{" "}
          <button type="button" className="font-bold underline" onClick={onSave}>
            আবার সেভ করি
          </button>
        </p>
      ) : null}
      {missed.length ? (
        <ul className="mt-5 grid gap-x-8 border-t-[1.5px] border-line sm:grid-cols-2">
          {missed.map(({ q }) => (
            <li key={q.en} className="flex items-center gap-1 border-b-[1.5px] border-line py-1.5">
              <SpeakButton text={q.say} />
              <span className="leading-snug">
                <b className="text-lg">{q.en}</b> <span className="text-muted">{q.bn}</span>
              </span>
            </li>
          ))}
        </ul>
      ) : null}
      <div className="mt-6 flex flex-wrap gap-2">
        <button type="button" className="btn-primary" onClick={onAgain}>
          আরেক দফা
        </button>
        <button type="button" className="btn-ghost" onClick={onRevise}>
          আজকের রিভিশন
        </button>
        <button type="button" className="btn-ghost" onClick={onClose}>
          অন্য অনুশীলন
        </button>
      </div>
    </div>
  );
}
