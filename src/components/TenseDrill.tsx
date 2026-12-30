"use client";

import { useState } from "react";
import { checkTense, logPractice } from "@/lib/api";
import { bnNum as bn } from "@/lib/bn";
import { celebrate } from "@/lib/celebrate";
import { judgeTense, type TenseJudge } from "@/lib/tenseCheck";
import type { TenseDrill as Drill, TenseInfo, TenseItem } from "@/lib/types";
import { useStoredState } from "@/lib/useStoredState";
import { Icon } from "./Icon";
import { useLearner } from "./LearnerProvider";
import { OpenAnswer } from "./OpenAnswer";
import { AnswerLine, Sheet, Verdict } from "./Sheet";
import { SpeakButton, speak } from "./SpeakButton";

// Tense practice the learner does themselves: every answer is said (mic) or
// typed, never just read. Four parts: Bangla with a time word → English;
// make it negative / a question; one sentence through every tense learned so
// far; and a true sentence about their own life (AI checks).

type Part = "say" | "forms" | "ladder" | "open";
type Saved = Partial<Record<Part | "xp", number>>;
const isSaved = (v: unknown): v is Saved =>
  typeof v === "object" && v !== null && !Array.isArray(v) && Object.values(v).every((x) => typeof x === "number");
const NONE: Saved = {};

export function TenseDrill({ day, drill }: { day: number; drill: Drill }) {
  const { user, refresh } = useLearner();
  const [saved, setSaved] = useStoredState<Saved>(`tense.${day}`, NONE, isSaved);
  const parts: { id: Part; label: string; count: number }[] = [
    { id: "say" as const, label: "বাংলা থেকে বলুন", count: drill.say.length },
    { id: "forms" as const, label: "না আর প্রশ্ন", count: drill.forms.length },
    { id: "ladder" as const, label: "সময় বদলান", count: drill.ladder?.steps.length ?? 0 },
    { id: "open" as const, label: "নিজের কথা", count: drill.open.length },
  ].filter((p) => p.count > 0);
  const [part, setPart] = useState<Part>(parts[0].id);
  const focus = drill.known.filter((t) => drill.focus.includes(t.id));

  function finish(p: Part, score: number) {
    const next = { ...saved, [p]: Math.max(saved[p] ?? 0, score) };
    const required = parts.filter((x) => x.id !== "open").map((x) => x.id);
    const allDone = required.every((x) => next[x] !== undefined);
    if (allDone && !saved.xp && user) {
      next.xp = 1;
      celebrate();
      void logPractice(user.id, "sentence").then(refresh, () => {});
    }
    setSaved(next);
    const i = parts.findIndex((x) => x.id === p);
    if (parts[i + 1]) setPart(parts[i + 1].id);
  }

  return (
    <div className="space-y-6">
      {focus.map((t) => (
        <div key={t.id}>
          <h3 className="text-lg">
            {t.name} <span className="ml-1 font-normal text-muted">{t.nameBn}</span>
          </h3>
          <p className="mt-1">
            <b>{t.formula}</b>। {t.useBn}
          </p>
          <p className="text-muted">
            না বলতে {t.negBn}, প্রশ্ন করতে {t.qBn}।
          </p>
        </div>
      ))}
      <TenseMap known={drill.known} upcoming={drill.upcoming} focus={drill.focus} />

      <div>
        <div role="tablist" aria-label="অংশ" className="no-scrollbar flex gap-1.5 overflow-x-auto pb-1">
          {parts.map((p) => (
            <button
              key={p.id}
              type="button"
              role="tab"
              aria-selected={part === p.id}
              onClick={() => setPart(p.id)}
              className={`flex shrink-0 items-center gap-1.5 rounded-lg border-[1.5px] border-edge px-3 pt-1 pb-1.5 text-sm font-bold transition-colors ${part === p.id ? "bg-ink text-white" : "bg-white hover:bg-soft"}`}
            >
              {p.label}
              {saved[p.id] !== undefined ? <Icon name="check" className="size-4" /> : null}
            </button>
          ))}
        </div>
        <div className="mt-4">
          {part === "say" ? (
            <Steps
              key="say"
              items={drill.say}
              intro="বাংলা বাক্যটা ইংরেজিতে বলুন বা লিখুন। রোজ, এখন, গতকাল: সময়ের শব্দটা দেখেই বোঝা যায় কোন tense লাগবে।"
              prompt={(it) => (
                <>
                  <p className="text-2xl leading-snug font-bold">{it.prompt}</p>
                  {it.hint ? <p className="mt-1 text-sm text-muted">{it.hint}</p> : null}
                </>
              )}
              onFinish={(s) => finish("say", s)}
            />
          ) : null}
          {part === "forms" ? (
            <Steps
              key="forms"
              items={drill.forms}
              intro="বাক্যটা বদলে বলুন, কখনো না বলে, কখনো প্রশ্ন করে।"
              prompt={(it) => (
                <>
                  <span className="flag">{it.task}</span>
                  <p className="mt-1.5 flex items-start gap-1 text-[1.4375rem] leading-snug font-bold">
                    {it.prompt}
                    <SpeakButton text={it.prompt ?? ""} />
                  </p>
                </>
              )}
              onFinish={(s) => finish("forms", s)}
            />
          ) : null}
          {part === "ladder" && drill.ladder ? <Ladder key="ladder" ladder={drill.ladder} onFinish={(s) => finish("ladder", s)} /> : null}
          {part === "open" ? <OpenTalk key="open" items={drill.open} known={drill.known} onDone={() => setSaved({ ...saved, open: 1 })} /> : null}
        </div>
      </div>
    </div>
  );
}

