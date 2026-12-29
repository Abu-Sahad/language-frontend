"use client";

import { useEffect, useState } from "react";
import { bnNum } from "@/lib/bn";
import { markDone } from "@/lib/api";
import type { Conversation } from "@/lib/types";
import { useLearner } from "./LearnerProvider";
import { SpeakButton, speak, speakSequence, stopSpeaking } from "./SpeakButton";

const PITCH = { A: 1.15, B: 0.9 } as const;

/** Listen to a whole dialogue, or play the "B" part yourself. */
export function DialoguePlayer({ c }: { c: Conversation }) {
  const [mode, setMode] = useState<"listen" | "roleplay">("listen");

  useEffect(() => stopSpeaking, []);

  return (
    <div className="space-y-4">
      <div className="inline-flex flex-wrap gap-1 rounded-2xl bg-line/60 p-1" role="tablist">
        {(
          [
            ["listen", "🎧 পুরোটা শুনুন"],
            ["roleplay", `🎭 আপনি ${c.roles.B === "You" ? "নিজে" : c.roles.B} — Role-play`],
          ] as const
        ).map(([m, label]) => (
          <button
            key={m}
            type="button"
            role="tab"
            aria-selected={mode === m}
            onClick={() => {
              stopSpeaking();
              setMode(m);
            }}
            className={mode === m ? "tab-active" : "tab"}
          >
            {label}
          </button>
        ))}
      </div>
      {mode === "listen" ? <Listen c={c} /> : <RolePlay key={c.slug} c={c} />}
    </div>
  );
}

function Who({ who, c }: { who: "A" | "B"; c: Conversation }) {
  return (
    <span
      className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-sm font-bold ${
        who === "A" ? "bg-violet-soft text-violet" : "bg-brand text-white"
      }`}
      title={c.roles[who]}
    >
      {c.roles[who] === "You" ? "আমি" : c.roles[who].slice(0, 2)}
    </span>
  );
}

function Listen({ c }: { c: Conversation }) {
  const [playing, setPlaying] = useState<number | null>(null);
  const [showBn, setShowBn] = useState(true);

  return (
    <div className="card">
      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          className="btn-primary"
          onClick={() => {
            if (playing !== null) {
              stopSpeaking();
              setPlaying(null);
              return;
            }
            speakSequence(
              c.lines.map(([who, en]) => ({ text: en, pitch: PITCH[who] })),
              setPlaying,
              () => setPlaying(null)
            );
          }}
        >
          {playing !== null ? "■ থামান" : "▶ পুরো কথোপকথন শুনুন"}
        </button>
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" checked={showBn} onChange={(e) => setShowBn(e.target.checked)} className="h-4 w-4 accent-brand" />
          বাংলা অর্থ দেখান
        </label>
      </div>
      <ol className="mt-5 space-y-3">
        {c.lines.map(([who, en, bn], i) => (
          <li
            key={i}
            className={`flex items-start gap-3 ${who === "B" ? "flex-row-reverse text-right" : ""}`}
          >
            <Who who={who} c={c} />
            <div
              className={`max-w-[80%] rounded-2xl px-4 py-2.5 transition ${
                playing === i ? "ring-2 ring-accent" : ""
              } ${who === "A" ? "rounded-tl-sm bg-paper" : "rounded-tr-sm bg-brand-soft"}`}
            >
              <p className="font-semibold">{en}</p>
              {showBn ? <p className="bn text-sm text-muted">{bn}</p> : null}
            </div>
            <SpeakButton text={en} className="mt-1" />
          </li>
        ))}
      </ol>
    </div>
  );
}

function RolePlay({ c }: { c: Conversation }) {
  const { learnerId, refresh } = useLearner();
  // How many lines are on screen, and whether the last "B" line is revealed.
  const [shown, setShown] = useState(0);
  const [revealed, setRevealed] = useState(false);
  const [xp, setXp] = useState<number | null>(null);
  const finished = shown === c.lines.length && (c.lines[shown - 1]?.[0] !== "B" || revealed);

  function advance() {
    const next = c.lines[shown];
    if (!next) return;
    setShown(shown + 1);
    setRevealed(false);
    if (next[0] === "A") speak(next[1]);
    if (shown + 1 === c.lines.length && next[0] === "A") complete();
  }

  function reveal() {
    setRevealed(true);
    speak(c.lines[shown - 1][1]);
    if (shown === c.lines.length) complete();
  }

  function complete() {
    if (!learnerId) return;
    void markDone(learnerId, "conversation", c.slug).then((r) => {
      setXp(r.xp);
      refresh();
    }, () => {});
  }

  const waitingForYou = shown > 0 && c.lines[shown - 1][0] === "B" && !revealed;

  return (
    <div className="card">
      <p className="bn text-muted">
        <strong className="text-ink">{c.roles.A}</strong>-এর লাইন শোনা যাবে। আপনার পালায় বাংলা দেখে ইংরেজিতে <strong>জোরে বলুন</strong>,
        তারপর মিলিয়ে দেখুন।
      </p>
      <ol className="mt-5 space-y-3" aria-live="polite">
        {c.lines.slice(0, shown).map(([who, en, bn], i) => {
          const hidden = who === "B" && i === shown - 1 && !revealed;
          return (
            <li key={i} className={`animate-rise flex items-start gap-3 ${who === "B" ? "flex-row-reverse text-right" : ""}`}>
              <Who who={who} c={c} />
              <div
                className={`max-w-[80%] rounded-2xl px-4 py-2.5 ${
                  who === "A" ? "rounded-tl-sm bg-paper" : hidden ? "rounded-tr-sm border-2 border-dashed border-brand" : "rounded-tr-sm bg-brand-soft"
                }`}
              >
                {hidden ? (
                  <>
                    <p className="text-sm text-muted">আপনার পালা — ইংরেজিতে বলুন:</p>
                    <p className="bn text-lg font-semibold">{bn}</p>
                  </>
                ) : (
                  <>
                    <p className="font-semibold">{en}</p>
                    <p className="bn text-sm text-muted">{bn}</p>
                  </>
                )}
              </div>
            </li>
          );
        })}
      </ol>

      <div className="mt-5 flex flex-wrap items-center gap-3">
        {finished ? (
          <>
            <p className="font-semibold text-good">🎉 কথোপকথন শেষ! আরেকবার করলে আরও সাবলীল হবে।</p>
            {xp ? <span className="chip bg-violet-soft text-violet">+{bnNum(xp)} XP</span> : null}
            <button type="button" className="btn-ghost" onClick={() => {
                setShown(0);
                setRevealed(false);
              }}>
              আবার শুরু
            </button>
          </>
        ) : waitingForYou ? (
          <button type="button" className="btn-primary" onClick={reveal}>
            বলেছি — সঠিকটা দেখুন
          </button>
        ) : (
          <button type="button" className="btn-primary" onClick={advance}>
            {shown === 0 ? "▶ শুরু করুন" : "পরের লাইন ▶"}
          </button>
        )}
        <span className="text-sm text-muted">
          {bnNum(Math.min(shown, c.lines.length))}/{bnNum(c.lines.length)}
        </span>
      </div>
    </div>
  );
}
