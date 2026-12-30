"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { answerPractice, markDone } from "@/lib/api";
import { bnNum as bn } from "@/lib/bn";
import { celebrate } from "@/lib/celebrate";
import { sameSentence } from "@/lib/compare";
import type { DoneKind, Exercise } from "@/lib/types";
import { useStoredState } from "@/lib/useStoredState";
import { Icon } from "../Icon";
import { Flower } from "../Flower";
import { MiniRickshaw } from "../journey/Rickshaw";
import { useLearner } from "../LearnerProvider";
import { AnswerLine, Options, QuestionLine, Sheet, Verdict } from "../Sheet";
import { speak, SpeakButton, speakSequence } from "../SpeakButton";

// Practice, one question at a time: choose the word, choose what was heard, tap
// the wrong word, put the words in order, or write the sentence. Each answer is judged at once,
// with the reason. What was answered is kept in the browser, so a reload goes
// on where the learner was; the finished lesson is saved to the profile.

type Answer = { ok: boolean; a: number | string };
type Saved = { sig: string; answers: (Answer | null)[] };

const BANGLA = /[\u0980-\u09FF]/;
/** The right English sentence of an exercise, to hear it; null when there is none. */
function sentenceOf(e: Exercise): string | null {
  if (e.type === "listen") return e.say;
  if (e.type === "fix") return e.right;
  if (e.type === "order") return e.sentence;
  if (e.type === "type") return e.accept[0];
  const right = e.options[e.answer];
  if (e.q.includes("___")) {
    const s = e.q.replace(/___/g, BANGLA.test(right) ? "" : right).replace(/\s+/g, " ").replace(/\s([.,?!])/g, "$1").trim();
    return BANGLA.test(s) ? null : s;
  }
  return BANGLA.test(right) || right.split(" ").length < 2 ? null : right;
}
const ASK = {
  choice: "ঠিক উত্তরটা বাছুন",
  fix: "একটা শব্দ ভুল আছে, সেটায় চাপ দিন",
  order: "শব্দগুলো সাজিয়ে বাক্য বানান",
  type: "ইংরেজিতে লিখুন",
};
const askOf = (e: Exercise) => (e.type === "listen" ? e.ask : e.type === "choice" && e.q.includes("___") ? "ফাঁকা জায়গায় কোনটা বসবে?" : ASK[e.type]);
const nameOf = (e: Exercise) => (e.type === "choice" ? e.q + e.answer : e.type === "listen" ? e.say + e.options.join() : e.type === "fix" ? e.right : e.type === "order" ? e.sentence : e.bn);

/** Changes when the questions change, so that old answers aren't put on new questions. */
const signature = (items: Exercise[]) => {
  let h = 7;
  for (const ch of items.map(nameOf).join("|")) h = (Math.imul(h, 31) + ch.charCodeAt(0)) >>> 0;
  return h.toString(36);
};