function TenseMap({ known, upcoming, focus }: { known: TenseInfo[]; upcoming: TenseInfo[]; focus: string[] }) {
  return (
    <details>
      <summary className="font-bold text-muted hover:text-ink">
        এ পর্যন্ত {bn(known.length)}টা tense শেখা হয়েছে, আর {bn(upcoming.length)}টা সামনে
      </summary>
      <ul className="mt-2 flex flex-wrap gap-1.5">
        {known.map((t) => (
          <li key={t.id} title={`${t.formula}: ${t.useBn}`} className={`rounded-lg border-[1.5px] border-edge px-2.5 pb-0.5 text-sm font-bold ${focus.includes(t.id) ? "bg-flag" : "bg-white"}`}>
            {t.name}
          </li>
        ))}
        {upcoming.map((t) => (
          <li key={t.id} title={`পূর্ণ পাঠ ${bn(t.day)}-এ আসবে`} className="rounded-lg border-[1.5px] border-dashed border-line px-2.5 pb-0.5 text-sm text-muted">
            {t.name}
          </li>
        ))}
      </ul>
    </details>
  );
}

/** One item at a time: say or type, check, see the right sentence. Wrong ones come back at the end. */
function Steps({ items, intro, prompt, onFinish }: { items: TenseItem[]; intro: string; prompt: (it: TenseItem) => React.ReactNode; onFinish: (score: number) => void }) {
  const [queue, setQueue] = useState(items);
  const [score, setScore] = useState(0);
  const [missed, setMissed] = useState<string[]>([]);
  const it = queue[0];

  if (!it) {
    return (
      <div className="animate-rise space-y-3">
        <Verdict ok>
          শেষ। প্রথমবারেই ঠিক {bn(items.length)}টার মধ্যে {bn(score)}টা
        </Verdict>
        <button
          type="button"
          className="btn-ghost"
          onClick={() => {
            setQueue(items);
            setScore(0);
            setMissed([]);
          }}
        >
          <Icon name="repeat" />
          আবার করুন
        </button>
      </div>
    );
  }

  return (
    <div>
      <p>{intro}</p>
      <Answer
        key={`${it.id}-${queue.length}`}
        item={it}
        left={queue.length}
        prompt={prompt(it)}
        onNext={(result) => {
          const first = !missed.includes(it.id);
          const right = result !== "wrong" && first ? 1 : 0;
          setScore((s) => s + right);
          if (result === "wrong") setMissed((m) => [...m, it.id]);
          const rest = result === "wrong" ? [...queue.slice(1), it] : queue.slice(1);
          setQueue(rest);
          if (!rest.length) onFinish(score + right);
        }}
      />
    </div>
  );
}

function Answer({ item, prompt, left, onNext }: { item: TenseItem; prompt: React.ReactNode; left?: number; onNext: (r: TenseJudge) => void }) {
  const [hint, setHint] = useState(false);
  const [result, setResult] = useState<null | { kind: TenseJudge | "shown"; said: string }>(null);
  const good = result?.kind === "right" || result?.kind === "close";

  return (
    <div className="mt-3">
      {left ? <p className="text-right text-sm font-bold text-muted">বাকি {bn(left)}টা</p> : null}
      <Sheet className="mt-1">
        <div className="animate-slide pt-1.5">{prompt}</div>
        {result ? (
          <p className="ruled -mx-4 mt-2 flex! animate-rise items-center gap-1 px-4 text-[1.375rem] font-bold">
            {item.model}
            <SpeakButton text={item.model} />
          </p>
        ) : (
          <AnswerLine
            label="ইংরেজি বাক্য"
            placeholder="পুরো বাক্যটা লিখুন"
            hint={item.model}
            onAnswer={(said) => {
              setResult({ kind: judgeTense(said, item.answers), said });
              speak(item.model, 0.85);
            }}
          >
            <span className="flex w-full flex-wrap gap-x-5 gap-y-1 pt-1 text-sm font-bold">
              {hint ? (
                <span className="font-normal">{item.whyBn}</span>
              ) : (
                <button type="button" className="text-brand hover:underline" onClick={() => setHint(true)}>
                  কোন tense হবে?
                </button>
              )}
              <button type="button" className="text-muted hover:text-ink hover:underline" onClick={() => setResult({ kind: "shown", said: "" })}>
                পারছি না, দেখান
              </button>
            </span>
          </AnswerLine>
        )}
      </Sheet>
      {result ? (
        <div className="mt-4 animate-rise space-y-1.5" aria-live="polite">
          {result.kind === "shown" ? null : (
            <Verdict ok={good}>{result.kind === "right" ? "ঠিক হয়েছে" : result.kind === "close" ? "tense ঠিক আছে, শুধু a / an / the মিলিয়ে নিন" : "হয়নি"}</Verdict>
          )}
          {result.kind !== "right" && result.said ? <p className="text-muted">আপনি: {result.said}</p> : null}
          <p>{item.whyBn}</p>
          {good ? null : <p className="text-muted">ঠিক বাক্যটা দুবার জোরে বলুন। একটু পরে এটা আবার আসবে।</p>}
          <button type="button" className="btn-primary mt-2" onClick={() => onNext(result.kind === "shown" ? "wrong" : result.kind)} autoFocus>
            পরেরটা
            <Icon name="arrow-right" />
          </button>
        </div>
      ) : null}
    </div>
  );
}

