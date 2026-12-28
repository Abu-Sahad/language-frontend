"use client";

import { useState } from "react";
import { bnNum } from "@/lib/bn";
import type { ChapterDetail } from "@/lib/types";
import { SpeakButton } from "./SpeakButton";

type Frame = ChapterDetail["frames"][number];

/** Splits "I have {0}." into text and slot numbers. */
const parts = (text: string) => text.split(/(\{\d\})/).filter(Boolean).map((p) => (/^\{\d\}$/.test(p) ? Number(p[1]) : p));

/** Substitution drill: one pattern, tap a word to swap it, hear the new sentence. */
export function ChapterFrames({ frames }: { frames: Frame[] }) {
  return (
    <div className="mt-4 space-y-4">
      {frames.map((f) => (
        <FrameCard key={f.en} frame={f} />
      ))}
    </div>
  );
}

function FrameCard({ frame }: { frame: Frame }) {
  const [picked, setPicked] = useState<number[]>(() => frame.slots.map(() => 0));
  const sentence = parts(frame.en)
    .map((p) => (typeof p === "number" ? frame.slots[p][picked[p]][0] : p))
    .join("");
  // A slot that opens the sentence needs its capital letter.
  const spoken = sentence.charAt(0).toUpperCase() + sentence.slice(1);

  return (
    <div className="rounded-2xl border border-line p-4">
      <div className="flex items-start justify-between gap-3">
        <div aria-live="polite">
          <p className="text-xl font-semibold">
            {parts(frame.en).map((p, i) => {
              if (typeof p !== "number") return <span key={i}>{p}</span>;
              const word = frame.slots[p][picked[p]][0];
              return (
                <span key={i} className="text-brand">
                  {i === 0 ? word.charAt(0).toUpperCase() + word.slice(1) : word}
                </span>
              );
            })}
          </p>
          <p className="bn mt-1 text-muted">
            {parts(frame.bn).map((p, i) => (
              <span key={i}>{typeof p === "number" ? frame.slots[p][picked[p]][1] : p}</span>
            ))}
          </p>
        </div>
        <SpeakButton text={spoken} />
      </div>
      {frame.slots.map((options, s) => (
        <div key={s} role="group" aria-label={`শব্দ বদলান ${bnNum(s + 1)}`} className="mt-3 flex flex-wrap gap-2">
          {options.map(([en], o) => (
            <button
              key={en}
              type="button"
              aria-pressed={picked[s] === o}
              onClick={() => setPicked((prev) => prev.map((v, i) => (i === s ? o : v)))}
              className={`rounded-lg border px-3 py-1.5 text-sm font-medium transition ${
                picked[s] === o ? "border-brand bg-brand-soft text-brand" : "border-line bg-white hover:border-brand"
              }`}
            >
              {en}
            </button>
          ))}
        </div>
      ))}
    </div>
  );
}
