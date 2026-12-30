"use client";

import { useState, type ReactNode } from "react";
import type { SpeechSrc } from "@/lib/api";
import { useListen } from "@/lib/listen";
import { MicLevel } from "./AiPronounce";
import { Icon } from "./Icon";
import { useLearner } from "./LearnerProvider";

// The parts every exercise of the site is made of: the sheet the question is
// written on, the answers to choose from, the line to write or say an answer
// on, and the verdict.

/** The sheet the question is written on. */
export function Sheet({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <div className={`mt-2.5 overflow-hidden rounded-xl border-[1.5px] border-edge bg-white px-4 pt-2 pb-3.5 ${className}`}>{children}</div>;
}

const BANGLA = /[\u0980-\u09FF]/;

/** The question on the lines of the exercise book. "___" is a gap, filled once an answer is chosen. */
export function QuestionLine({ q, filled = null, ok = false }: { q: string; filled?: string | null; ok?: boolean }) {
  const english = !BANGLA.test(q);
  const [before, ...rest] = q.split("___");
  /** The answer is "(nothing)": the gap stays empty. */
  const nothing = filled !== null && english && BANGLA.test(filled);
  return (
    <p className={`${english ? "ruled -mx-4 px-4" : "py-1.5"} font-bold ${q.length > 60 ? "text-lg" : "text-[1.4375rem]"}`}>
      {rest.length ? (
        <>
          {before}
          <span
            className={`inline-block min-w-16 px-1 text-center ${filled === null ? "h-[1.2em] border-b-[2.5px] border-ink" : `animate-pop rounded text-white ${ok ? "bg-good" : "bg-bad"}`}`}
          >
            {filled === null ? "\u00a0" : nothing ? "–" : filled}
          </span>
          {rest.join("___")}
        </>
      ) : (
        q
      )}
    </p>
  );
}

/** Answers to choose from; `data-key` is the key that picks one. */
export function Options({
  options,
  hints,
  right,
  picked,
  onPick,
  className = "grid gap-2",
}: {
  options: string[];
  hints?: string[];
  right: number;
  /** null until one is chosen. */
  picked: number | null;
  onPick: (i: number) => void;
  className?: string;
}) {
  const answered = picked !== null;
  return (
    <div className={`stagger mt-3 ${className}`}>
      {options.map((o, i) => {
        const look = !answered
          ? "border-edge bg-white hover:bg-flag"
          : i === right
            ? "animate-win border-good bg-good text-white"
            : picked === i
              ? "animate-shake border-bad bg-white text-bad line-through decoration-2"
              : "border-line bg-white/60 text-muted";
        return (
          <button
            key={o}
            type="button"
            data-key={i + 1}
            disabled={answered}
            onClick={() => onPick(i)}
            className={`flex items-center gap-3 rounded-xl border-[1.5px] px-4 pt-2 pb-2.5 text-left text-lg leading-snug font-bold disabled:cursor-default ${answered ? "" : "key"} ${look}`}
          >
            <span className="min-w-0 flex-1">
              {o}
              {hints?.[i] ? <span className="ml-2 text-base font-normal opacity-75">{hints[i]}</span> : null}
            </span>
            {answered && i === right ? (
              <Icon name="check" />
            ) : answered ? null : (
              <span className="hidden text-xs font-normal opacity-60 [@media(hover:hover)]:inline">{i + 1}</span>
            )}
          </button>
        );
      })}
    </div>
  );
}

/** Right or wrong, in a word. */
export function Verdict({ ok, children }: { ok: boolean; children?: ReactNode }) {
  return (
    <p className={`flex items-center gap-2 text-lg font-bold ${ok ? "text-good" : "text-bad"}`}>
      <span className={`animate-stamp grid size-7 shrink-0 place-items-center rounded-full text-white ${ok ? "bg-good" : "bg-bad"}`}>
        <Icon name={ok ? "check" : "close"} className="size-4" />
      </span>
      <span>{children ?? (ok ? "ঠিক হয়েছে" : "হয়নি")}</span>
    </p>
  );
}

type Mic = ReturnType<typeof useListen>;

/** Press and speak; pressed again it stops listening. Nothing where a microphone can't be used. */
export function MicButton({ mic, onPress, label = "মুখে বলুন", main = false }: { mic: Mic; onPress: () => void; label?: string; main?: boolean }) {
  if (!mic.mode) return null;
  return (
    <button
      type="button"
      className={mic.listening ? "btn-bad" : main ? "btn-primary" : "btn-ghost"}
      disabled={mic.busy}
      onClick={() => (mic.listening ? mic.stop() : onPress())}
    >
      {mic.listening ? <MicLevel level={mic.mode === "ai" ? mic.level : 0.6} /> : <Icon name="mic" />}
      {mic.busy ? "লিখে নিচ্ছি…" : mic.listening ? "শুনছি… বলা শেষ?" : label}
    </button>
  );
}

/** The line of the exercise book where an answer is written, or said into the microphone. Goes on a Sheet. */
export function AnswerLine({
  onAnswer,
  label,
  placeholder = "এখানে লিখুন",
  hint,
  src = "drill",
  autoFocus = false,
  children,
}: {
  onAnswer: (text: string, spoken: boolean) => void;
  label: string;
  placeholder?: string;
  /** The sentence that is expected: helps the AI listener. */
  hint?: string;
  src?: SpeechSrc;
  autoFocus?: boolean;
  /** More buttons, after the two. */
  children?: ReactNode;
}) {
  const { user } = useLearner();
  const mic = useListen({ userId: user?.id, src });
  const [text, setText] = useState("");
  return (
    <form
      className="-mx-4 mt-2"
      onSubmit={(e) => {
        e.preventDefault();
        if (text.trim()) onAnswer(text.trim(), false);
      }}
    >
      <input
        value={text}
        onChange={(e) => setText(e.target.value)}
        aria-label={label}
        placeholder={placeholder}
        autoComplete="off"
        autoCapitalize="sentences"
        spellCheck={false}
         
        autoFocus={autoFocus}
        className="ruled h-[1.6em] w-full px-4 text-[1.375rem] font-bold outline-none placeholder:font-normal placeholder:text-muted/60"
      />
      <div className="flex flex-wrap items-center gap-2 px-4 pt-3">
        <button type="submit" className="btn-primary" disabled={!text.trim()}>
          মিলিয়ে দেখুন
        </button>
        <MicButton
          mic={mic}
          onPress={() =>
            mic.start({
              lang: "en",
              hint,
              onText: (t) => {
                setText(t);
                onAnswer(t, true);
              },
            })
          }
        />
        {children}
      </div>
      {mic.error ? <p className="mt-2 px-4 text-sm text-bad">{mic.error}</p> : null}
    </form>
  );
}
