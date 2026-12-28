"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useLearner } from "@/components/LearnerProvider";
import { SpeakButton } from "@/components/SpeakButton";
import { bnNum } from "@/lib/bn";
import { checkWriting, deleteJournal, getJournal, getPrompts, levelUpWriting, saveJournal, saveWords } from "@/lib/api";
import { talkLevel } from "@/lib/levelProgress";
import { useLevels } from "@/lib/useLevels";
import { useStoredState } from "@/lib/useStoredState";
import type { JournalEntry, LevelUp, User, WritingCheck, WritingPrompt } from "@/lib/types";
import { PageHeader } from "@/components/PageHeader";

const LEVELS = ["A1", "A2", "B1", "B2", "C1"];
/** The course's levels (Starter, A1 … C1) as one of the five above. */
const WRITING_LEVEL = [0, 0, 1, 2, 2, 3, 4];
const isLevel = (v: unknown): v is number => typeof v === "number" && Number.isInteger(v) && v >= 0 && v < LEVELS.length;

export default function JournalPage() {
  const { user, loading } = useLearner();

  return (
    <div className="space-y-6">
      <PageHeader
        path="/journal"
        icon="📓"
        title="আমার ইংরেজি ডায়েরি"
        intro={<>প্রতিদিন ৫–১০টা বাক্য লিখুন। &quot;যাচাই করুন&quot; চাপলে সাধারণ ভুলগুলো (বড় হাতের অক্ষর, he go, did went, a/an…) ধরিয়ে দেবে। সেভ করা লেখা পরে পড়লে নিজের উন্নতি নিজেই দেখবেন।</>}
      />
      {loading ? (
        <div className="card h-64 animate-pulse" aria-busy="true" />
      ) : user ? (
        <Journal key={user.id} user={user} />
      ) : (
        <div className="card">
          <p className="text-lg font-semibold">ডায়েরি সেভ করতে আগে প্রোফাইল খুলুন</p>
          <Link href="/" className="btn-primary mt-4">
            হোম পাতায় নাম দিয়ে শুরু করুন
          </Link>
        </div>
      )}
    </div>
  );
}

/** The chapter's own writing task; once written, the latest task up to this chapter that is still open. */
function pickPrompt(prompts: WritingPrompt[], entries: JournalEntry[], { chapter, write }: User["path"]) {
  const written = new Set(entries.map((e) => e.prompt));
  const task = prompts.find((p) => p.bn === write);
  if (task && !written.has(task.en)) return task;
  return prompts.findLast((p) => p.chapter <= (chapter ?? Infinity) && !written.has(p.en)) ?? task ?? prompts[0];
}

