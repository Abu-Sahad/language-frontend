"use client";

import { useEffect, useRef, useState } from "react";
import { Choices, PlayButton, Switch } from "./Controls";
import { SpeakButton, speak, speakSequence, stopSpeaking } from "./SpeakButton";

const SPEED = [
  { id: 0.7, label: "ধীরে" },
  { id: 0.85, label: "স্বাভাবিক" },
];

/**
 * A story as running text, like in a book. A tap on a sentence reads it and
 * shows its Bangla on the strip under the text, so the eye stays in the
 * English. The whole story can be heard; or read line by line with the Bangla.
 */
export function StoryReader({ sentences }: { sentences: [string, string][] }) {
  const [both, setBoth] = useState(false);
  const [open, setOpen] = useState<number | null>(null);
  const [playing, setPlaying] = useState<number | null>(null);
  const [rate, setRate] = useState(0.85);
  const text = useRef<HTMLDivElement>(null);
  const on = playing ?? open;

  useEffect(() => stopSpeaking, []);
  useEffect(() => {
    if (playing !== null) text.current?.querySelector(`[data-i="${playing}"]`)?.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }, [playing]);

  function playAll() {
    if (playing !== null) {
      stopSpeaking();
      setPlaying(null);
      return;
    }
    setOpen(null);
    speakSequence(
      sentences.map(([en]) => ({ text: en, rate })),
      setPlaying,
      () => setPlaying(null)
    );
  }
  function tap(i: number) {
    stopSpeaking();
    setPlaying(null);
    setOpen(i);
    speak(sentences[i][0], rate);
  }

  return (
    <div>
      <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
        <PlayButton playing={playing !== null} onClick={playAll}>
          গল্পটা শুনুন
        </PlayButton>
        <Choices label="পড়ার গতি" value={rate} options={SPEED} onChange={setRate} />
        <Switch on={both} onChange={setBoth}>
          পাশে বাংলা
        </Switch>
      </div>

      <div ref={text} className="mt-5">
        {both ? (
          <ol className="border-t-[1.5px] border-line">
            {sentences.map(([en, bnText], i) => (
              <li key={i} data-i={i} className={`flex scroll-my-28 items-start gap-2 border-b-[1.5px] border-line py-2.5 transition-colors ${playing === i ? "bg-soft" : ""}`}>
                <span className="min-w-0 flex-1">
                  <span className="block text-lg leading-snug font-bold">
                    <span className={playing === i ? "hl hl-draw" : ""}>{en}</span>
                  </span>
                  <span className="mt-0.5 block text-muted">{bnText}</span>
                </span>
                <SpeakButton text={en} className="-mr-2" />
              </li>
            ))}
          </ol>
        ) : (
          <>
            <p className="text-[1.3125rem] leading-[2.05]">
              {sentences.map(([en], i) => (
                <span key={i} data-i={i} className="scroll-my-28">
                  <button type="button" onClick={() => tap(i)} className={`inline text-left transition-colors hover:text-brand ${on === i ? "hl hl-draw" : ""}`} aria-expanded={open === i}>
                    {en}
                  </button>{" "}
                </span>
              ))}
            </p>
            <p className="sticky bottom-20 mt-4 rounded-xl border-[1.5px] border-edge bg-soft px-4 pt-2.5 pb-3 lg:bottom-4" aria-live="polite">
              {on === null ? "কোনো বাক্য না বুঝলে সেটায় চাপ দিন। বাক্যটা শুনবেন, আর বাংলা মানে এখানে আসবে।" : sentences[on][1]}
            </p>
          </>
        )}
      </div>
    </div>
  );
}
