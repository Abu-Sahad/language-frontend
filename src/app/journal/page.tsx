"use client";

import { useEffect, useState } from "react";
import { useLevels } from "@/components/CourseProvider";
import { Icon } from "@/components/Icon";
import { useLearner } from "@/components/LearnerProvider";
import { NeedProfile } from "@/components/NeedProfile";
import { PageHeader } from "@/components/PageHeader";
import { SpeakButton } from "@/components/SpeakButton";
import { WritePad } from "@/components/Writing";
import { deleteJournal, getJournal, getPrompts } from "@/lib/api";
import { bnNum as bn } from "@/lib/bn";
import type { JournalEntry, User, WritingPrompt } from "@/lib/types";

export default function JournalPage() {
  const { user, loading } = useLearner();
  return (
    <>
      <PageHeader
        path="/journal"
        title="ইংরেজি ডায়েরি"
        intro="রোজ তিন থেকে পাঁচ লাইন লিখুন। “ভুল দেখিয়ে দিন” চাপলে AI ভুল ধরে কারণটা বাংলায় বলে, তারপর একই কথা এক ধাপ ভালো ইংরেজিতে দেখায়।"
      />
      {loading ? (
        <div className="h-96 animate-pulse rounded-2xl bg-paper" aria-busy="true" />
      ) : user ? (
        <Journal key={user.id} user={user} />
      ) : (
        <NeedProfile why="ডায়েরির লেখা আপনার নামেই জমা থাকে, পরে পড়ে নিজের উন্নতি দেখতে পাবেন।" />
      )}
    </>
  );
}

/** The chapter's own writing task; once written, the latest task up to this chapter that is still open. */
function pickPrompt(prompts: WritingPrompt[], entries: JournalEntry[], { chapter, write }: User["path"]) {
  const written = new Set(entries.map((e) => e.prompt));
  const task = prompts.find((p) => p.bn === write);
  if (task && !written.has(task.en)) return task;
  return prompts.findLast((p) => p.chapter <= (chapter ?? Infinity) && !written.has(p.en)) ?? task ?? prompts[0];
}

const REMEMBER = [
  "প্রতিটা বাক্য বড় হাতের অক্ষরে শুরু, শেষে দাঁড়ি (.)।",
  "“আমি” মানে I, সবসময় বড় হাতের।",
  "ছোট বাক্য লিখুন: কে, কী করে, কাকে বা কোথায়।",
  "এই অধ্যায়ের নতুন শব্দ অন্তত দুটো বসান।",
  "লেখা শেষে জোরে পড়ুন। কানে খটকা লাগলে সেখানেই ভুল।",
];

function Journal({ user }: { user: User }) {
  const titles = new Map(
    useLevels()
      .flatMap((l) => l.chapters)
      .map((c) => [c.n, c.titleBn])
  );
  const [prompts, setPrompts] = useState<WritingPrompt[]>([]);
  const [prompt, setPrompt] = useState<WritingPrompt | null>(null);
  const [entries, setEntries] = useState<JournalEntry[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let live = true;
    Promise.all([getPrompts(), getJournal(user.id)]).then(
      ([p, j]) => {
        if (!live) return;
        setPrompts(p);
        setPrompt(pickPrompt(p, j.entries, user.path));
        setEntries(j.entries);
      },
      (e: unknown) => live && setError(e instanceof Error ? e.message : "লোড হয়নি")
    );
    return () => {
      live = false;
    };
    // Load once per learner.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user.id]);

  return (
    <>
      <div className="grid gap-x-12 gap-y-8 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <section aria-label="আজকের লেখা" className="min-w-0">
          <label htmlFor="topic" className="font-bold">
            কী নিয়ে লিখবেন
          </label>
          <select id="topic" value={prompt ? prompts.indexOf(prompt) : 0} onChange={(e) => setPrompt(prompts[Number(e.target.value)])} className="field mt-1.5">
            {[...new Set(prompts.map((p) => p.chapter))].map((n) => (
              <optgroup key={n} label={`অধ্যায় ${bn(n)}${titles.has(n) ? `: ${titles.get(n)}` : ""}${n === user.path.chapter ? " (এখন)" : ""}`}>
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
          {prompt ? <p className="mt-2.5 mb-4 text-lg">{prompt.bn}</p> : <div className="h-14" />}
          <WritePad prompt={prompt?.en ?? ""} draftKey="journal.draft" rows={8} placeholder="My name is Rahim. I am from Dhaka." onSaved={(e) => setEntries((list) => [e, ...(list ?? [])])} />
          {error ? <p className="mt-3 text-bad">{error}</p> : null}
        </section>
        <aside className="self-start rounded-2xl bg-soft p-5">
          <h2 className="text-lg">লেখার সময় মনে রাখুন</h2>
          <ul className="mt-2 space-y-2">
            {REMEMBER.map((r) => (
              <li key={r}>{r}</li>
            ))}
          </ul>
        </aside>
      </div>

      <section className="mt-12" aria-labelledby="earlier">
        <h2 id="earlier" className="text-2xl">
          আগের লেখা
        </h2>
        {!entries ? (
          error ? null : <div className="mt-3 h-24 animate-pulse rounded-2xl bg-paper" />
        ) : entries.length ? (
          <ul className="mt-3 border-t-[1.5px] border-line">
            {entries.map((e) => (
              <Entry
                key={e.id}
                e={e}
                onDelete={async () => {
                  await deleteJournal(user.id, e.id);
                  setEntries((list) => list?.filter((x) => x.id !== e.id) ?? null);
                }}
              />
            ))}
          </ul>
        ) : (
          <p className="mt-1 text-muted">এখনো কিছু লেখেননি। প্রথমটা আজই হোক, তিন লাইন হলেও।</p>
        )}
      </section>
    </>
  );
}

function Entry({ e, onDelete }: { e: JournalEntry; onDelete: () => Promise<void> }) {
  /** Deleting asks once more: what was written can't be brought back. */
  const [asked, setAsked] = useState(false);
  const [failed, setFailed] = useState(false);
  return (
    <li className="grid gap-x-8 gap-y-1 border-b-[1.5px] border-line py-4 last:border-transparent sm:grid-cols-[9rem_minmax(0,1fr)]">
      <p className="text-sm text-muted">
        <b className="block text-base text-ink">{new Date(e.createdAt).toLocaleDateString("bn-BD", { day: "numeric", month: "long" })}</b>
        {bn(e.words)} শব্দ
      </p>
      <div>
        {e.prompt ? <p className="font-bold text-deep">{e.prompt}</p> : null}
        <p className="text-lg leading-relaxed whitespace-pre-wrap">{e.text}</p>
        <div className="mt-1 -ml-2 flex items-center gap-2 text-sm">
          <SpeakButton text={e.text} />
          {asked ? (
            <span className="flex flex-wrap items-center gap-3" role="alert">
              {failed ? "মোছা যায়নি।" : "মুছলে আর ফেরত আসবে না।"}
              <button type="button" className="font-bold text-bad underline underline-offset-4" onClick={() => onDelete().catch(() => setFailed(true))}>
                মুছে ফেলুন
              </button>
              <button type="button" className="font-bold underline underline-offset-4" onClick={() => setAsked(false)}>
                থাক
              </button>
            </span>
          ) : (
            <button type="button" className="grid size-9 place-items-center rounded-lg text-muted hover:bg-paper hover:text-bad" aria-label="এই লেখাটা মুছুন" onClick={() => setAsked(true)}>
              <Icon name="trash" />
            </button>
          )}
        </div>
      </div>
    </li>
  );
}