function Journal({ user }: { user: User }) {
  const { refresh } = useLearner();
  const titles = new Map(useLevels()?.flatMap((l) => l.chapters).map((c) => [c.n, c.titleBn]));
  const [prompts, setPrompts] = useState<WritingPrompt[]>([]);
  const [prompt, setPrompt] = useState<WritingPrompt | null>(null);
  // The draft is kept in the browser until it is saved, so a reload never loses it.
  const [text, setText] = useStoredState<string>("journal.draft", "", (v): v is string => typeof v === "string");
  const [check, setCheck] = useState<WritingCheck | null>(null);
  const [level, setLevel] = useStoredState<number>("journal.level", WRITING_LEVEL[talkLevel(user)], isLevel);
  const [boost, setBoost] = useState<LevelUp | null>(null);
  const [boosting, setBoosting] = useState(false);
  const [entries, setEntries] = useState<JournalEntry[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    Promise.all([getPrompts(), getJournal(user.id)]).then(
      ([p, j]) => {
        if (cancelled) return;
        setPrompts(p);
        setPrompt(pickPrompt(p, j.entries, user.path));
        setEntries(j.entries);
      },
      (e: unknown) => !cancelled && setError(e instanceof Error ? e.message : "লোড হয়নি")
    );
    return () => {
      cancelled = true;
    };
    // Load once per learner.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user.id]);

  const words = (text.match(/[A-Za-z']+/g) ?? []).length;

  async function run(action: () => Promise<void>) {
    setBusy(true);
    setError(null);
    try {
      await action();
    } catch (e) {
      setError(e instanceof Error ? e.message : "কিছু একটা ভুল হয়েছে");
    } finally {
      setBusy(false);
    }
  }

  const doCheck = () =>
    run(async () => {
      setCheck(await checkWriting(text));
      setMessage(null);
    });

  const doLevelUp = () =>
    run(async () => {
      setBoost(null);
      setBoosting(true);
      try {
        setBoost(await levelUpWriting(text, level, user.id));
      } finally {
        setBoosting(false);
      }
      setMessage(null);
    });

  const doSave = () =>
    run(async () => {
      const r = await saveJournal(user.id, prompt?.en ?? "", text);
      setCheck(r.check);
      setEntries((list) => [
        { id: r.id, prompt: prompt?.en ?? "", text: text.trim(), words: r.check.words, createdAt: new Date().toISOString() },
        ...(list ?? []),
      ]);
      setText("");
      setBoost(null);
      setMessage(`সেভ হয়েছে!${r.xp ? ` +${bnNum(r.xp)} XP` : ""}`);
      refresh();
    });

  return (
    <div className="grid gap-6 lg:grid-cols-[1.4fr_1fr]">
      <div className="space-y-4">
        <div className="card">
          <label className="block">
            <span className="text-sm font-medium text-muted">লেখার বিষয়</span>
            <select
              value={prompt ? prompts.indexOf(prompt) : 0}
              onChange={(e) => setPrompt(prompts[Number(e.target.value)])}
              className="mt-1 block w-full rounded-xl border border-line bg-white px-3 py-2"
            >
              {[...new Set(prompts.map((p) => p.chapter))].map((n) => (
                <optgroup key={n} label={`অধ্যায় ${bnNum(n)}${titles.has(n) ? `: ${titles.get(n)}` : ""}${n === user.path.chapter ? " (এখন)" : ""}`}>
                  {prompts.map((p, i) =>
                    p.chapter === n ? (
                      <option key={p.en} value={i}>
                        {p.en}
                      </option>
                    ) : null
                  )}
                </optgroup>
              ))}
            </select>
          </label>
          {prompt ? (
            <div className="mt-3 rounded-xl bg-brand-soft p-3">
              <p className="font-semibold text-brand">{prompt.en}</p>
              <p className="bn text-sm">{prompt.bn}</p>
            </div>
          ) : null}

          <label className="mt-4 block">
            <span className="sr-only">আপনার লেখা</span>
            <textarea
              value={text}
              onChange={(e) => {
                setText(e.target.value);
                setMessage(null);
              }}
              rows={9}
              maxLength={5000}
              spellCheck={false}
              placeholder="এখানে ইংরেজিতে লিখুন… যেমন: My name is Rahim. I am from Dhaka."
              className="w-full rounded-xl border border-line px-4 py-3 text-lg leading-relaxed"
            />
          </label>
          <div className="mt-2 flex flex-wrap items-center gap-3">
            <button type="button" className="btn-ghost" disabled={busy || words === 0} onClick={() => void doCheck()}>
              🔍 যাচাই করুন
            </button>
            <button type="button" className="btn-primary" disabled={busy || words < 3} onClick={() => void doSave()}>
              💾 সেভ করুন
            </button>
            <button type="button" className="btn-ghost border-violet/40 text-violet" disabled={busy || words < 5} onClick={() => void doLevelUp()}>
              {boosting ? "⏳ AI পড়ছে…" : "✨ AI দিয়ে ঠিক ও উন্নত করুন"}
            </button>
            <label className="text-sm text-muted">
              আমার লেভেল{" "}
              <select value={level} onChange={(e) => setLevel(Number(e.target.value))} className="rounded-lg border border-line bg-white px-2 py-1" disabled={busy}>
                {LEVELS.map((l, i) => (
                  <option key={l} value={i}>
                    {l}
                  </option>
                ))}
              </select>
            </label>
            <span className="text-sm text-muted">
              {bnNum(words)} শব্দ{words > 0 ? " · খসড়া এই ব্রাউজারে সেভ থাকছে" : ""}
            </span>
            {message ? <span className="chip bg-good-soft text-good">{message}</span> : null}
          </div>
          {error ? <p className="mt-2 text-bad">{error}</p> : null}
        </div>

        {boost ? <LevelUpView key={boost.upgraded} r={boost} userId={user.id} onUse={(t) => setText(t)} /> : null}
        {check ? <Feedback check={check} /> : null}
      </div>

      <aside className="space-y-4">
        <div className="card">
          <h2 className="text-lg font-semibold">লেখার নিয়ম মনে রাখুন</h2>
          <ul className="bn mt-2 space-y-1.5 text-sm">
            <li>✏️ প্রতিটা বাক্য বড় হাতের অক্ষরে শুরু, শেষে দাঁড়ি (.)</li>
            <li>✏️ &quot;I&quot; সবসময় বড় হাতের</li>
            <li>✏️ ছোট বাক্য লিখুন: Subject + Verb + Object</li>
            <li>✏️ এই অধ্যায়ে শেখা শব্দ ব্যবহার করুন</li>
            <li>✏️ লিখে জোরে পড়ুন — কানে খটকা লাগলে ঠিক করুন</li>
          </ul>
        </div>
        <div className="card">
          <h2 className="text-lg font-semibold">আগের লেখা {entries ? `(${bnNum(entries.length)})` : ""}</h2>
          {!entries ? (
            <div className="mt-3 h-24 animate-pulse rounded-xl bg-paper" />
          ) : entries.length === 0 ? (
            <p className="mt-2 text-muted">এখনো কিছু লেখেননি। প্রথম লেখাটা আজই!</p>
          ) : (
            <ul className="mt-3 max-h-[32rem] space-y-3 overflow-y-auto pr-1">
              {entries.map((e) => (
                <li key={e.id} className="rounded-xl border border-line p-3">
                  <div className="flex items-start justify-between gap-2 text-xs text-muted">
                    <span>
                      {new Date(e.createdAt).toLocaleDateString("bn-BD", { day: "numeric", month: "long" })} · {bnNum(e.words)} শব্দ
                    </span>
                    <button
                      type="button"
                      className="text-bad hover:underline"
                      onClick={() =>
                        void run(async () => {
                          await deleteJournal(user.id, e.id);
                          setEntries((list) => list?.filter((x) => x.id !== e.id) ?? null);
                        })
                      }
                    >
                      মুছুন
                    </button>
                  </div>
                  {e.prompt ? <p className="mt-1 text-xs font-semibold text-brand">{e.prompt}</p> : null}
                  <p className="mt-1 whitespace-pre-wrap">{e.text}</p>
                </li>
              ))}
            </ul>
          )}
        </div>
      </aside>
    </div>
  );
}

function Feedback({ check }: { check: WritingCheck }) {
  return (
    <div className="card animate-pop">
      <div className="flex flex-wrap gap-2 text-sm">
        <span className="chip bg-paper">{bnNum(check.words)} শব্দ</span>
        <span className="chip bg-paper">{bnNum(check.sentences)} বাক্য</span>
        <span className="chip bg-paper">{bnNum(check.uniqueWords)} আলাদা শব্দ</span>
      </div>
      {check.feedback.length === 0 ? (
        <p className="mt-3 text-lg font-semibold text-good">✓ সাধারণ কোনো ভুল পাওয়া যায়নি — চমৎকার!</p>
      ) : (
        <>
          <p className="mt-3 font-semibold text-warn">{check.feedback.length}টা জিনিস ঠিক করুন:</p>
          <ul className="mt-2 space-y-2">
            {check.feedback.map((f) => (
              <li key={`${f.tip}-${f.excerpt}`} className="rounded-xl bg-warn-soft p-3">
                <p className="font-mono text-sm font-semibold">“{f.excerpt}”</p>
                <p className="bn text-sm">{f.tip}</p>
              </li>
            ))}
          </ul>
        </>
      )}
      {check.usedWords.length > 0 ? (
        <div className="mt-4">
          <p className="text-sm text-muted">সাইটের শেখা শব্দ ব্যবহার করেছেন ({check.usedWords.length}টা):</p>
          <p className="mt-1 flex flex-wrap gap-1">
            {check.usedWords.slice(0, 40).map((w) => (
              <span key={w} className="rounded bg-good-soft px-1.5 text-sm text-good">
                {w}
              </span>
            ))}
          </p>
        </div>
      ) : null}
      <p className="bn mt-4 text-xs text-muted">
        এটা স্বয়ংক্রিয় সহকারী — সাধারণ ভুল ধরে, সব ভুল না। সম্ভব হলে কাউকে দিয়ে একবার দেখিয়ে নিন।
      </p>
    </div>
  );
}

/** The AI coach: the entry corrected, then rewritten one level higher, with the new words to keep. */
function LevelUpView({ r, userId, onUse }: { r: LevelUp; userId: string; onUse: (text: string) => void }) {
  const [saved, setSaved] = useState<"idle" | "busy" | "done">("idle");
  const [savedCount, setSavedCount] = useState(0);
  const [error, setError] = useState<string | null>(null);

  async function keepWords() {
    setSaved("busy");
    setError(null);
    try {
      const { added } = await saveWords(userId, r.newWords.map(({ en, bn }) => ({ en, bn })));
      setSavedCount(added);
      setSaved("done");
    } catch (e) {
      setError(e instanceof Error ? e.message : "যোগ করা গেল না");
      setSaved("idle");
    }
  }

  return (
    <div className="card animate-pop space-y-4 border-violet/30">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="text-lg font-semibold">✨ AI শিক্ষকের সংশোধন</h2>
        <span className="chip bg-violet-soft text-violet">
          {r.level} → {r.target}
        </span>
      </div>
      {r.praise ? <p className="bn rounded-xl bg-good-soft p-3 text-good">👏 {r.praise}</p> : null}
      {r.evidence ? (
        <p className="bn text-sm text-muted">
          🧩 এই লেখা থেকে {r.evidence.toLocaleString("bn-BD")}টা প্রমাণ আপনার{" "}
          <Link href="/skills" className="text-brand underline">
            grammar দক্ষতার মানচিত্রে
          </Link>{" "}
          যোগ হলো।
        </p>
      ) : null}

      {r.mistakes.length ? (
        <div>
          <h3 className="font-semibold">১. ভুলগুলো ({r.mistakes.length.toLocaleString("bn-BD")}টা)</h3>
          <ul className="mt-2 space-y-2">
            {r.mistakes.map((m, i) => (
              <li key={i} className="rounded-xl bg-paper p-3">
                <p>
                  <s className="text-bad">{m.from}</s> → <b className="text-good">{m.to}</b>
                </p>
                {m.why ? <p className="bn text-sm text-muted">{m.why}</p> : null}
              </li>
            ))}
          </ul>
        </div>
      ) : (
        <p className="font-semibold text-good">✓ কোনো ব্যাকরণের ভুল নেই!</p>
      )}

      <div>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-semibold">২. ঠিক করা লেখা</h3>
          <SpeakButton text={r.corrected} label="শুনুন" />
        </div>
        <p className="mt-2 whitespace-pre-wrap rounded-xl border border-line p-3 leading-relaxed">{r.corrected}</p>
      </div>

      {r.upgraded ? (
        <div>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-semibold">৩. এক ধাপ উপরে ({r.target}): এভাবেও লেখা যায়</h3>
            <SpeakButton text={r.upgraded} label="শুনুন" />
          </div>
          <p className="mt-2 whitespace-pre-wrap rounded-xl bg-violet-soft p-3 leading-relaxed">{r.upgraded}</p>
          {r.changes.length ? (
            <ul className="mt-2 space-y-1.5 text-sm">
              {r.changes.map((c, i) => (
                <li key={i}>
                  <span className="text-muted">{c.from}</span> → <b>{c.to}</b>
                  {c.why ? <span className="bn text-muted"> · {c.why}</span> : null}
                </li>
              ))}
            </ul>
          ) : null}
          <button type="button" className="btn-ghost mt-3 text-sm" onClick={() => onUse(r.upgraded)}>
            ✍️ উন্নত লেখাটা খসড়ায় বসান (তারপর নিজের মতো বদলে সেভ করুন)
          </button>
        </div>
      ) : null}

      {r.newWords.length ? (
        <div>
          <h3 className="font-semibold">৪. নতুন শব্দ</h3>
          <ul className="mt-2 grid gap-2 sm:grid-cols-2">
            {r.newWords.map((w) => (
              <li key={w.en} className="rounded-xl bg-paper p-3">
                <p className="flex items-center gap-2">
                  <b>{w.en}</b>
                  <SpeakButton text={w.en} />
                </p>
                <p className="bn text-sm">{w.bn}</p>
                {w.why ? <p className="bn text-xs text-muted">{w.why}</p> : null}
              </li>
            ))}
          </ul>
          <div className="mt-3 flex flex-wrap items-center gap-3">
            <button type="button" className="btn-primary" disabled={saved !== "idle"} onClick={() => void keepWords()}>
              {saved === "done" ? "✓ যোগ হয়েছে" : saved === "busy" ? "যোগ হচ্ছে…" : "📚 শব্দগুলো রিভিশনে যোগ করুন"}
            </button>
            {saved === "done" ? (
              <span className="bn text-sm text-good">
                {savedCount ? `${savedCount.toLocaleString("bn-BD")}টা নতুন শব্দ রিভিশন ডেকে গেল।` : "সব শব্দ আগে থেকেই ডেকে আছে।"}{" "}
                <Link href="/review" className="font-semibold underline">
                  রিভিশন →
                </Link>
              </span>
            ) : null}
            {error ? <span className="text-sm text-bad">{error}</span> : null}
          </div>
        </div>
      ) : null}
    </div>
  );
}
