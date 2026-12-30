"use client";

import { useState } from "react";
import { bnNum as bn } from "@/lib/bn";
import { Icon } from "../Icon";
import { SpeakButton, speak } from "../SpeakButton";

const ONES = ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve", "thirteen", "fourteen", "fifteen", "sixteen", "seventeen", "eighteen", "nineteen"];
const TENS = ["", "", "twenty", "thirty", "forty", "fifty", "sixty", "seventy", "eighty", "ninety"];
const BIG: [number, string][] = [
  [1_000_000_000, "billion"],
  [1_000_000, "million"],
  [1000, "thousand"],
  [100, "hundred"],
];

/** 1,25,000 → "one hundred and twenty-five thousand". */
export function inWords(n: number): string {
  if (n < 20) return ONES[n];
  if (n < 100) return TENS[Math.floor(n / 10)] + (n % 10 ? `-${ONES[n % 10]}` : "");
  const [size, name] = BIG.find(([s]) => n >= s)!;
  const rest = n % size;
  return `${inWords(Math.floor(n / size))} ${name}${rest ? `${rest < 100 ? " and" : ""} ${inWords(rest)}` : ""}`;
}

/** Any number the learner types, in English words, with the commas of both countries. */
export function NumberMaker() {
  const [text, setText] = useState("125000");
  const n = Number(text || "0");
  const words = inWords(n);
  return (
    <div className="overflow-hidden rounded-xl border-[1.5px] border-edge bg-white">
      <label className="block px-4 pt-3 font-bold" htmlFor="number-maker">
        যেকোনো একটা সংখ্যা লিখুন
      </label>
      <input
        id="number-maker"
        value={text}
        inputMode="numeric"
        maxLength={10}
        onChange={(e) => setText(e.target.value.replace(/[০-৯]/g, (d) => String("০১২৩৪৫৬৭৮৯".indexOf(d))).replace(/\D/g, "").replace(/^0+(?=\d)/, ""))}
        autoComplete="off"
        className="ruled mt-1 h-[1.6em] w-full px-4 text-[2rem] font-bold outline-none"
      />
      <div className="space-y-1 px-4 pt-3 pb-4" aria-live="polite">
        <p className="flex items-start gap-1 text-lg leading-snug font-bold">
          <span className="min-w-0 flex-1">{words}</span>
          <SpeakButton text={words} className="-mt-0.5 -mr-2" />
        </p>
        {n >= 1000 ? (
          <p className="text-muted">
            আমরা লিখি {n.toLocaleString("en-IN")}, ইংরেজিতে লেখে {n.toLocaleString("en-US")}
          </p>
        ) : null}
      </div>
    </div>
  );
}

const HOURS_BN = ["বারোটা", "একটা", "দুটো", "তিনটা", "চারটা", "পাঁচটা", "ছয়টা", "সাতটা", "আটটা", "নয়টা", "দশটা", "এগারোটা"];
const HALF_BN: Record<number, string> = { 1: "দেড়টা", 2: "আড়াইটা" };
/** The time as people say it, in both languages. */
function sayTime(h: number, m: number): { en: string; bn: string } {
  const next = (h + 1) % 12;
  const name = (x: number) => ONES[x === 0 ? 12 : x];
  const stem = (x: number) => HOURS_BN[x].replace(/(টা|টো)$/, "");
  if (m === 0) return { en: `It's ${name(h)} o'clock.`, bn: `${HOURS_BN[h]} বাজে।` };
  if (m === 15) return { en: `It's quarter past ${name(h)}.`, bn: `সোয়া ${HOURS_BN[h]} বাজে।` };
  if (m === 30) return { en: `It's half past ${name(h)}.`, bn: `${HALF_BN[h] ?? `সাড়ে ${HOURS_BN[h]}`} বাজে।` };
  if (m === 45) return { en: `It's quarter to ${name(next)}.`, bn: `পৌনে ${next === 1 ? "একটা" : HOURS_BN[next]} বাজে।` };
  if (m < 30) return { en: `It's ${inWords(m)} past ${name(h)}.`, bn: `${stem(h)}টা বেজে ${bn(m)} মিনিট।` };
  return { en: `It's ${inWords(60 - m)} to ${name(next)}.`, bn: `${stem(next)}টা বাজতে ${bn(60 - m)} মিনিট বাকি।` };
}