/** One sentence, climbed through every tense learned so far. */
function Ladder({ ladder, onFinish }: { ladder: NonNullable<Drill["ladder"]>; onFinish: (score: number) => void }) {
  const [at, setAt] = useState(0);
  const [score, setScore] = useState(0);
  const step = ladder.steps[at];

  const row = (cue: string, text: string) => (
    <li key={cue + text} className="grid animate-rise grid-cols-[7rem_minmax(0,1fr)_auto] items-center gap-3 border-b-[1.5px] border-line py-1.5 max-sm:grid-cols-[minmax(0,1fr)_auto]">
      <span className="w-fit rounded-md bg-flag px-2 text-sm leading-6 font-bold max-sm:col-span-2">{cue}</span>
      <span className="leading-snug font-bold">{text}</span>
      <SpeakButton text={text} className="-mr-2" />
    </li>
  );
  return (
    <div>
      <p>একই কথা, শুধু সময়টা বদলাবে। নতুন সময়ের শব্দটা দিয়ে পুরো বাক্যটা আবার বলুন।</p>
      <ol className="mt-3 border-t-[1.5px] border-line">
        {row("শুরু", ladder.start)}
        {ladder.steps.slice(0, at).map((s) => row(s.cueEn ?? "", s.model))}
      </ol>
      {step ? (
        <Answer
          key={step.id}
          item={step}
          prompt={
            <p className="text-2xl font-bold">
              <span className="hl">{step.cueEn}</span> <span className="text-lg font-normal text-muted">{step.cueBn}</span>
            </p>
          }
          onNext={(r) => {
            const s = score + (r === "wrong" ? 0 : 1);
            setScore(s);
            setAt(at + 1);
            if (at + 1 === ladder.steps.length) onFinish(s);
          }}
        />
      ) : (
        <div className="mt-4 animate-rise space-y-3">
          <Verdict ok>
            {bn(ladder.steps.length)}টার মধ্যে {bn(score)}টা নিজে পেরেছেন
          </Verdict>
          <p>এবার উপরের পুরো তালিকাটা একটানা জোরে পড়ুন: এক বাক্যে সবগুলো সময়।</p>
          <button
            type="button"
            className="btn-ghost"
            onClick={() => {
              setAt(0);
              setScore(0);
            }}
          >
            <Icon name="repeat" />
            আবার করুন
          </button>
        </div>
      )}
    </div>
  );
}

function OpenTalk({ items, known, onDone }: { items: Drill["open"]; known: TenseInfo[]; onDone: () => void }) {
  return (
    <div className="space-y-6">
      <p>নিজের জীবনের সত্যি কথা, এক থেকে তিনটা বাক্যে। বলুন বা লিখুন; tense ঠিক হলো কি না AI দেখে দেবে।</p>
      {items.map((o) => {
        const tense = known.find((t) => t.id === o.tense);
        return (
          <OpenAnswer
            key={o.id}
            label={o.promptBn}
            sample={o.sample}
            onDone={onDone}
            check={async (text, userId) => {
              const r = await checkTense({ userId, tense: o.tense, prompt: o.promptBn, sentence: text });
              const ok = r.rightTense && r.correct;
              return { ok, verdict: ok ? "tense আর বাক্য দুটোই ঠিক" : r.rightTense ? "tense ঠিক, ছোট একটা ভুল আছে" : "tense-টা ঠিক হয়নি", corrected: r.corrected, tip: r.tipBn };
            }}
            head={
              <>
                <p className="text-xl leading-snug font-bold">{o.promptBn}</p>
                {tense ? (
                  <p className="text-sm text-muted">
                    {tense.name}: {tense.formula}
                  </p>
                ) : null}
              </>
            }
          />
        );
      })}
    </div>
  );
}