export function Runner({
  kind,
  slug,
  items,
  title = "নিজে করুন",
  intro,
  passMark,
  after,
  onRestart,
}: {
  /** `warmup`: practice that isn't a lesson of its own, so nothing is marked as done. */
  kind: DoneKind | "warmup";
  slug: string;
  items: Exercise[];
  title?: string;
  intro?: string;
  /** Tests: finished only with at least this many right. */
  passMark?: number;
  /** Where to go from here, once finished (or passed). */
  after?: ReactNode;
  /** Started again from the beginning: the page may bring other questions. */
  onRestart?: () => void;
}) {
  const { user, learnerId, refresh } = useLearner();
  const sig = signature(items);
  const valid = useCallback((v: unknown): v is Saved => typeof v === "object" && v !== null && (v as Saved).sig === sig && Array.isArray((v as Saved).answers) && (v as Saved).answers.length === items.length, [sig, items.length]);
  const [{ answers }, save, clear] = useStoredState<Saved>(`run.${kind}.${slug}`, { sig, answers: items.map(() => null) }, valid);
  /** The question on the page, when the learner has turned to one; else the first one open. */
  const [turned, setTurned] = useState<number | null>(null);
  /** Something was answered since the page opened: from now on a listening question may speak up by itself. */
  const [going, setGoing] = useState(false);
  const [xp, setXp] = useState<number | null>(null);
  const [unsaved, setUnsaved] = useState(false);

  const firstOpen = answers.findIndex((x) => !x);
  const at = turned ?? firstOpen;
  const score = answers.filter((x) => x?.ok).length;
  const passed = passMark === undefined || score >= passMark;
  const doneBefore = kind !== "warmup" && !!user?.done[kind]?.includes(slug);

  function finish(right: number) {
    if (!learnerId || kind === "warmup") return;
    setUnsaved(false);
    markDone(learnerId, kind, slug, right, items.length).then(
      (r) => {
        setXp(r.xp);
        refresh();
      },
      () => setUnsaved(true)
    );
  }

  function answer(i: number, a: Answer) {
    if (answers[i]) return;
    const next = answers.map((x, k) => (k === i ? a : x));
    save({ sig, answers: next });
    setTurned(i);
    setGoing(true);
    // Evidence for the learner's grammar map.
    const e = items[i];
    if (e.type === "choice" && e.item && learnerId) void answerPractice(learnerId, e.item, a.a as number, "quiz").catch(() => {});
    const right = next.filter((x) => x?.ok).length;
    if (next.every(Boolean) && (passMark === undefined || right >= passMark)) {
      finish(right);
      if (right >= items.length * 0.8) celebrate({ pieces: 60 });
    }
  }

  /** Goes to the next open question; -1 is the result. */
  function goOn() {
    const later = answers.findIndex((x, k) => !x && k > at);
    setTurned(later >= 0 ? later : null);
  }

  function again(onlyWrong: boolean) {
    if (onlyWrong) save({ sig, answers: answers.map((x) => (x?.ok ? x : null)) });
    else {
      clear();
      onRestart?.();
    }
    setTurned(null);
    setXp(null);
  }

  return (
    <section aria-labelledby={`run-${slug}`}>
      <div className="flex items-baseline justify-between gap-3">
        <h2 id={`run-${slug}`} className="text-xl sm:text-2xl">
          {title}
        </h2>
        {at >= 0 ? (
          <span className="shrink-0 text-sm font-bold">
            {bn(at + 1)}/{bn(items.length)}
          </span>
        ) : doneBefore ? (
          <span className="flex shrink-0 items-center gap-1 text-sm font-bold text-good">
            <Icon name="check" className="size-4" /> শেষ
          </span>
        ) : null}
      </div>
      {intro && firstOpen === 0 && turned === null ? <p className="mt-1 text-muted">{intro}</p> : null}

      {/* The questions as a stretch of road: the rickshaw goes on with every answer. */}
      <div className="relative mt-1.5 pt-10">
        <span className="progress-rickshaw absolute top-0 z-10 w-14 -translate-x-1/2" style={{ left: `clamp(1.6rem, ${((answers.filter(Boolean).length + 0.5) / (items.length + 0.5)) * 100}%, calc(100% - 1.6rem))` }}>
          <span key={answers.filter(Boolean).length} className="rides block [--ride:0.9s]">
            <MiniRickshaw className="block w-full" />
          </span>
        </span>
        <div className="flex gap-1" role="group" aria-label="প্রশ্নগুলো">
          {items.map((_, i) => {
            const x = answers[i];
            return (
              <button
                key={i}
                type="button"
                onClick={() => setTurned(i)}
                aria-label={`প্রশ্ন ${bn(i + 1)}${x ? (x.ok ? ", ঠিক" : ", ভুল") : ""}`}
                aria-current={i === at ? "step" : undefined}
                className="group flex h-5 min-w-0 flex-1 items-start"
              >
                <span className={`block h-2.5 w-full rounded-full transition-colors duration-300 ${x ? (x.ok ? "bg-good" : "bg-bad") : i === at ? "bg-ink" : "bg-ink/15 group-hover:bg-ink/35"}`} />
              </button>
            );
          })}
        </div>
      </div>

      {at >= 0 ? (
        <Question key={at} e={items[at]} saved={answers[at]} onAnswer={(a) => answer(at, a)} onNext={goOn} last={firstOpen < 0} going={going} />
      ) : (
        <Result
          items={items}
          answers={answers}
          score={score}
          passMark={passMark}
          passed={passed}
          flowers={kind === "chapter" && !!learnerId}
          xp={xp}
          onOpen={setTurned}
          onAgain={again}
          note={
            <>
              {!learnerId ? (
                <p className="text-sm">
                  <Link href="/#start" className="link">
                    নাম দিন
                  </Link>
                  , তাহলে অগ্রগতি সেভ থাকবে।
                </p>
              ) : null}
              {unsaved ? (
                <p className="flex flex-wrap items-center gap-2 text-sm text-bad" role="alert">
                  সেভ হয়নি, ইন্টারনেট দেখে নিন।
                  <button type="button" className="link text-bad" onClick={() => finish(score)}>
                    আবার সেভ করুন
                  </button>
                </p>
              ) : null}
            </>
          }
          after={passed ? after : null}
        />
      )}
    </section>
  );
}

