"use client";

import { useEffect, useState } from "react";
import { bnNum as bn } from "@/lib/bn";
import { celebrate } from "@/lib/celebrate";
import type { VocabWord } from "@/lib/types";
import { Bar } from "../Bar";
import { Icon } from "../Icon";
import { Verdict } from "../Sheet";
import { SpeakButton, speak } from "../SpeakButton";
import { FLAG, type Mark, type Vocab } from "./Vocabulary";
import { sayOf } from "./WordList";

/** New words one at a time on a card that turns over: guess the meaning, turn, then mark it. */
export function CardDeck({ words, vocab, onClose }: { words: VocabWord[]; vocab: Vocab; onClose: () => void }) {
  const [i, setI] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [marks, setMarks] = useState<Mark[]>([]);
  const word = words[i];

  function flip() {
    if (!flipped && word) speak(sayOf(word.en));
    setFlipped(!flipped);
  }
  function next(mark: Mark) {
    if (!word) return;
    if (mark) vocab.mark([word.en], mark);
    setMarks([...marks, mark]);
    setFlipped(false);
    setI(i + 1);
    if (i + 1 === words.length) {
      celebrate({ pieces: 50 });
      vocab.reload();
    }
  }

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLElement && /^(INPUT|TEXTAREA|SELECT|BUTTON|A)$/.test(e.target.tagName)) return;
      if (e.key === " ") {
        e.preventDefault();
        flip();
      } else if (flipped && e.key === "ArrowRight") next("read");
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  if (!word) {
    const n = (m: Mark) => marks.filter((x) => x === m).length;
    return (
      <div className="max-w-xl animate-rise space-y-3">
        <Verdict ok>{bn(words.length)}টা কার্ড শেষ</Verdict>
        <p>
          {bn(n("read"))}টা রিভিশনে গেল, কাল থেকে ফিরে আসবে। {n("known") ? `${bn(n("known"))}টা আগে থেকেই জানতেন।` : ""}
        </p>
        <button type="button" className="btn-primary" onClick={onClose}>
          তালিকায় ফিরি
        </button>
      </div>
    );
  }

  const side = "flip-side flex w-full flex-col items-center justify-center overflow-y-auto rounded-2xl border-[1.5px] border-edge p-6 text-center";
  return (
    <div className="mx-auto max-w-xl" data-l={FLAG[word.level]}>
      <div className="flex items-center gap-4">
        <button type="button" onClick={onClose} className="inline-flex items-center gap-1 font-bold text-muted hover:text-ink hover:underline">
          <Icon name="left" className="size-4" />
          তালিকা
        </button>
        <Bar value={i / words.length} label="কতটা হলো" fill="bg-flag" className="h-3 flex-1" />
        <b className="text-sm">
          {bn(i + 1)}/{bn(words.length)}
        </b>
      </div>

      {/* A new card for every word, so it comes in from the side with its face up. */}
      <div key={word.en} className={`flip mt-5 animate-slide ${flipped ? "flipped" : ""}`}>
        <div className="flip-inner h-72">
          <button type="button" onClick={flip} aria-hidden={flipped} tabIndex={flipped ? -1 : 0} className={`${side} bg-white`}>
            <span className="ruled -mx-6 self-stretch px-6 text-[2.75rem] font-bold break-words">{word.en}</span>
            <span className="mt-5 text-muted">মানে মনে করুন, তারপর উল্টান</span>
          </button>
          <div aria-hidden={!flipped} inert={!flipped} className={`${side} flip-back bg-flag`}>
            <span className="flex items-center gap-1 text-xl font-bold">
              {word.en}
              <SpeakButton text={sayOf(word.en)} />
            </span>
            <span className="mt-1 text-3xl font-bold">{word.bn}</span>
            {word.example ? (
              <span className="mt-4 text-lg">
                {word.example} <SpeakButton text={word.example} className="align-middle" />
              </span>
            ) : null}
          </div>
        </div>
      </div>

      <div className="mt-4 grid grid-cols-2 gap-2.5">
        {flipped ? (
          <>
            <button type="button" onClick={() => next("known")} className="btn-ghost py-3 text-lg">
              আগেই জানি
            </button>
            <button type="button" onClick={() => next("read")} className="btn-primary py-3 text-lg">
              পড়েছি
              <Icon name="arrow-right" />
            </button>
          </>
        ) : (
          <>
            <button type="button" onClick={() => next(null)} className="btn-ghost py-3 text-lg">
              পরে দেখব
            </button>
            <button type="button" onClick={flip} className="btn-primary py-3 text-lg">
              কার্ড উল্টাই
            </button>
          </>
        )}
      </div>
    </div>
  );
}
