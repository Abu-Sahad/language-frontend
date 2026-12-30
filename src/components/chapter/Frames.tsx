"use client";

import { Fragment, useState } from "react";
import { bnNum as bn } from "@/lib/bn";
import type { ChapterDetail } from "@/lib/types";
import { SpeakButton, speak } from "../SpeakButton";

type Frame = ChapterDetail["frames"][number];

/** Splits "I have {0}." into text and slot numbers. */
const parts = (text: string) => text.split(/(\{\d\})/).filter(Boolean).map((p) => (/^\{\d\}$/.test(p) ? Number(p[1]) : p));
const capital = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** One pattern, many sentences: tap a word below the line and it goes into the sentence, which is read aloud. */
export function Frames({ frames, className = "space-y-8" }: { frames: Frame[]; className?: string }) {
  return (
    <div className={className}>
      {frames.map((f) => (
        <FrameLine key={f.en} frame={f} />
      ))}
    </div>
  );
}

function FrameLine({ frame }: { frame: Frame }) {
  const [picked, setPicked] = useState<number[]>(() => frame.slots.map(() => 0));
  const sentence = (at: number[]) => capital(parts(frame.en).map((p) => (typeof p === "number" ? frame.slots[p][at[p]][0] : p)).join(""));

  function pick(slot: number, option: number) {
    const next = picked.map((v, i) => (i === slot ? option : v));
    setPicked(next);
    speak(sentence(next));
  }

  return (
    <div>
      <div className="overflow-hidden rounded-xl border-[1.5px] border-edge bg-white pt-1 pb-2.5" aria-live="polite">
        <p className="ruled px-4 text-[1.5rem] font-bold sm:text-[1.75rem]">
          {parts(frame.en).map((p, i) => {
            if (typeof p !== "number") return <Fragment key={i}>{p}</Fragment>;
            const word = frame.slots[p][picked[p]][0];
            return (
              <span key={`${i}-${word}`} className="hl hl-draw">
                {i === 0 ? capital(word) : word}
              </span>
            );
          })}
        </p>
        <p className="flex items-center justify-between gap-3 pt-2 pr-2 pl-4 text-lg">
          <span>
            {parts(frame.bn).map((p, i) => (
              <Fragment key={i}>{typeof p === "number" ? frame.slots[p][picked[p]][1] : p}</Fragment>
            ))}
          </span>
          <SpeakButton text={sentence(picked)} />
        </p>
      </div>
      {frame.slots.map((options, s) => (
        <div key={s} role="group" aria-label={`${bn(s + 1)} নম্বর জায়গার শব্দ`} className="mt-3 flex flex-wrap gap-2">
          {options.map(([en], o) => (
            <button
              key={en}
              type="button"
              aria-pressed={picked[s] === o}
              onClick={() => pick(s, o)}
              className={`key rounded-lg border-[1.5px] border-edge px-3 pt-1 pb-1.5 leading-snug font-bold ${picked[s] === o ? "bg-flag" : "bg-white hover:bg-soft"}`}
            >
              {en}
            </button>
          ))}
        </div>
      ))}
    </div>
  );
}