/** A clock to turn: the time under it in English and Bangla, and read aloud. */
export function ClockTalk() {
  const [t, setT] = useState({ h: 7, m: 30 });
  const { en, bn: bnText } = sayTime(t.h, t.m);
  /** Total minutes, so the hands always turn the way they were moved. */
  const total = t.h * 60 + t.m;
  const move = (by: number) => {
    const x = (((total + by) % 720) + 720) % 720;
    const next = { h: Math.floor(x / 60), m: x % 60 };
    setT(next);
    speak(sayTime(next.h, next.m).en, 0.8);
  };
  return (
    <div className="grid items-center gap-x-6 gap-y-4 overflow-hidden rounded-xl border-[1.5px] border-edge bg-white p-4 sm:grid-cols-[auto_minmax(0,1fr)]">
      <svg viewBox="0 0 200 200" className="mx-auto size-44" role="img" aria-label={en}>
        <circle cx="100" cy="100" r="94" fill="#fff" stroke="var(--color-ink)" strokeWidth="3" />
        {/* To the right of 12 it is "past", to the left it is "to". */}
        <path d="M100 100 V22 A78 78 0 0 1 100 178Z" fill="var(--soft)" />
        {Array.from({ length: 12 }, (_, i) => {
          const a = ((i + 1) * Math.PI) / 6;
          return (
            <text key={i} x={100 + 78 * Math.sin(a)} y={100 - 78 * Math.cos(a)} textAnchor="middle" dominantBaseline="central" fontSize="17" fontWeight="700" fill="var(--color-ink)">
              {i + 1}
            </text>
          );
        })}
        <text x="126" y="92" fontSize="13" fontWeight="700" fill="var(--deep)">
          past
        </text>
        <text x="58" y="92" fontSize="13" fontWeight="700" fill="var(--color-muted)">
          to
        </text>
        <line x1="100" y1="100" x2="100" y2="58" stroke="var(--color-ink)" strokeWidth="7" strokeLinecap="round" style={{ transform: `rotate(${total / 2}deg)`, transformOrigin: "100px 100px", transition: "transform .5s" }} />
        <line x1="100" y1="100" x2="100" y2="36" stroke="var(--color-ink)" strokeWidth="4" strokeLinecap="round" style={{ transform: `rotate(${t.m * 6}deg)`, transformOrigin: "100px 100px", transition: "transform .5s" }} />
        <circle cx="100" cy="100" r="6" fill="var(--color-ink)" />
      </svg>
      <div>
        <p className="flex items-start gap-1 text-xl leading-snug font-bold" aria-live="polite">
          <span>{en}</span>
          <SpeakButton text={en} className="-mt-0.5" />
        </p>
        <p className="mt-1 text-lg">{bnText}</p>
        <div className="mt-4 flex flex-wrap gap-2">
          <button type="button" className="btn-ghost" onClick={() => move(-5)} aria-label="৫ মিনিট পেছনে">
            <Icon name="minus" className="size-4" />৫ মিনিট
          </button>
          <button type="button" className="btn-ghost" onClick={() => move(5)} aria-label="৫ মিনিট সামনে">
            <Icon name="plus" className="size-4" />৫ মিনিট
          </button>
          <button type="button" className="btn-ghost" onClick={() => move(60)} aria-label="১ ঘণ্টা সামনে">
            <Icon name="plus" className="size-4" />১ ঘণ্টা
          </button>
        </div>
      </div>
    </div>
  );
}