// ---------- One question ----------

function Question({ e, saved, onAnswer, onNext, last, going }: { e: Exercise; saved: Answer | null; onAnswer: (a: Answer) => void; onNext: () => void; last: boolean; going: boolean }) {
  const next = useRef<HTMLButtonElement>(null);
  const box = useRef<HTMLDivElement>(null);
  const [open] = useState(!saved);

  // Answered just now: the way on comes into sight and under the Enter key.
  useEffect(() => {
    if (!open || !saved) return;
    next.current?.focus({ preventScroll: true });
    next.current?.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }, [open, saved]);

  // 1–4 choose, Enter goes on, unless the learner is typing or on another button.
  useEffect(() => {
    const onKey = (ev: KeyboardEvent) => {
      const t = ev.target as HTMLElement;
      if (ev.ctrlKey || ev.metaKey || ev.altKey || document.querySelector('[role="dialog"]')) return;
      if (/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName)) return;
      if (ev.key === "Enter" && saved && !(/^(A|BUTTON|SUMMARY)$/.test(t.tagName) && !box.current?.contains(t))) {
        ev.preventDefault();
        onNext();
      } else if (!saved && /^[1-4]$/.test(ev.key)) box.current?.querySelector<HTMLButtonElement>(`[data-key="${ev.key}"]`)?.click();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [saved, onNext]);

  const sentence = sentenceOf(e);
  const why = "whyBn" in e ? e.whyBn : "";

  return (
    <div ref={box} className="mt-4 animate-slide">
      <p className="font-bold">{askOf(e)}</p>
      {e.type === "choice" ? <Choice e={e} saved={saved} onAnswer={onAnswer} /> : null}
      {e.type === "listen" ? <Listen e={e} saved={saved} onAnswer={onAnswer} going={going} /> : null}
      {e.type === "fix" ? <Fix e={e} saved={saved} onAnswer={onAnswer} /> : null}
      {e.type === "order" ? <Order e={e} saved={saved} onAnswer={onAnswer} /> : null}
      {e.type === "type" ? <Type e={e} saved={saved} onAnswer={onAnswer} /> : null}

      <div aria-live="polite">
        {saved ? (
          <div className="mt-4 animate-rise">
            <Verdict ok={saved.ok} />
            {sentence ? (
              <p className="mt-2 flex items-start gap-1 text-lg font-bold">
                <SpeakButton text={sentence} className="-ml-2" />
                <span className="pt-0.5">{sentence}</span>
              </p>
            ) : null}
            {why ? <p className="mt-1">{why}</p> : null}
            {!saved.ok && e.type === "choice" && e.from ? (
              <p className="mt-1">
                আবার দেখে নিন:{" "}
                <Link href={e.from.href} className="link">
                  {e.from.label}
                </Link>
              </p>
            ) : null}
            <button ref={next} type="button" className="btn-primary mt-4 w-full scroll-mt-24 scroll-mb-24 sm:w-auto" onClick={onNext}>
              {last ? "ফল দেখুন" : "পরেরটা"}
              <Icon name="arrow-right" />
            </button>
          </div>
        ) : null}
      </div>
    </div>
  );
}

type TaskProps<T extends Exercise["type"]> = { e: Extract<Exercise, { type: T }>; saved: Answer | null; onAnswer: (a: Answer) => void };

/** Heard, not read. On a miss the chosen word and the right one are said one after the other. */
function Listen({ e, saved, onAnswer, going }: TaskProps<"listen"> & { going: boolean }) {
  // Once, on arriving at the question.
  const spoke = useRef(false);
  useEffect(() => {
    if (spoke.current || !going || saved) return;
    spoke.current = true;
    speak(e.say, 0.8);
  }, [e.say, going, saved]);

  function pick(i: number) {
    onAnswer({ ok: i === e.answer, a: i });
    if (i !== e.answer && e.options.every((o) => /^[\w' -]+$/.test(o)) && e.options.includes(e.say)) speakSequence([e.options[i], e.options[e.answer]].map((text) => ({ text, rate: 0.7 })));
  }
  return (
    <>
      <Sheet>
        <div className="flex flex-wrap gap-2 py-1.5">
          <button type="button" className="btn-primary" onClick={() => speak(e.say, 0.8)}>
            <Icon name="speaker" />
            শুনুন
          </button>
          <button type="button" className="btn-ghost" onClick={() => speak(e.say, 0.5)}>
            ধীরে
          </button>
        </div>
        {e.show ? <p className={`ruled -mx-4 mt-1 px-4 font-bold ${e.show.length > 28 ? "text-xl" : "text-[1.625rem]"}`}>{e.show}</p> : null}
      </Sheet>
      <Options options={e.options} hints={e.hints} right={e.answer} picked={saved ? (saved.a as number) : null} onPick={pick} />
    </>
  );
}

function Choice({ e, saved, onAnswer }: TaskProps<"choice">) {
  return (
    <>
      <Sheet>
        <QuestionLine q={e.q} filled={saved ? e.options[saved.a as number] : null} ok={saved?.ok} />
        {e.bn ? <p className="mt-2 text-muted">{e.bn}</p> : null}
      </Sheet>
      <Options options={e.options} right={e.answer} picked={saved ? (saved.a as number) : null} onPick={(i) => onAnswer({ ok: i === e.answer, a: i })} />
    </>
  );
}

function Fix({ e, saved, onAnswer }: TaskProps<"fix">) {
  return (
    <Sheet>
      <p className="flex flex-wrap gap-x-1 gap-y-2 py-2 text-[1.375rem] leading-snug font-bold">
        {e.words.map((w, i) => {
          const look = !saved
            ? "border-line hover:border-ink hover:bg-flag"
            : i === e.wrong
              ? "border-bad text-bad line-through decoration-[2.5px]"
              : saved.a === i
                ? "animate-shake border-ink"
                : "border-transparent";
          return (
            <button key={i} type="button" disabled={!!saved} onClick={() => onAnswer({ ok: i === e.wrong, a: i })} className={`rounded-lg border-[1.5px] px-1.5 pb-0.5 transition-colors disabled:cursor-default ${look}`}>
              {w}
            </button>
          );
        })}
      </p>
    </Sheet>
  );
}

function Order({ e, saved, onAnswer }: TaskProps<"order">) {
  const [built, setBuilt] = useState<number[]>([]);
  const line = saved ? (saved.a as string) : built.map((i) => e.tiles[i]).join(" ");
  // Without spare words the last tile finishes the sentence; with some, the learner says when.
  const needed = e.accept[0].length;
  const ready = line.length >= Math.min(needed, ...e.accept.map((a) => a.length));
  return (
    <>
      <Sheet>
        <p className="text-muted">{e.bn}</p>
        <p className="ruled -mx-4 mt-1 min-h-[1.6em] px-4 text-[1.375rem] font-bold">
          {line ? line.charAt(0).toUpperCase() + line.slice(1) : "\u00a0"}
        </p>
      </Sheet>
      {!saved ? (
        <>
          <div className="mt-3 flex flex-wrap gap-2">
            {e.tiles.map((t, i) => {
              const used = built.includes(i);
              return (
                <button
                  key={i}
                  type="button"
                  disabled={used}
                  onClick={() => setBuilt([...built, i])}
                  className={`rounded-lg border-[1.5px] px-3 pt-1 pb-1.5 text-lg font-bold ${used ? "border-dashed border-line text-transparent" : "key border-edge bg-white"}`}
                >
                  {t}
                </button>
              );
            })}
          </div>
          <div className="mt-3.5 flex flex-wrap gap-2">
            <button type="button" className="btn-primary" disabled={!ready} onClick={() => onAnswer({ ok: e.accept.includes(line), a: line })}>
              মিলিয়ে দেখুন
            </button>
            <button type="button" className="btn-ghost" disabled={!built.length} onClick={() => setBuilt(built.slice(0, -1))}>
              <Icon name="undo" />
              এক ধাপ পেছনে
            </button>
          </div>
        </>
      ) : null}
    </>
  );
}

function Type({ e, saved, onAnswer }: TaskProps<"type">) {
  /** Written, but like none of our answers: the learner compares and decides. */
  const [unsure, setUnsure] = useState<string | null>(null);
  const said = saved ? (saved.a as string) : unsure;
  return (
    <>
      <Sheet>
        <p className="pt-1 text-xl font-bold">{e.bn}</p>
        {e.hint ? <p className="text-sm text-muted">{e.hint}</p> : null}
        {said !== null ? (
          <p className="ruled -mx-4 mt-2 px-4 text-[1.375rem] font-bold">{said}</p>
        ) : (
          <AnswerLine
            label="ইংরেজিতে লিখুন"
            hint={e.accept[0]}
            onAnswer={(t) => {
              if (e.accept.some((x) => sameSentence(x, t))) onAnswer({ ok: true, a: t });
              else setUnsure(t);
            }}
          />
        )}
      </Sheet>
      {unsure !== null && !saved ? (
        <div className="mt-4 animate-rise">
          <p>আমাদের উত্তর:</p>
          <ul>
            {e.accept.map((a) => (
              <li key={a} className="flex items-center gap-1 text-lg font-bold">
                <SpeakButton text={a} className="-ml-2" />
                {a}
              </li>
            ))}
          </ul>
          <p className="mt-2">আপনারটা কি একই কথা? মিলিয়ে নিজেই বলুন।</p>
          <div className="mt-3 flex flex-wrap gap-2">
            <button type="button" className="btn-ghost" onClick={() => onAnswer({ ok: true, a: unsure })}>
              আমারটাও ঠিক
            </button>
            <button type="button" className="btn-primary" onClick={() => onAnswer({ ok: false, a: unsure })}>
              ভুল হয়েছে
            </button>
          </div>
        </div>
      ) : null}
    </>
  );
}

// ---------- The result ----------

function Result({
  items,
  answers,
  score,
  passMark,
  passed,
  flowers,
  xp,
  note,
  after,
  onOpen,
  onAgain,
}: {
  items: Exercise[];
  answers: (Answer | null)[];
  score: number;
  passMark?: number;
  passed: boolean;
  /** A chapter passed: its flower opens in the learner's garland. */
  flowers: boolean;
  xp: number | null;
  note: ReactNode;
  after: ReactNode;
  onOpen: (i: number) => void;
  onAgain: (onlyWrong: boolean) => void;
}) {
  const wrong = answers.flatMap((x, i) => (x && !x.ok ? [i] : []));
  return (
    <div className="mt-4 animate-rise space-y-4">
      <div className="relative overflow-hidden rounded-xl border-[1.5px] border-edge bg-white px-4 pt-2 pb-4">
        {passMark !== undefined && passed ? (
          <span className="absolute top-3 right-4 z-10">
            <Flower opens className="size-20">
              <Icon name="check" className="size-9" />
            </Flower>
          </span>
        ) : null}
        <p className="ruled -mx-4 px-4 text-4xl font-bold">
          {bn(score)}/{bn(items.length)}
        </p>
        <p className="mt-2.5 text-lg font-bold">
          {passMark !== undefined
            ? passed
              ? flowers
                ? "পাস করেছেন, আপনার মালায় এই অধ্যায়ের ফুল ফুটল।"
                : "পাস করেছেন।"
              : `পাস করতে ${bn(passMark)}টা ঠিক লাগবে। ভুলগুলো দেখে আবার দিন।`
            : wrong.length === 0
              ? "সবগুলো ঠিক!"
              : score >= items.length * 0.8
                ? "ভালো হয়েছে।"
                : "পড়াটা আরেকবার দেখে ভুলগুলো আবার করুন।"}
          {xp ? <span className="flag ml-2">+{bn(xp)} XP</span> : null}
        </p>
        {note}
      </div>
      {wrong.length ? (
        <div>
          <h3 className="font-bold">যেগুলো ভুল হয়েছে</h3>
          <ul className="mt-1.5 divide-y-[1.5px] divide-line border-y-[1.5px] border-line">
            {wrong.map((i) => {
              const e = items[i];
              return (
                <li key={i}>
                  <button type="button" onClick={() => onOpen(i)} className="w-full py-2 text-left hover:text-brand">
                    <span className="font-bold">{sentenceOf(e) ?? (e.type === "choice" ? `${e.q} ${e.options[e.answer]}` : "")}</span>
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      ) : null}
      <div className="flex flex-wrap gap-2">
        {after}
        {wrong.length ? (
          <button type="button" className={after ? "btn-ghost" : "btn-primary"} onClick={() => onAgain(true)}>
            <Icon name="repeat" />
            ভুলগুলো আবার করুন
          </button>
        ) : null}
        <button type="button" className="btn-ghost" onClick={() => onAgain(false)}>
          শুরু থেকে
        </button>
      </div>
    </div>
  );
}
