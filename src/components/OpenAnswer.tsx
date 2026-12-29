"use client";

import Link from "next/link";
import { useState, type ReactNode } from "react";
import { useListen } from "@/lib/listen";
import { Icon } from "./Icon";
import { useLearner } from "./LearnerProvider";
import { MicButton, Sheet, Verdict } from "./Sheet";
import { SpeakButton } from "./SpeakButton";

/** What came back about an answer. */
export type Judged = { ok: boolean; verdict: string; corrected?: string; tip?: string; better?: string };

/**
 * A question about the learner's own life, answered aloud or in writing. There
 * is no one right answer, so the AI reads it: what to fix and why, and a more
 * natural way to say the same.
 */
export function OpenAnswer({
  head,
  start = "এখানে লিখুন",
  label,
  sample,
  check,
  onDone,
}: {
  /** The question. */
  head: ReactNode;
  /** How an answer can begin, shown on the empty line. */
  start?: string;
  label: string;
  /** An answer to compare with. */
  sample?: string;
  check: (text: string, userId: string) => Promise<Judged>;
  onDone?: () => void;
}) {
  const { user } = useLearner();
  const mic = useListen({ userId: user?.id, src: "drill" });
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [res, setRes] = useState<Judged | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [showSample, setShowSample] = useState(false);
  const enough = (text.match(/[A-Za-z']+/g) ?? []).length >= 2;

  async function submit() {
    if (!user) return;
    setBusy(true);
    setError(null);
    setRes(null);
    try {
      setRes(await check(text.trim(), user.id));
      onDone?.();
    } catch (e) {
      setError((e as Error).message);
      if (sample) setShowSample(true);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div>
      <Sheet>
        <div className="pt-1">{head}</div>
        <textarea
          value={text}
          onChange={(e) => {
            setText(e.target.value);
            setRes(null);
          }}
          rows={2}
          maxLength={600}
          spellCheck={false}
          className="ruled -mx-4 mt-2 field-sizing-content min-h-[3.2em] w-[calc(100%+2rem)] resize-none px-4 text-[1.375rem] font-bold outline-none placeholder:font-normal placeholder:text-muted/60"
          placeholder={start}
          aria-label={label}
        />
        <div className="mt-2.5 flex flex-wrap items-center gap-2">
          <MicButton mic={mic} main={!enough} onPress={() => mic.start({ lang: "en", onText: (t) => setText((old) => (old.trim() ? `${old.trim()} ${t}` : t)) })} />
          {user ? (
            <button type="button" className={enough || !mic.mode ? "btn-primary" : "btn-ghost"} disabled={busy || !enough} onClick={() => void submit()}>
              {busy ? "দেখছি…" : "ঠিক আছে কি না দেখুন"}
            </button>
          ) : null}
          {sample ? (
            <button type="button" className="px-1 text-sm font-bold text-muted hover:text-ink hover:underline" onClick={() => setShowSample(!showSample)}>
              {showSample ? "নমুনা লুকান" : "নমুনা দেখুন"}
            </button>
          ) : null}
        </div>
        {!user ? (
          <p className="mt-2 text-sm text-muted">
            <Link href="/#start" className="link">
              নাম দিয়ে শুরু করলে
            </Link>{" "}
            AI আপনার উত্তর দেখে ঠিক করে দেবে।
          </p>
        ) : null}
        {showSample && sample ? (
          <p className="mt-2 flex items-center gap-1 border-t-[1.5px] border-line pt-2 font-bold">
            {sample}
            <SpeakButton text={sample} />
          </p>
        ) : null}
        {mic.error || error ? <p className="mt-2 text-sm text-bad">{mic.error ?? error}</p> : null}
      </Sheet>
      {res ? (
        <div className="mt-3 animate-rise space-y-2" aria-live="polite">
          <Verdict ok={res.ok}>{res.verdict}</Verdict>
          {res.corrected && res.corrected !== text.trim() ? (
            <p className="flex items-start gap-1 text-lg leading-snug font-bold">
              <SpeakButton text={res.corrected} className="-ml-2" />
              <span className="pt-1">{res.corrected}</span>
            </p>
          ) : null}
          {res.tip ? <p>{res.tip}</p> : null}
          {res.better ? (
            <div>
              <p className="flex items-center gap-1.5 text-sm font-bold text-muted">
                <Icon name="bulb" className="size-4" />
                এভাবেও বলা যায়
              </p>
              <p className="flex items-start gap-1 leading-snug">
                <SpeakButton text={res.better} className="-ml-2" />
                <span className="pt-1">{res.better}</span>
              </p>
            </div>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
