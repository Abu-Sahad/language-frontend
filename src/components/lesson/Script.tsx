"use client";

import { useEffect, useRef, useState } from "react";
import { PlayButton, Switch } from "../Controls";
import { SpeakButton, speakSequence, stopSpeaking } from "../SpeakButton";

export type ScriptLine = { who?: string; en: string; bn: string; pitch?: number };

const PITCH = [1.12, 0.88, 1.04, 0.8];

/** Each speaker's name on a flag of their own, so the eye finds who speaks. */
const NAME = ["bg-flag text-ink", "bg-ink text-white", "bg-soft text-ink inset-ring-[1.5px] inset-ring-ink", "bg-paper text-ink"];

/**
 * A conversation written like a play: who, the English, the Bangla under it.
 * Read aloud from beginning to end with the line being said highlighted; each
 * line has its own sound too.
 */
export function Script({ lines, label = "পুরোটা শুনুন", rate }: { lines: ScriptLine[]; label?: string; rate?: number }) {
  const [playing, setPlaying] = useState<number | null>(null);
  const [showBn, setShowBn] = useState(true);
  const list = useRef<HTMLOListElement>(null);
  const names = [...new Set(lines.map((l) => l.who))];
  const single = names.length < 2;

  useEffect(() => stopSpeaking, []);
  // The line being said stays in sight.
  useEffect(() => {
    if (playing !== null) list.current?.children[playing]?.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }, [playing]);

  function toggle() {
    if (playing !== null) {
      stopSpeaking();
      setPlaying(null);
      return;
    }
    speakSequence(
      lines.map((l) => ({ text: l.en, pitch: l.pitch ?? PITCH[names.indexOf(l.who) % PITCH.length], rate })),
      setPlaying,
      () => setPlaying(null)
    );
  }

  return (
    <div>
      <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
        <PlayButton playing={playing !== null} onClick={toggle}>
          {label}
        </PlayButton>
        <Switch on={showBn} onChange={setShowBn}>
          বাংলা দেখান
        </Switch>
      </div>
      <ol ref={list} className="mt-4 border-t-[1.5px] border-line">
        {lines.map((l, i) => (
          <li
            key={i}
            className={`scroll-my-28 border-b-[1.5px] border-line py-2.5 transition-colors ${single ? "" : "sm:grid sm:grid-cols-[7rem_minmax(0,1fr)] sm:gap-3"} ${playing === i ? "bg-soft" : ""}`}
          >
            {single ? null : (
              <span className="sm:pt-0.5">
                <span className={`inline-block max-w-full rounded-md px-2 py-0.5 text-sm leading-tight font-bold ${NAME[names.indexOf(l.who) % NAME.length]}`}>{l.who}</span>
              </span>
            )}
            <span className="flex items-start gap-2">
              <span className="min-w-0 flex-1">
                <span className="block text-lg leading-snug font-bold">
                  <span className={playing === i ? "hl hl-draw" : ""}>{l.en}</span>
                </span>
                {showBn ? <span className="mt-0.5 block text-muted">{l.bn}</span> : null}
              </span>
              <SpeakButton text={l.en} className="-mr-2" />
            </span>
          </li>
        ))}
      </ol>
    </div>
  );
}
