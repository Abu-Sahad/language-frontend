"use client";

import { useEffect, useState } from "react";
import { bnNum } from "@/lib/bn";
import { celebrate } from "@/lib/celebrate";
import type { VocabWord } from "@/lib/types";
import { SpeakButton, speak } from "../SpeakButton";
import type { Mark, Vocab } from "./Vocabulary";
import { sayOf } from "./WordList";

/** New words one at a time on a card that turns over: guess the meaning, turn, then mark it. */
export function CardDeck({ words, vocab, onClose }: { words: VocabWord[]; vocab: Vocab; onClose: () => void }) {
  const [i, setI] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [marks, setMarks] = useState<Mark[]>([]);
  const word = words[i];
  const level = word ? vocab.list.levels[word.level].code : "";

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
      <div className="card animate-pop mx-auto max-w-xl text-center">
        <p className="animate-float text-5xl" aria-hidden>
          🎉
        </p>
        <h2 className="mt-2 text-2xl font-bold">{bnNum(words.length)}টা কার্ড শেষ!</h2>
        <p className="bn mt-2 text-muted">
          {bnNum(n("read"))}টা রিভিশনে গেল, কাল থেকে ফিরে আসবে। {bnNum(n("known"))}টা আগে থেকেই জানতেন।
        </p>
        <button type="button" className="btn-primary mt-5" onClick={onClose}>
          শব্দের তালিকায় ফিরুন
        </button>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-xl space-y-4">
      <div className="flex items-center gap-3">
        <button type="button" onClick={onClose} className="btn-ghost px-3 py-1.5 text-sm">
          ← তালিকা
        </button>
        <div className="h-2 flex-1 overflow-hidden rounded-full bg-line" role="progressbar" aria-valuemin={0} aria-valuemax={words.length} aria-valuenow={i} aria-label="কার্ড">
          <div className="h-full rounded-full bg-teal transition-[width] duration-500" style={{ width: `${(i / words.length) * 100}%` }} />
        </div>
        <span className="text-sm font-semibold text-muted">
          {bnNum(i + 1)}/{bnNum(words.length)}
        </span>
      </div>

      {/* A new card for every word, so it comes in from the side with its face up. */}
      <div key={word.en} className={`flip animate-slide ${flipped ? "flipped" : ""}`}>
        <div className="flip-inner h-80">
          <button
            type="button"
            onClick={flip}
            aria-hidden={flipped}
            tabIndex={flipped ? -1 : 0}
            className="flip-side flex w-full flex-col items-center justify-center rounded-3xl border border-line bg-white p-6 text-center shadow-lg shadow-teal/10"
          >
            <span className="chip bg-teal-soft text-teal">{level}</span>
            <span className="mt-5 text-4xl font-bold break-words">{word.en}</span>
            <span className="bn mt-6 text-muted">মানে মনে করুন, তারপর উল্টান 👆</span>
          </button>
          <div aria-hidden={!flipped} inert={!flipped} className="flip-side flip-back flex flex-col items-center justify-center overflow-y-auto rounded-3xl bg-gradient-to-br from-teal to-[#0b6f66] p-6 text-center text-white shadow-lg shadow-teal/20">
            <span className="flex items-center gap-1 text-2xl font-bold">
              {word.en}
              <SpeakButton text={sayOf(word.en)} className="!text-white hover:!bg-white/15" />
            </span>
            <span className="bn mt-2 text-3xl font-bold">{word.bn}</span>
            {word.example ? (
              <span className="mt-4 text-lg text-white/90">
                “{word.example}”
                <SpeakButton text={word.example} className="align-middle !text-white hover:!bg-white/15" />
              </span>
            ) : null}
            <button type="button" onClick={flip} className="mt-4 text-sm text-white/80 underline">
              আবার উল্টান
            </button>
          </div>
        </div>
      </div>

      {flipped ? (
        <div className="animate-rise grid grid-cols-2 gap-3">
          <button type="button" onClick={() => next("known")} className="btn-ghost py-3">
            আগেই জানি
          </button>
          <button type="button" onClick={() => next("read")} className="btn-primary !bg-teal py-3">
            ✓ পড়েছি, রিভিশনে রাখুন
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-3">
          <button type="button" onClick={() => next(null)} className="btn-ghost py-3">
            পরে দেখব
          </button>
          <button type="button" onClick={flip} className="btn-primary py-3">
            কার্ড উল্টান
          </button>
        </div>
      )}
    </div>
  );
}
