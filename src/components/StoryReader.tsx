"use client";

import { useEffect, useState } from "react";
import { speak, speakSequence, stopSpeaking } from "./SpeakButton";

/** Read a story: tap a sentence to hear it, show/hide Bangla, or play it all. */
export function StoryReader({ sentences }: { sentences: [string, string][] }) {
  const [showBn, setShowBn] = useState(false);
  const [open, setOpen] = useState<number | null>(null);
  const [playing, setPlaying] = useState<number | null>(null);

  useEffect(() => stopSpeaking, []);

  function playAll() {
    if (playing !== null) {
      stopSpeaking();
      setPlaying(null);
      return;
    }
    speakSequence(
      sentences.map(([en]) => ({ text: en, rate: 0.8 })),
      setPlaying,
      () => setPlaying(null)
    );
  }

  return (
    <div className="card">
      <div className="flex flex-wrap items-center gap-3">
        <button type="button" className="btn-primary" onClick={playAll}>
          {playing !== null ? "■ থামান" : "▶ পুরো গল্প শুনুন"}
        </button>
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" checked={showBn} onChange={(e) => setShowBn(e.target.checked)} className="h-4 w-4 accent-brand" />
          সব বাক্যের বাংলা দেখান
        </label>
      </div>
      <p className="mt-3 text-sm text-muted">যে বাক্য বুঝছেন না, সেটায় চাপ দিন — শুনতে পাবেন আর বাংলা অর্থ দেখাবে।</p>
      <div className="mt-4 space-y-1 text-xl leading-relaxed">
        {sentences.map(([en, bn], i) => (
          <p key={i}>
            <button
              type="button"
              onClick={() => {
                setOpen(open === i ? null : i);
                speak(en);
              }}
              className={`rounded-lg px-1 text-left transition hover:bg-brand-soft ${
                playing === i ? "bg-accent-soft" : open === i ? "bg-brand-soft" : ""
              }`}
            >
              {en}
            </button>
            {showBn || open === i ? <span className="bn block px-1 text-base text-muted">{bn}</span> : null}
          </p>
        ))}
      </div>
    </div>
  );
}
