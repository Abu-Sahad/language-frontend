"use client";

import { useState } from "react";
import { markDone } from "@/lib/api";
import type { PhraseGroup } from "@/lib/types";
import { PlayButton } from "./Controls";
import { MarkDoneButton } from "./Done";
import { Flashcards } from "./Flashcards";
import { Icon } from "./Icon";
import { useLearner } from "./LearnerProvider";
import { Examples } from "./lesson/GrammarLesson";
import { speakSequence, stopSpeaking } from "./SpeakButton";

/** Ready sentences by place: a list of the places, one of them open, and a line to search them all. */
export function Phrasebook({ groups }: { groups: PhraseGroup[] }) {
  const { user } = useLearner();
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(groups[0]?.id ?? "");
  const q = query.trim().toLowerCase();
  const found = q ? groups.map((g) => ({ ...g, phrases: g.phrases.filter(([en, bn]) => en.toLowerCase().includes(q) || bn.includes(query.trim())) })).filter((g) => g.phrases.length) : [];
  const group = groups.find((g) => g.id === open) ?? groups[0];

  return (
    <div>
      <label className="relative block max-w-md">
        <span className="sr-only">বাক্য খুঁজুন</span>
        <Icon name="search" className="pointer-events-none absolute top-1/2 left-3.5 size-5 -translate-y-1/2" />
        <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="খুঁজুন: price, ডাক্তার, ticket…" className="field pl-11" />
      </label>

      {q ? (
        <div className="mt-8 max-w-3xl space-y-8">
          {!found.length ? <p className="text-lg">কিছু পাওয়া যায়নি। অন্য শব্দ লিখে দেখুন।</p> : null}
          {found.map((g) => (
            <section key={g.id}>
              <h2 className="mb-2 text-xl">{g.titleBn}</h2>
              <Examples rows={g.phrases} />
            </section>
          ))}
        </div>
      ) : (
        <div className="mt-6 grid items-start gap-x-10 gap-y-6 lg:grid-cols-[15rem_minmax(0,1fr)]">
          <label className="lg:hidden">
            <span className="mb-1 block text-sm font-bold">কোথায় বলবেন</span>
            <select value={group.id} onChange={(e) => setOpen(e.target.value)} className="field">
              {groups.map((g) => (
                <option key={g.id} value={g.id}>
                  {g.titleBn}
                </option>
              ))}
            </select>
          </label>
          <ul className="hidden border-t-[1.5px] border-line lg:block" aria-label="কোথায় বলবেন">
            {groups.map((g) => (
              <li key={g.id} className="border-b-[1.5px] border-line">
                <button
                  type="button"
                  aria-current={g.id === group.id ? "true" : undefined}
                  onClick={() => setOpen(g.id)}
                  className={`flex w-full items-center justify-between gap-2 px-2.5 pt-1.5 pb-2 text-left leading-snug transition-colors ${g.id === group.id ? "bg-flag font-bold" : "hover:bg-soft"}`}
                >
                  {g.titleBn}
                  {user?.done.phrases?.includes(g.id) ? <Icon name="check" className="size-4" /> : null}
                </button>
              </li>
            ))}
          </ul>
          <Group key={group.id} g={group} />
        </div>
      )}
    </div>
  );
}

/** The sentences of one place; going through all the cards finishes it. */
function Group({ g }: { g: PhraseGroup }) {
  const { user, learnerId, refresh } = useLearner();
  const [playing, setPlaying] = useState(false);
  const [cards, setCards] = useState(false);

  function toggle() {
    if (playing) {
      stopSpeaking();
      setPlaying(false);
      return;
    }
    setPlaying(true);
    speakSequence(
      g.phrases.map(([en]) => ({ text: en })),
      undefined,
      () => setPlaying(false)
    );
  }

  return (
    <section aria-labelledby="group-title">
      <h2 id="group-title" className="text-2xl">
        {g.titleBn}
      </h2>
      <p className="text-muted">{g.title}</p>
      <div className="mt-3 mb-5 flex flex-wrap items-center gap-2">
        <PlayButton playing={playing} onClick={toggle}>
          সব শুনুন
        </PlayButton>
        <button type="button" className="btn-ghost" aria-expanded={cards} onClick={() => setCards(!cards)}>
          <Icon name="cards" />
          {cards ? "তালিকা দেখুন" : "বাংলা দেখে মনে করুন"}
        </button>
        <MarkDoneButton kind="phrases" slug={g.id} label="মুখস্থ হয়েছে" />
      </div>
      {cards ? (
        <div className="max-w-xl">
          <Flashcards
            words={g.phrases.map(([en, bn]) => ({ en, bn }))}
            title="বাংলা দেখে বলুন"
            onFinish={() => {
              if (learnerId && !user?.done.phrases?.includes(g.id)) void markDone(learnerId, "phrases", g.id).then(refresh, () => {});
            }}
          />
        </div>
      ) : (
        <Examples rows={g.phrases} />
      )}
    </section>
  );
}
