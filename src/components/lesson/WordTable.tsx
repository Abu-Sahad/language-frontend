"use client";

import { useEffect, useRef, useState } from "react";
import { Choices, PlayButton } from "../Controls";
import { SpeakButton, speakSequence, stopSpeaking } from "../SpeakButton";

/** `say`: what the voice reads, when it isn't the English as written. */
export type TableWord = { en: string; bn: string; example?: string | null; say?: string };

/** What the voice reads: without the notes in brackets. */
const sayOf = (w: TableWord) => w.say ?? w.en.replace(/\s*\([^)]*\)/g, "").trim();

/**
 * Words as they stand in an exercise book: English on the left, Bangla on the
 * right, a sentence under them. One side can be covered, as one does with a
 * hand, and looked at word by word.
 */
export function WordTable({ words }: { words: TableWord[] }) {
  const [playing, setPlaying] = useState<number | null>(null);
  const [cover, setCover] = useState<"none" | "bn" | "en">("none");
  const [seen, setSeen] = useState<number[]>([]);
  const list = useRef<HTMLUListElement>(null);

  useEffect(() => stopSpeaking, []);
  useEffect(() => {
    if (playing !== null) list.current?.children[playing]?.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }, [playing]);

  function toggle() {
    if (playing !== null) {
      stopSpeaking();
      setPlaying(null);
      return;
    }
    // The word, then its sentence.
    const lines = words.flatMap((w, i) => [{ i, text: sayOf(w), rate: 0.75 }, ...(w.example ? [{ i, text: w.example, rate: 0.85 }] : [])]);
    speakSequence(
      lines,
      (k) => setPlaying(lines[k].i),
      () => setPlaying(null)
    );
  }

  /** The text, or a strip of paper over it until it is tapped. */
  const side = (which: "bn" | "en", i: number, text: string, look: string) =>
    cover === which && !seen.includes(i) ? (
      <button type="button" onClick={() => setSeen([...seen, i])} className="block w-full max-w-56 rounded-md bg-flag text-left" aria-label="ঢাকা আছে, দেখতে চাপ দিন">
        <span className={`${look} px-2 opacity-0`} aria-hidden>
          {text}
        </span>
      </button>
    ) : (
      <span className={look}>{text}</span>
    );

  return (
    <div>
      <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
        <PlayButton playing={playing !== null} onClick={toggle}>
          সব শুনুন
        </PlayButton>
        <Choices
          label="কোন পাশ ঢাকা থাকবে"
          value={cover}
          onChange={(c) => {
            setCover(c);
            setSeen([]);
          }}
          options={[
            { id: "none", label: "সব দেখা যাক" },
            { id: "bn", label: "বাংলা ঢাকুন" },
            { id: "en", label: "ইংরেজি ঢাকুন" },
          ]}
        />
      </div>
      <ul ref={list} className="mt-4 border-t-[1.5px] border-line">
        {words.map((w, i) => (
          <li key={w.en} className={`grid scroll-my-28 grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)_auto] items-start gap-x-3 border-b-[1.5px] border-line py-2 transition-colors ${playing === i ? "bg-soft" : ""}`}>
            <span className="pt-0.5">{side("en", i, w.en, "block text-lg leading-snug font-bold")}</span>
            <span className="pt-0.5">{side("bn", i, w.bn, "block text-lg leading-snug")}</span>
            <SpeakButton text={sayOf(w)} className="-mr-2" />
            {w.example ? (
              <button type="button" className="col-span-3 mt-0.5 w-fit text-left leading-snug text-muted hover:text-brand" onClick={() => speakSequence([{ text: w.example! }])} title="বাক্যটা শুনুন">
                {cover === "en" && !seen.includes(i) ? "…" : w.example}
              </button>
            ) : null}
          </li>
        ))}
      </ul>
    </div>
  );
}
