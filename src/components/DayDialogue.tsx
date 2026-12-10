"use client";

import { useEffect, useState } from "react";
import type { DayLesson } from "@/lib/types";
import { Shadowing } from "./Shadowing";
import { SpeakButton, speakSequence, stopSpeaking } from "./SpeakButton";

// The day's model conversation: hear the new grammar and words used in a
// real situation first (input before output), then shadow it line by line.

const PITCHES = [1.15, 0.9, 1.05];

export function DayDialogue({ day, dialogue }: { day: number; dialogue: DayLesson["dialogue"] }) {
  const [playing, setPlaying] = useState<number | null>(null);
  const [showBn, setShowBn] = useState(true);
  const [shadow, setShadow] = useState(false);
  const speakers = [...new Set(dialogue.lines.map((l) => l.who))];
  const single = speakers.length === 1;

  useEffect(() => stopSpeaking, []);

  function toggle() {
    if (playing !== null) {
      stopSpeaking();
      setPlaying(null);
      return;
    }
    speakSequence(
      dialogue.lines.map((l) => ({ text: l.en, pitch: PITCHES[speakers.indexOf(l.who) % PITCHES.length] })),
      setPlaying,
      () => setPlaying(null)
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <button type="button" className="btn-primary" onClick={toggle}>
          {playing !== null ? "■ থামান" : single ? "▶ পুরোটা শুনুন" : "▶ পুরো কথোপকথন শুনুন"}
        </button>
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" checked={showBn} onChange={(e) => setShowBn(e.target.checked)} className="h-4 w-4 accent-brand" />
          বাংলা অর্থ দেখান
        </label>
      </div>

      <ol className={single ? "space-y-1 rounded-xl border border-line bg-paper p-4" : "space-y-3"}>
        {dialogue.lines.map((l, i) => {
          const right = !single && speakers.indexOf(l.who) % 2 === 1;
          return (
            <li key={i} className={`flex items-start gap-3 ${right ? "flex-row-reverse text-right" : ""}`}>
              {single ? null : (
                <span
                  className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-xs font-bold ${
                    right ? "bg-brand text-white" : "bg-violet-soft text-violet"
                  }`}
                  title={l.who}
                >
                  {l.who.slice(0, 2)}
                </span>
              )}
              <div
                className={`min-w-0 transition ${playing === i ? "ring-2 ring-accent" : ""} ${
                  single ? "flex-1 rounded-lg px-2 py-1" : `max-w-[80%] rounded-2xl px-4 py-2.5 ${right ? "rounded-tr-sm bg-brand-soft" : "rounded-tl-sm bg-paper"}`
                }`}
              >
                {single ? null : <p className="text-xs font-semibold text-muted">{l.who}</p>}
                <p className="font-semibold">{l.en}</p>
                {showBn ? <p className="bn text-sm text-muted">{l.bn}</p> : null}
              </div>
              <SpeakButton text={l.en} className="mt-1" />
            </li>
          );
        })}
      </ol>

      {shadow ? (
        <Shadowing
          key={`day-${day}`}
          storeKey={`day-${day}`}
          lines={dialogue.lines.map((l) => ({ en: l.en, bn: l.bn, who: single ? undefined : l.who }))}
          title="🎧 শ্যাডোয়িং: প্রতিটা লাইন শুনে একই সুরে বলুন"
        />
      ) : (
        <button type="button" className="btn-ghost" onClick={() => setShadow(true)}>
          🎙️ এবার নিজে বলুন (শ্যাডোয়িং, AI স্কোর দেবে)
        </button>
      )}
    </div>
  );
}
