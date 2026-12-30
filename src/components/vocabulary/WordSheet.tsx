"use client";

import { useEffect, useRef, useState } from "react";
import { checkWordSentence, explainWord } from "@/lib/api";
import { bnNum as bn } from "@/lib/bn";
import type { VocabWord, WordNote } from "@/lib/types";
import { Bar } from "../Bar";
import { Icon } from "../Icon";
import { OpenAnswer } from "../OpenAnswer";
import { SpeakButton } from "../SpeakButton";
import { FLAG, type Vocab } from "./Vocabulary";
import { MarkButtons, sayOf } from "./WordList";

const POS_BN: Record<string, string> = { n: "noun", v: "verb", adj: "adjective", adv: "adverb", prep: "preposition", conj: "conjunction", pron: "pronoun", phr: "phrase" };

/** Everything about one word: meaning, marks, the AI's explanation and the learner's own sentence. */
export function WordSheet({ word, vocab, onClose }: { word: VocabWord; vocab: Vocab; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const [note, setNote] = useState<WordNote | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const topic = vocab.list.topics.find((t) => t.id === word.topic);
  const recall = vocab.stateOf(word.en)?.[1];

  useEffect(() => {
    ref.current?.showModal();
  }, []);

  async function explain() {
    if (!vocab.learnerId) return;
    setBusy(true);
    setError(null);
    try {
      setNote(await explainWord(vocab.learnerId, word.en));
    } catch (e) {
      setError(e instanceof Error ? e.message : "আনা যায়নি");
    } finally {
      setBusy(false);
    }
  }

  return (
    <dialog
      ref={ref}
      data-l={FLAG[word.level]}
      onClose={onClose}
      onClick={(e) => e.target === ref.current && ref.current?.close()}
      aria-label={word.en}
      className="m-auto max-h-[88vh] w-[min(40rem,94vw)] animate-rise overflow-y-auto rounded-2xl border-[1.5px] border-edge p-0 backdrop:bg-ink/50"
    >
      <div className="border-b-[1.5px] border-line bg-flag px-6 pt-4 pb-5">
        <div className="flex items-center justify-between gap-3">
          <p className="text-sm font-bold">
            {[vocab.list.levels[word.level].code, word.pos ? POS_BN[word.pos] : null, topic?.titleBn].filter(Boolean).join(", ")}
          </p>
          <button type="button" onClick={() => ref.current?.close()} aria-label="বন্ধ করুন" className="-m-2 rounded-lg p-2 hover:bg-white/50">
            <Icon name="close" />
          </button>
        </div>
        <h2 className="mt-1 flex flex-wrap items-center gap-1 text-4xl">
          {word.en}
          <SpeakButton text={sayOf(word.en)} />
          <SpeakButton text={sayOf(word.en)} slow />
        </h2>
        {word.past ? <p>অতীতে: {word.past}</p> : null}
        <p className="text-2xl font-bold">{word.bn}</p>
        {word.example ? (
          <p className="mt-2 text-lg">
            {word.example} <SpeakButton text={word.example} className="align-middle" />
          </p>
        ) : null}
      </div>

      <div className="space-y-7 p-6">
        <div className="flex items-center justify-between gap-5">
          <div className="min-w-0 flex-1">
            {typeof recall === "number" ? (
              <>
                <p className="flex justify-between text-sm">
                  এখন মনে থাকার সম্ভাবনা <b>{bn(recall)}%</b>
                </p>
                <Bar value={recall / 100} label="মনে থাকার সম্ভাবনা" fill="bg-flag" className="mt-1 h-3" />
              </>
            ) : (
              <p className="text-sm text-muted">“পড়েছি” দিলে শব্দটা কাল থেকে রিভিশনে আসবে।</p>
            )}
          </div>
          <MarkButtons word={word} vocab={vocab} />
        </div>

        {!vocab.learnerId ? null : note ? (
          <Note note={note} />
        ) : (
          <div>
            <button type="button" onClick={() => void explain()} disabled={busy} className="btn-ghost w-full">
              <Icon name="bulb" />
              {busy ? "লিখছে…" : "কোথায় কীভাবে বসে, বাংলায় বুঝি"}
            </button>
            {error ? (
              <p role="alert" className="mt-2 text-sm text-bad">
                {error}
              </p>
            ) : null}
          </div>
        )}
        {vocab.learnerId ? <SentenceCoach en={word.en} /> : null}
      </div>
    </dialog>
  );
}

function Note({ note }: { note: WordNote }) {
  const pairs = (title: string, list: { en: string; bn: string }[]) =>
    list.length ? (
      <div>
        <h3 className="font-bold">{title}</h3>
        <ul className="mt-1 border-t-[1.5px] border-line">
          {list.map((p) => (
            <li key={p.en} className="flex flex-wrap justify-between gap-x-4 border-b-[1.5px] border-line py-1">
              <b>{p.en}</b>
              <span className="text-muted">{p.bn}</span>
            </li>
          ))}
        </ul>
      </div>
    ) : null;
  return (
    <section aria-label="AI-এর ব্যাখ্যা" className="animate-rise space-y-5">
      <p className="text-lg">{note.when}</p>
      <ul className="space-y-2">
        {note.examples.map((x) => (
          <li key={x.en} className="flex items-start gap-1">
            <SpeakButton text={x.en} className="-ml-2" />
            <span className="leading-snug">
              <b>{x.en}</b>
              <span className="block text-muted">{x.bn}</span>
            </span>
          </li>
        ))}
      </ul>
      {pairs("যাদের সাথে বসে", note.partners)}
      {pairs("একই পরিবারের শব্দ", note.family)}
      {note.trick ? (
        <p className="flex gap-2">
          <Icon name="bulb" className="mt-1 text-deep" />
          {note.trick}
        </p>
      ) : null}
      <p className="text-sm text-muted">ব্যাখ্যাটা AI-এর লেখা, ভুল থাকতে পারে।</p>
    </section>
  );
}

/** The learner writes a sentence with the word; the AI says whether it is used rightly. */
export function SentenceCoach({ en }: { en: string }) {
  return (
    <OpenAnswer
      label={`${en} দিয়ে একটা বাক্য`}
      start="নিজের জীবনের কথা লিখুন"
      head={
        <p>
          <b className="text-lg">{en}</b> দিয়ে নিজের একটা বাক্য
        </p>
      }
      check={async (text, userId) => {
        const r = await checkWordSentence(userId, en, text);
        const ok = r.usedRight && r.correct;
        return { ok, verdict: ok ? "ঠিক হয়েছে" : r.usedRight ? "শব্দটা ঠিক বসেছে, বাক্যটা একটু ঠিক করুন" : "আরেকবার চেষ্টা করুন", corrected: r.corrected, tip: r.tipBn };
      }}
    />
  );
}
