"use client";

import Link from "next/link";
import { useState } from "react";
import { checkWriting, levelUpWriting, saveJournal, saveWords } from "@/lib/api";
import { bnNum as bn } from "@/lib/bn";
import { talkLevel } from "@/lib/levelProgress";
import type { JournalEntry, LevelUp, WritingCheck } from "@/lib/types";
import { useStoredState } from "@/lib/useStoredState";
import { Icon } from "./Icon";
import { useLearner } from "./LearnerProvider";
import { Verdict } from "./Sheet";
import { SpeakButton } from "./SpeakButton";

// Writing: a page of the exercise book to write on, looked at by the AI (what
// to fix and why, then the same text one level higher). Without the AI, the
// site's own check finds the usual mistakes. The diary and every chapter's
// writing task use it.

/** The course's levels (Starter, A1 … C1) as one of A1, A2, B1, B2, C1. */
const WRITING_LEVEL = [0, 0, 1, 2, 2, 3, 4];
const isText = (v: unknown): v is string => typeof v === "string";

export function WritePad({
  prompt,
  draftKey,
  rows = 6,
  placeholder = "এখানে ইংরেজিতে লিখুন",
  onSaved,
}: {
  /** What is written about, in English: kept with the entry. */
  prompt: string;
  /** The draft is kept in the browser under this name until it is saved. */
  draftKey: string;
  rows?: number;
  placeholder?: string;
  onSaved?: (entry: JournalEntry) => void;
}) {
  const { user, refresh } = useLearner();
  const [text, setText] = useStoredState<string>(draftKey, "", isText);
  const [busy, setBusy] = useState<"check" | "save" | null>(null);
  const [check, setCheck] = useState<WritingCheck | null>(null);
  const [better, setBetter] = useState<LevelUp | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const words = (text.match(/[A-Za-z']+/g) ?? []).length;

  async function run(what: "check" | "save", action: () => Promise<void>) {
    setBusy(what);
    setError(null);
    setMessage(null);
    try {
      await action();
    } catch (e) {
      setError(e instanceof Error ? e.message : "কিছু একটা ভুল হয়েছে");
    } finally {
      setBusy(null);
    }
  }

  const look = () =>
    run("check", async () => {
      setCheck(null);
      setBetter(null);
      // The AI reads the whole; when it can't, the site's own rules find the usual mistakes.
      if (user && words >= 5) {
        try {
          return setBetter(await levelUpWriting(text, WRITING_LEVEL[talkLevel(user)], user.id));
        } catch {
          // Below.
        }
      }
      setCheck(await checkWriting(text));
    });

  const keep = () =>
    run("save", async () => {
      if (!user) return;
      const r = await saveJournal(user.id, prompt, text);
      onSaved?.({ id: r.id, prompt, text: text.trim(), words: r.check.words, createdAt: new Date().toISOString() });
      if (!better) setCheck(r.check);
      setText("");
      setMessage(`ডায়েরিতে রাখা হলো${r.xp ? `, +${bn(r.xp)} XP` : ""}`);
      refresh();
    });

  return (
    <div>
      <div className="overflow-hidden rounded-xl border-[1.5px] border-edge bg-white">
        <textarea
          value={text}
          onChange={(e) => {
            setText(e.target.value);
            setMessage(null);
          }}
          rows={rows}
          maxLength={5000}
          spellCheck={false}
          placeholder={placeholder}
          aria-label="আপনার লেখা"
          className="ruled block field-sizing-content w-full resize-none px-4 pt-0 text-[1.375rem] outline-none placeholder:text-muted/60"
          style={{ minHeight: `${rows * 1.6}em`, backgroundAttachment: "local" }}
        />
        <div className="flex flex-wrap items-center gap-2 border-t-[1.5px] border-line bg-soft px-4 py-3">
          <button type="button" className="btn-primary" disabled={busy !== null || words < 3} onClick={() => void look()}>
            {busy === "check" ? "পড়ছি…" : "ভুল দেখিয়ে দিন"}
          </button>
          {user ? (
            <button type="button" className="btn-ghost" disabled={busy !== null || words < 3} onClick={() => void keep()}>
              <Icon name="notebook" />
              ডায়েরিতে রাখুন
            </button>
          ) : null}
          <span className="ml-auto text-sm">{words ? `${bn(words)} শব্দ` : null}</span>
        </div>
      </div>
      <div aria-live="polite">
        {message ? (
          <p className="mt-3 flex items-center gap-2 font-bold text-good">
            <Icon name="check" />
            {message}
          </p>
        ) : null}
        {error ? <p className="mt-3 text-bad">{error}</p> : null}
        {!user && words ? (
          <p className="mt-2 text-sm text-muted">
            <Link href="/#start" className="link">
              নাম দিয়ে শুরু করলে
            </Link>{" "}
            AI পুরো লেখাটা দেখে দেবে, আর লেখাটা ডায়েরিতে থাকবে।
          </p>
        ) : null}
      </div>
      {better && user ? <Better key={better.upgraded + better.corrected} r={better} userId={user.id} onUse={setText} /> : null}
      {check ? <Checked check={check} /> : null}
    </div>
  );
}

/** What the site's own rules found. */
function Checked({ check }: { check: WritingCheck }) {
  return (
    <div className="mt-5 animate-rise">
      {check.feedback.length ? (
        <>
          <h3 className="text-lg">{bn(check.feedback.length)}টা জিনিস ঠিক করুন</h3>
          <ul className="mt-2 border-t-[1.5px] border-line">
            {check.feedback.map((f) => (
              <li key={`${f.tip}-${f.excerpt}`} className="border-b-[1.5px] border-line py-2.5">
                <p className="text-lg leading-snug font-bold">{f.excerpt}</p>
                <p className="mt-0.5">{f.tip}</p>
              </li>
            ))}
          </ul>
        </>
      ) : (
        <Verdict ok>চেনা কোনো ভুল চোখে পড়েনি</Verdict>
      )}
      <p className="mt-2 text-sm text-muted">
        {bn(check.sentences)}টা বাক্য, {bn(check.uniqueWords)}টা আলাদা শব্দ
        {check.usedWords.length ? `, তার মধ্যে ${bn(check.usedWords.length)}টা এই সাইটে শেখা` : ""}। এই যাচাইটা শুধু চেনা ভুলগুলো ধরে।
      </p>
    </div>
  );
}

/** The AI's reading: what was wrong, the text put right, the same one level higher, and new words to keep. */
function Better({ r, userId, onUse }: { r: LevelUp; userId: string; onUse: (text: string) => void }) {
  const [saved, setSaved] = useState<"idle" | "busy" | "done">("idle");
  const [count, setCount] = useState(0);
  const [error, setError] = useState<string | null>(null);

  async function keepWords() {
    setSaved("busy");
    setError(null);
    try {
      const { added } = await saveWords(userId, r.newWords.map(({ en, bn: meaning }) => ({ en, bn: meaning })));
      setCount(added);
      setSaved("done");
    } catch (e) {
      setError(e instanceof Error ? e.message : "যোগ করা গেল না");
      setSaved("idle");
    }
  }

  return (
    <div className="mt-6 animate-rise space-y-7">
      <section>
        {r.praise ? <p className="mb-4 text-lg font-bold">{r.praise}</p> : null}
        {r.mistakes.length ? (
          <>
            <h3 className="text-lg">ভুল {bn(r.mistakes.length)}টা</h3>
            <ul className="mt-2 border-t-[1.5px] border-line">
              {r.mistakes.map((m, i) => (
                <li key={i} className="border-b-[1.5px] border-line py-2.5">
                  <p className="flex flex-wrap items-center gap-x-2 text-lg leading-snug">
                    <span className="text-muted line-through decoration-bad decoration-2">{m.from}</span>
                    <Icon name="arrow-right" className="size-4 text-muted" />
                    <b>{m.to}</b>
                  </p>
                  {m.why ? <p className="mt-0.5">{m.why}</p> : null}
                </li>
              ))}
            </ul>
          </>
        ) : (
          <Verdict ok>ব্যাকরণের কোনো ভুল নেই</Verdict>
        )}
      </section>

      {r.mistakes.length ? (
        <section>
          <h3 className="flex items-center gap-1 text-lg">
            ঠিক করা লেখা
            <SpeakButton text={r.corrected} />
          </h3>
          <p className="mt-1 text-lg leading-relaxed whitespace-pre-wrap">{r.corrected}</p>
        </section>
      ) : null}

      {r.upgraded ? (
        <section>
          <h3 className="flex items-center gap-2 text-lg">
            এক ধাপ ওপরে: একই কথা {r.target}-এ
            <SpeakButton text={r.upgraded} />
          </h3>
          <p className="mt-1 rounded-xl bg-soft px-4 py-3 text-lg leading-relaxed whitespace-pre-wrap">{r.upgraded}</p>
          {r.changes.length ? (
            <ul className="mt-3 space-y-1.5">
              {r.changes.map((c, i) => (
                <li key={i}>
                  <span className="text-muted">{c.from}</span> <Icon name="arrow-right" className="size-3.5 text-muted" /> <b>{c.to}</b>
                  {c.why ? <span className="block text-sm text-muted">{c.why}</span> : null}
                </li>
              ))}
            </ul>
          ) : null}
          <button type="button" className="btn-ghost mt-3" onClick={() => onUse(r.upgraded)}>
            <Icon name="pencil" />
            এটা খাতায় বসান, নিজের মতো বদলান
          </button>
        </section>
      ) : null}

      {r.newWords.length ? (
        <section>
          <h3 className="text-lg">নতুন শব্দ</h3>
          <ul className="mt-2 border-t-[1.5px] border-line">
            {r.newWords.map((w) => (
              <li key={w.en} className="flex items-start justify-between gap-3 border-b-[1.5px] border-line py-2">
                <span>
                  <b className="text-lg leading-snug">{w.en}</b> <span className="ml-1">{w.bn}</span>
                  {w.why ? <span className="block text-sm text-muted">{w.why}</span> : null}
                </span>
                <SpeakButton text={w.en} className="-mr-2" />
              </li>
            ))}
          </ul>
          <div className="mt-3 flex flex-wrap items-center gap-3">
            {saved === "done" ? (
              <p className="flex items-center gap-2 font-bold text-good">
                <Icon name="check" />
                {count ? `${bn(count)}টা শব্দ রিভিশনে গেল` : "সবগুলো আগে থেকেই রিভিশনে আছে"}
              </p>
            ) : (
              <button type="button" className="btn-ghost" disabled={saved === "busy"} onClick={() => void keepWords()}>
                <Icon name="plus" />
                রিভিশনে রাখুন
              </button>
            )}
            {error ? <span className="text-sm text-bad">{error}</span> : null}
          </div>
        </section>
      ) : null}
      {r.evidence ? (
        <p className="text-sm text-muted">
          এই লেখা থেকে আপনার{" "}
          <Link href="/skills" className="link">
            grammar-এর মানচিত্রে
          </Link>{" "}
          {bn(r.evidence)}টা জিনিস যোগ হলো।
        </p>
      ) : null}
    </div>
  );
}
