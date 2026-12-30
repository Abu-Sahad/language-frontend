"use client";

import { useState } from "react";
import type { Basics } from "@/lib/types";
import { Icon } from "../Icon";
import { speakSequence, stopSpeaking } from "../SpeakButton";

type Letter = Basics["alphabet"][number];
const VOWELS = "AEIOU";

const say = (l: Letter) => speakSequence([{ text: l.upper, rate: 0.7 }, { text: l.word, rate: 0.75 }]);

/** The 26 letters on the four lines; a tap says the name of the letter, then its word. Vowels stand on the flag colour. */
export function LetterGrid({ letters }: { letters: Letter[] }) {
  const [on, setOn] = useState<string | null>(null);
  return (
    <ul className="grid grid-cols-2 gap-2.5 min-[26rem]:grid-cols-3 md:grid-cols-4">
      {letters.map((l) => (
        <li key={l.upper}>
          <button
            type="button"
            onClick={() => {
              setOn(l.upper);
              say(l);
            }}
            aria-label={`${l.upper}, ${l.word}`}
            className={`w-full overflow-hidden rounded-xl border-[1.5px] bg-white text-left transition-colors hover:border-ink ${on === l.upper ? "border-ink" : "border-line"}`}
          >
            <span className={`ruled px-3.5 text-[2.5rem] font-bold tracking-wider ${VOWELS.includes(l.upper) ? "bg-flag" : ""}`}>
              <span key={on === l.upper ? "on" : "off"} className={on === l.upper ? "writes inline-block" : ""}>
                {l.upper}
                {l.lower}
              </span>
            </span>
            <span className="block border-t-[1.5px] border-line px-3.5 pt-1.5 pb-2.5 leading-snug">
              <span className="block">
                <b>{l.nameBn}</b> <span className="text-sm text-muted">· {l.soundBn}</span>
              </span>
              <span className="block text-sm">
                {l.word} <span className="text-muted">{l.wordBn}</span>
              </span>
            </span>
          </button>
        </li>
      ))}
    </ul>
  );
}

/** The learner's own name, letter by letter: written on the lines, with the Bangla name of each letter under it. */
export function SpellName({ letters }: { letters: Letter[] }) {
  const [name, setName] = useState("Rahim");
  const [at, setAt] = useState<number | null>(null);
  const known = new Map(letters.map((l) => [l.upper, l]));
  const row = [...name.toUpperCase()].flatMap((ch, i) => (known.has(ch) ? [{ i, l: known.get(ch)! }] : []));

  function spell() {
    stopSpeaking();
    speakSequence(
      [...row.map(({ l }) => ({ text: l.upper, rate: 0.7 })), { text: name, rate: 0.8 }],
      (k) => setAt(k < row.length ? row[k].i : null),
      () => setAt(null)
    );
  }

  return (
    <div className="overflow-hidden rounded-xl border-[1.5px] border-edge bg-white">
      <label className="block px-4 pt-3 font-bold" htmlFor="spell-name">
        ইংরেজি অক্ষরে নিজের নাম লিখুন
      </label>
      <input
        id="spell-name"
        value={name}
        maxLength={16}
        onChange={(e) => setName(e.target.value.replace(/[^A-Za-z .'-]/g, ""))}
        autoComplete="off"
        spellCheck={false}
        className="ruled mt-1 h-[1.6em] w-full px-4 text-[2rem] font-bold outline-none"
      />
      <div className="flex min-h-16 flex-wrap gap-1.5 px-4 pt-3">
        {row.map(({ i, l }) => (
          <button
            key={i}
            type="button"
            onClick={() => speakSequence([{ text: l.upper, rate: 0.7 }])}
            className={`grid min-w-11 place-items-center rounded-lg border-[1.5px] px-1.5 pt-0.5 pb-1 transition-colors ${at === i ? "border-ink bg-flag" : "border-line hover:border-ink"}`}
          >
            <span className="text-xl leading-tight font-bold">{l.upper}</span>
            <span className="text-xs leading-tight">{l.nameBn}</span>
          </button>
        ))}
      </div>
      <div className="px-4 pt-2 pb-4">
        <button type="button" className="btn-primary" onClick={spell} disabled={!row.length}>
          <Icon name="speaker" />
          বানান করে শুনুন
        </button>
      </div>
    </div>
  );
}
