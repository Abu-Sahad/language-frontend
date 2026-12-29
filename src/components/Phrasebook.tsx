"use client";

import { useState } from "react";
import { markDone } from "@/lib/api";
import type { PhraseGroup } from "@/lib/types";
import { Flashcards } from "./Flashcards";
import { useLearner } from "./LearnerProvider";
import { MarkDoneButton } from "./LessonQuiz";
import { NextStepAfter } from "./NextStepAfter";
import { SpeakButton, speakSequence, stopSpeaking } from "./SpeakButton";

/** Searchable phrase list with a category filter and "play all". */
export function Phrasebook({ groups }: { groups: PhraseGroup[] }) {
  const [query, setQuery] = useState("");
  const [group, setGroup] = useState<string>("all");
  const [playing, setPlaying] = useState<string | null>(null);

  const q = query.trim().toLowerCase();
  const shown = groups
    .filter((g) => group === "all" || g.id === group)
    .map((g) => ({ ...g, phrases: g.phrases.filter(([en, bn]) => !q || en.toLowerCase().includes(q) || bn.includes(query.trim())) }))
    .filter((g) => g.phrases.length > 0);

  function playAll(g: PhraseGroup) {
    if (playing === g.id) {
      stopSpeaking();
      setPlaying(null);
      return;
    }
    setPlaying(g.id);
    speakSequence(
      g.phrases.map(([en]) => ({ text: en })),
      undefined,
      () => setPlaying(null)
    );
  }

  return (
    <div className="space-y-5">
      <div className="card space-y-3">
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="খুঁজুন: price, ডাক্তার, ticket, ধন্যবাদ…"
          aria-label="বাক্য খুঁজুন"
          className="w-full rounded-xl border border-line px-4 py-2.5 text-base outline-none focus:border-brand"
        />
        <div className="flex flex-wrap gap-1.5" role="tablist" aria-label="বিষয়">
          {[{ id: "all", icon: "🗂️", titleBn: "সব" }, ...groups].map((g) => (
            <button
              key={g.id}
              type="button"
              role="tab"
              aria-selected={group === g.id}
              onClick={() => setGroup(g.id)}
              className={`shrink-0 rounded-full border px-3 py-1.5 text-sm font-medium ${
                group === g.id ? "border-brand bg-brand text-white" : "border-line bg-white text-muted hover:text-ink"
              }`}
            >
              <span aria-hidden>{g.icon}</span> {g.titleBn}
            </button>
          ))}
        </div>
      </div>

      {shown.length === 0 ? <p className="card bn text-muted">কিছু পাওয়া যায়নি। অন্য শব্দ লিখে দেখুন।</p> : null}

      <div className="grid gap-5 lg:grid-cols-2">
        {shown.map((g) => (
          <section key={g.id} className="card" aria-labelledby={`pg-${g.id}`}>
            <div className="flex items-center justify-between gap-2">
              <h2 id={`pg-${g.id}`} className="scroll-mt-24 text-lg font-semibold">
                <span aria-hidden>{g.icon}</span> {g.title} <span className="bn font-normal text-muted">· {g.titleBn}</span>
              </h2>
              <button type="button" className="btn-ghost shrink-0 px-3 py-1 text-sm" onClick={() => playAll(g)}>
                {playing === g.id ? "⏹ থামান" : "▶ সব শুনুন"}
              </button>
            </div>
            <ul className="mt-3 divide-y divide-line">
              {g.phrases.map(([en, bn]) => (
                <li key={en} className="flex items-center justify-between gap-3 py-2">
                  <span>
                    <span className="block font-semibold">{en}</span>
                    <span className="bn text-sm text-muted">{bn}</span>
                  </span>
                  <span className="flex shrink-0">
                    <SpeakButton text={en} />
                    <SpeakButton text={en} slow />
                  </span>
                </li>
              ))}
            </ul>
            {q ? null : <Practice group={g} />}
          </section>
        ))}
      </div>
    </div>
  );
}

/** The group's phrases said from memory; going through all the cards finishes the group. */
function Practice({ group }: { group: PhraseGroup }) {
  const { user, learnerId, refresh } = useLearner();
  const [open, setOpen] = useState(false);
  const [finished, setFinished] = useState(false);
  const done = !!user?.done.phrases.includes(group.id);

  function finish() {
    setFinished(true);
    if (learnerId && !done) void markDone(learnerId, "phrases", group.id).then(refresh, () => setFinished(false));
  }

  return (
    <div className="mt-3 space-y-3 border-t border-line pt-3">
      <div className="flex flex-wrap items-center gap-2">
        <button type="button" className="btn-ghost px-3 py-1.5 text-sm" onClick={() => setOpen((o) => !o)} aria-expanded={open}>
          {open ? "কার্ড বন্ধ করুন" : "🧠 বাংলা দেখে বলুন"}
        </button>
        <MarkDoneButton kind="phrases" slug={group.id} label="মুখস্থ হয়েছে ✓" />
        {finished ? <NextStepAfter kind="phrases" slug={group.id} /> : null}
      </div>
      {open ? <Flashcards words={group.phrases.map(([en, bn]) => ({ en, bn }))} title={group.titleBn} onFinish={finish} /> : null}
    </div>
  );
}
