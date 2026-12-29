"use client";

import { useEffect, useRef, useState } from "react";
import { checkWordSentence, explainWord } from "@/lib/api";
import { bnNum } from "@/lib/bn";
import type { VocabWord, WordNote, WordUseCheck } from "@/lib/types";
import { SpeakButton } from "../SpeakButton";
import type { Vocab } from "./Vocabulary";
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
      onClose={onClose}
      onClick={(e) => e.target === ref.current && ref.current?.close()}
      aria-label={word.en}
      className="animate-rise m-auto max-h-[88vh] w-[min(40rem,94vw)] overflow-y-auto rounded-3xl p-0 backdrop:bg-ink/45 backdrop:backdrop-blur-[2px]"
    >
      <div className="bg-gradient-to-br from-teal to-[#0b6f66] p-6 text-white">
        <div className="flex items-start justify-between gap-3">
          <p className="text-sm text-white/85">
            {vocab.list.levels[word.level].code}
            {word.pos ? ` · ${POS_BN[word.pos]}` : ""}
            {topic ? ` · ${topic.titleBn}` : ""}
          </p>
          <button type="button" onClick={() => ref.current?.close()} aria-label="বন্ধ করুন" className="-mt-1 -mr-1 rounded-lg px-2 py-1 hover:bg-white/15">
            ✕
          </button>
        </div>
        <h2 className="mt-1 flex flex-wrap items-center gap-1 text-3xl font-bold">
          {word.en}
          <SpeakButton text={sayOf(word.en)} className="!text-white hover:!bg-white/15" />
          <SpeakButton text={sayOf(word.en)} slow className="!text-white hover:!bg-white/15" />
        </h2>
        {word.past ? <p className="text-white/85">past: {word.past}</p> : null}
        <p className="bn mt-1 text-xl font-semibold">{word.bn}</p>
        {word.example ? (
          <p className="mt-2 text-white/90">
            “{word.example}”
            <SpeakButton text={word.example} className="align-middle !text-white hover:!bg-white/15" />
          </p>
        ) : null}
      </div>

      <div className="space-y-5 p-6">
        <MarkButtons word={word} vocab={vocab} />
        {typeof recall === "number" ? (
          <div>
            <p className="flex justify-between text-sm">
              <span className="text-muted">🧠 এখন মনে থাকার সম্ভাবনা</span>
              <b>{bnNum(recall)}%</b>
            </p>
            <div className="mt-1 h-2 overflow-hidden rounded-full bg-paper">
              <div className="grow-x h-full rounded-full bg-teal" style={{ width: `${recall}%` }} />
            </div>
          </div>
        ) : null}

        {!vocab.learnerId ? null : note ? (
          <Note note={note} />
        ) : (
          <div>
            <button type="button" onClick={() => void explain()} disabled={busy} className="btn-ghost w-full">
              ✨ {busy ? "AI ভাবছে…" : "AI দিয়ে বাংলায় বুঝুন"}
            </button>
            {error ? (
              <p role="alert" className="mt-2 text-sm text-bad">
                {error}
              </p>
            ) : null}
          </div>
        )}
        {vocab.learnerId ? <SentenceCoach en={word.en} learnerId={vocab.learnerId} /> : null}
      </div>
    </dialog>
  );
}

function Note({ note }: { note: WordNote }) {
  const pairs = (title: string, list: { en: string; bn: string }[]) =>
    list.length ? (
      <div className="animate-rise">
        <h3 className="font-bold">{title}</h3>
        <ul className="mt-1.5 flex flex-wrap gap-2">
          {list.map((p) => (
            <li key={p.en} className="rounded-xl bg-paper px-3 py-1.5 text-sm">
              <b>{p.en}</b> <span className="bn text-muted">{p.bn}</span>
            </li>
          ))}
        </ul>
      </div>
    ) : null;
  return (
    <section aria-label="AI-এর ব্যাখ্যা" className="space-y-4">
      <p className="bn animate-rise rounded-xl bg-violet-soft p-4">{note.when}</p>
      <ul className="space-y-2">
        {note.examples.map((x, i) => (
          <li key={x.en} className="animate-rise border-l-3 border-teal pl-3" style={{ animationDelay: `${i * 80}ms` }}>
            <p className="font-medium">
              {x.en}
              <SpeakButton text={x.en} className="align-middle" />
            </p>
            <p className="bn text-sm text-muted">{x.bn}</p>
          </li>
        ))}
      </ul>
      {pairs("🔗 যাদের সাথে বসে", note.partners)}
      {pairs("👨‍👩‍👧 একই পরিবারের শব্দ", note.family)}
      {note.trick ? <p className="bn rounded-xl bg-warn-soft p-4 text-warn">🖼️ মনে ছবি আঁকুন: {note.trick}</p> : null}
      <p className="text-xs text-muted">এই ব্যাখ্যা AI-এর লেখা, ভুল থাকতে পারে।</p>
    </section>
  );
}

/** The learner writes a sentence with the word; the AI says whether it is used rightly. */
export function SentenceCoach({ en, learnerId }: { en: string; learnerId: string }) {
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [check, setCheck] = useState<WordUseCheck | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function send(e: React.FormEvent) {
    e.preventDefault();
    if (!text.trim() || busy) return;
    setBusy(true);
    setError(null);
    setCheck(null);
    try {
      setCheck(await checkWordSentence(learnerId, en, text));
    } catch (err) {
      setError(err instanceof Error ? err.message : "যাচাই করা যায়নি");
    } finally {
      setBusy(false);
    }
  }

  const good = check?.usedRight && check.correct;
  return (
    <form onSubmit={(e) => void send(e)}>
      <label className="block">
        <span className="font-bold">
          ✍️ <span className="text-teal">{en}</span> দিয়ে নিজের একটা বাক্য লিখুন
        </span>
        <textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          rows={2}
          maxLength={300}
          lang="en"
          placeholder="নিজের জীবনের কথা লিখলে শব্দটা বেশি মনে থাকে…"
          className="mt-2 w-full rounded-xl border border-line px-4 py-3"
        />
      </label>
      <button type="submit" disabled={busy || !text.trim()} className="btn-primary mt-2">
        {busy ? "দেখছি…" : "যাচাই করুন"}
      </button>
      {error ? (
        <p role="alert" className="mt-2 text-sm text-bad">
          {error}
        </p>
      ) : null}
      {check ? (
        <div role="status" className={`animate-rise mt-3 rounded-xl p-4 ${good ? "bg-good-soft" : "bg-warn-soft"}`}>
          <p className="bn font-semibold">
            {good ? "✓ " : ""}
            {check.tipBn}
          </p>
          {!check.correct && check.corrected !== text.trim() ? (
            <p className="mt-1">
              ঠিক করে: <b>{check.corrected}</b>
              <SpeakButton text={check.corrected} className="align-middle" />
            </p>
          ) : null}
          {check.xp ? <p className="mt-1 text-sm font-semibold text-good">+{bnNum(check.xp)} XP</p> : null}
        </div>
      ) : null}
    </form>
  );
}
