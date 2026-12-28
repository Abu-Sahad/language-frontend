"use client";

import { useState } from "react";
import { bnNum } from "@/lib/bn";
import { checkTense, logPractice } from "@/lib/api";
import { celebrate } from "@/lib/celebrate";
import { useListen } from "@/lib/listen";
import { judgeTense, type TenseJudge } from "@/lib/tenseCheck";
import type { TenseCheck, TenseDrill as Drill, TenseInfo, TenseItem } from "@/lib/types";
import { useStoredState } from "@/lib/useStoredState";
import { MicLevel } from "./AiPronounce";
import { useLearner } from "./LearnerProvider";
import { SpeakButton, speak } from "./SpeakButton";

// Tense practice the learner does themselves: every answer is said (mic) or
// typed, never just read. Four parts: Bangla with a time word → English;
// make it negative / a question; one sentence through every tense learned so
// far; and a true sentence about their own life (AI checks).

const bn = (n: number) => n.toLocaleString("bn-BD");
type Part = "say" | "forms" | "ladder" | "open";
type Saved = Partial<Record<Part | "xp", number>>;
const isSaved = (v: unknown): v is Saved =>
  typeof v === "object" && v !== null && !Array.isArray(v) && Object.values(v).every((x) => typeof x === "number");
const NONE: Saved = {};

export function TenseDrill({ day, drill }: { day: number; drill: Drill }) {
  const { user, refresh } = useLearner();
  const [saved, setSaved] = useStoredState<Saved>(`tense.${day}`, NONE, isSaved);
  const parts: { id: Part; label: string; count: number }[] = [
    { id: "say", label: "বাংলা থেকে বলুন", count: drill.say.length },
    { id: "forms", label: "না-বাচক ও প্রশ্ন", count: drill.forms.length },
    { id: "ladder", label: "Tense সিঁড়ি", count: drill.ladder?.steps.length ?? 0 },
    { id: "open", label: "নিজের কথা", count: drill.open.length },
  ].filter((p) => p.count > 0) as { id: Part; label: string; count: number }[];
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
    <div className="space-y-5">
      <TenseMap known={drill.known} upcoming={drill.upcoming} focus={drill.focus} />

      {focus.length ? (
        <div className="grid gap-3 sm:grid-cols-2">
          {focus.map((t) => (
            <div key={t.id} className="rounded-xl border border-brand/30 bg-brand-soft p-3">
              <p className="font-semibold">
                ★ আজকের tense: {t.name} <span className="bn font-normal text-muted">({t.nameBn})</span>
              </p>
              <p className="mt-1 font-mono text-sm font-semibold text-brand">{t.formula}</p>
              <p className="bn mt-1 text-sm">কখন: {t.useBn}</p>
              <p className="bn text-sm text-muted">
                না: {t.negBn} · প্রশ্ন: {t.qBn}
              </p>
            </div>
          ))}
        </div>
      ) : (
        <p className="bn rounded-xl bg-paper px-4 py-3 text-sm">
          আজ নতুন tense নেই: এ পর্যন্ত শেখা সব tense মিশিয়ে অনুশীলন। সময়-শব্দ দেখে tense বাছাই করুন: প্রতিদিন → present simple, এখন →
          continuous, গতকাল → past…
        </p>
      )}

      <div className="flex flex-wrap gap-1 rounded-2xl bg-line/60 p-1" role="tablist" aria-label="Tense অনুশীলনের ধাপ">
        {parts.map((p, i) => (
          <button
            key={p.id}
            type="button"
            role="tab"
            aria-selected={part === p.id}
            className={part === p.id ? "tab-active" : "tab"}
            onClick={() => setPart(p.id)}
          >
            {saved[p.id] !== undefined ? "✓" : bn(i + 1) + "."} {p.label} ({bn(p.count)})
          </button>
        ))}
      </div>

      {part === "say" ? (
        <Steps
          key="say"
          items={drill.say}
          intro="বাংলা বাক্যটা ইংরেজিতে বলুন বা লিখুন। সময়-শব্দটা (প্রতিদিন, এখন, গতকাল…) দেখে ঠিক tense বাছুন।"
          prompt={(it) => (
            <>
              <p className="bn text-2xl font-bold">{it.prompt}</p>
              {it.hint ? <p className="mt-2 text-sm text-muted">শব্দ: {it.hint}</p> : null}
            </>
          )}
          onFinish={(s) => finish("say", s)}
        />
      ) : null}

      {part === "forms" ? (
        <Steps
          key="forms"
          items={drill.forms}
          intro="বাক্যটা বদলে বলুন: না-বাচক, বা প্রশ্ন। কথা বলতে এই দুটোই সবচেয়ে বেশি লাগে।"
          prompt={(it) => (
            <>
              <span className={`chip ${it.kind === "neg" ? "bg-bad-soft text-bad" : "bg-violet-soft text-violet"}`}>{it.task}</span>
              <p className="mt-3 flex items-center justify-center gap-2 text-2xl font-bold">
                {it.prompt}
                <SpeakButton text={it.prompt ?? ""} />
              </p>
            </>
          )}
          onFinish={(s) => finish("forms", s)}
        />
      ) : null}

      {part === "ladder" && drill.ladder ? (
        <Ladder key="ladder" ladder={drill.ladder} onFinish={(s) => finish("ladder", s)} />
      ) : null}

      {part === "open" ? <OpenTalk key="open" items={drill.open} known={drill.known} onDone={() => setSaved({ ...saved, open: 1 })} /> : null}

      {saved.xp ? <p className="bn text-sm font-semibold text-good">🎉 আজকের tense অনুশীলন শেষ! যেকোনো সময় আবার করতে পারেন।</p> : null}
    </div>
  );
}

function TenseMap({ known, upcoming, focus }: { known: TenseInfo[]; upcoming: TenseInfo[]; focus: string[] }) {
  return (
    <div>
      <p className="bn text-sm text-muted">আপনার tense-এর ঝুলি: এ পর্যন্ত {bn(known.length)}টা শেখা, বাকি {bn(upcoming.length)}টা সামনে আসবে।</p>
      <ul className="mt-2 flex flex-wrap gap-1.5">
        {known.map((t) => (
          <li
            key={t.id}
            title={`${t.formula} — ${t.useBn}`}
            className={`chip ${focus.includes(t.id) ? "bg-brand text-white" : "bg-good-soft text-good"}`}
          >
            {focus.includes(t.id) ? "★" : "✓"} {t.name}
          </li>
        ))}
        {upcoming.map((t) => (
          <li key={t.id} title={`পাঠ ${bnNum(t.day)}-এ আসবে`} className="chip border border-dashed border-line bg-white text-muted">
            {t.name} · পাঠ {bn(t.day)}
          </li>
        ))}
      </ul>
    </div>
  );
}

/** One item at a time: say or type, check, see the right sentence. Wrong ones come back at the end. */
function Steps({
  items,
  intro,
  prompt,
  onFinish,
  requeue = true,
}: {
  items: TenseItem[];
  intro: string;
  prompt: (it: TenseItem) => React.ReactNode;
  onFinish: (score: number) => void;
  requeue?: boolean;
}) {
  const [queue, setQueue] = useState(items);
  const [score, setScore] = useState(0);
  const [missed, setMissed] = useState<string[]>([]);
  const [done, setDone] = useState(false);
  const it = queue[0];

  if (done || !it) {
    return (
      <div className="space-y-3 rounded-2xl bg-good-soft p-5 text-center">
        <p className="bn text-lg font-semibold text-good">
          শেষ! প্রথমবারেই ঠিক: {bn(score)}/{bn(items.length)}
        </p>
        {score < items.length ? <p className="bn text-sm">ভুলগুলো আবার জোরে বলুন; আগামীকাল এই tense আবার আসবে।</p> : null}
        <button
          type="button"
          className="btn-ghost"
          onClick={() => {
            setQueue(items);
            setScore(0);
            setMissed([]);
            setDone(false);
          }}
        >
          আবার করুন
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <p className="bn text-sm text-muted">
        {intro} · বাকি {bn(queue.length)}টা
      </p>
      <Answer
        key={`${it.id}-${queue.length}`}
        item={it}
        prompt={prompt(it)}
        onNext={(result) => {
          const first = !missed.includes(it.id);
          if (result !== "wrong" && first) setScore((s) => s + 1);
          if (result === "wrong") setMissed((m) => [...m, it.id]);
          const rest = queue.slice(1);
          const nextQueue = result === "wrong" && requeue ? [...rest, it] : rest;
          setQueue(nextQueue);
          if (!nextQueue.length) {
            setDone(true);
            onFinish(score + (result !== "wrong" && first ? 1 : 0));
          }
        }}
      />
    </div>
  );
}

function Answer({ item, prompt, onNext }: { item: TenseItem; prompt: React.ReactNode; onNext: (r: TenseJudge) => void }) {
  const { user } = useLearner();
  const mic = useListen({ userId: user?.id, src: "drill" });
  const [answer, setAnswer] = useState("");
  const [hint, setHint] = useState(false);
  const [result, setResult] = useState<null | { kind: TenseJudge | "shown"; said: string }>(null);

  function check(said: string) {
    if (result || !said.trim()) return;
    const kind = judgeTense(said, item.answers);
    setResult({ kind, said });
    speak(item.model, 0.85);
  }

  const good = result?.kind === "right" || result?.kind === "close";
  return (
    <div className="space-y-3">
      <div className="rounded-2xl bg-paper p-5 text-center">{prompt}</div>
      {!result ? (
        <form
          className="flex flex-wrap gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            check(answer);
          }}
        >
          <input
            value={answer}
            onChange={(e) => setAnswer(e.target.value)}
            className="min-w-0 flex-1 basis-full rounded-xl border border-line bg-white px-4 py-3 text-lg sm:basis-auto"
            placeholder="ইংরেজিতে পুরো বাক্যটা লিখুন বা 🎤 বলুন…"
            aria-label="ইংরেজি বাক্য"
            autoComplete="off"
            autoCapitalize="sentences"
            spellCheck={false}
          />
          <button type="submit" className="btn-primary" disabled={!answer.trim()}>
            যাচাই
          </button>
          {mic.mode ? (
            <button
              type="button"
              className="btn-ghost"
              disabled={mic.busy}
              onClick={() =>
                mic.listening
                  ? mic.stop()
                  : mic.start({
                      lang: "en",
                      hint: item.model,
                      onText: (t) => {
                        setAnswer(t);
                        check(t);
                      },
                    })
              }
            >
              {mic.busy ? (
                "AI শুনছে…"
              ) : mic.listening ? (
                <>
                  <MicLevel level={mic.level} /> ■ বলা শেষ
                </>
              ) : (
                "🎤 বলুন"
              )}
            </button>
          ) : null}
          <div className="flex w-full flex-wrap gap-3 text-sm">
            {!hint ? (
              <button type="button" className="text-brand hover:underline" onClick={() => setHint(true)}>
                💡 কোন tense?
              </button>
            ) : (
              <span className="bn text-brand">💡 {item.whyBn}</span>
            )}
            <button type="button" className="text-muted hover:underline" onClick={() => setResult({ kind: "shown", said: "" })}>
              পারছি না, দেখান
            </button>
          </div>
          {mic.error ? <p className="w-full text-sm text-bad">{mic.error}</p> : null}
        </form>
      ) : (
        <div className={`space-y-2 rounded-2xl p-4 ${good ? "bg-good-soft" : "bg-warn-soft"}`} aria-live="polite">
          <p className="bn font-semibold">
            {result.kind === "right"
              ? "✅ ঠিক!"
              : result.kind === "close"
                ? "✅ tense ঠিক আছে! শুধু a/an/the খেয়াল করুন:"
                : result.kind === "shown"
                  ? "ঠিক বাক্যটা:"
                  : "❌ হয়নি। ঠিক বাক্যটা:"}
          </p>
          <p className="flex items-center gap-2 text-lg font-semibold">
            {item.model}
            <SpeakButton text={item.model} />
          </p>
          {result.kind === "wrong" && result.said ? <p className="text-sm text-muted">আপনি: {result.said}</p> : null}
          <p className="bn text-sm">{item.whyBn}</p>
          {!good ? <p className="bn text-sm text-muted">ঠিক বাক্যটা জোরে ২ বার বলুন। এটা শেষে আবার আসবে।</p> : null}
          <button type="button" className="btn-primary" onClick={() => onNext(result.kind === "shown" ? "wrong" : result.kind)} autoFocus>
            পরেরটা →
          </button>
        </div>
      )}
    </div>
  );
}

/** One sentence, climbed through every tense learned so far. */
function Ladder({ ladder, onFinish }: { ladder: NonNullable<Drill["ladder"]>; onFinish: (score: number) => void }) {
  const [at, setAt] = useState(0);
  const [score, setScore] = useState(0);
  const step = ladder.steps[at];
  const climbed = ladder.steps.slice(0, at);

  return (
    <div className="space-y-3">
      <p className="bn text-sm text-muted">
        একই বাক্য, সময় বদলালে কেমন হয়? প্রতিটা ধাপে নতুন সময়-শব্দ দিয়ে পুরো বাক্যটা বলুন। এটাই কথা বলার আসল অনুশীলন।
      </p>
      <ol className="space-y-1.5 rounded-2xl border border-line p-4">
        <li className="flex items-center gap-2">
          <span className="chip bg-good-soft text-good">শুরু</span>
          <span className="font-semibold">{ladder.start}</span>
          <SpeakButton text={ladder.start} />
        </li>
        {climbed.map((s) => (
          <li key={s.id} className="flex items-center gap-2">
            <span className="chip bg-good-soft text-good">{s.cueEn}</span>
            <span className="font-semibold">{s.model}</span>
            <SpeakButton text={s.model} />
          </li>
        ))}
        {step ? (
          <li className="flex items-center gap-2 text-muted">
            <span className="chip bg-brand text-white">{step.cueEn}</span> ?
          </li>
        ) : null}
      </ol>
      {step ? (
        <Answer
          key={step.id}
          item={step}
          prompt={
            <>
              <p className="text-sm text-muted">সময় বদলান:</p>
              <p className="text-2xl font-bold text-brand">{step.cueEn}</p>
              <p className="bn text-muted">{step.cueBn}</p>
            </>
          }
          onNext={(r) => {
            const s = score + (r === "wrong" ? 0 : 1);
            setScore(s);
            setAt(at + 1);
            if (at + 1 === ladder.steps.length) onFinish(s);
          }}
        />
      ) : (
        <div className="space-y-3 rounded-2xl bg-good-soft p-5 text-center">
          <p className="bn text-lg font-semibold text-good">
            সিঁড়ি শেষ! {bn(score)}/{bn(ladder.steps.length)} নিজে পেরেছেন।
          </p>
          <p className="bn text-sm">এবার ওপরের পুরো তালিকাটা একটানা জোরে পড়ুন: এক বাক্যে সব tense।</p>
          <button
            type="button"
            className="btn-ghost"
            onClick={() => {
              setAt(0);
              setScore(0);
            }}
          >
            আবার করুন
          </button>
        </div>
      )}
    </div>
  );
}

function OpenTalk({ items, known, onDone }: { items: Drill["open"]; known: TenseInfo[]; onDone: () => void }) {
  return (
    <div className="space-y-4">
      <p className="bn text-sm text-muted">
        এবার নিজের জীবনের সত্যি কথা বলুন, ১–৩টা বাক্যে। বলুন বা লিখুন; AI দেখবে tense ঠিক হয়েছে কিনা।
      </p>
      {items.map((o) => (
        <OpenItem key={o.id} item={o} tense={known.find((t) => t.id === o.tense)} onDone={onDone} />
      ))}
    </div>
  );
}

function OpenItem({ item, tense, onDone }: { item: Drill["open"][number]; tense?: TenseInfo; onDone: () => void }) {
  const { user } = useLearner();
  const mic = useListen({ userId: user?.id, src: "drill" });
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [res, setRes] = useState<TenseCheck | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [sample, setSample] = useState(false);

  async function submit() {
    if (!user) return setError("যাচাইয়ের জন্য প্রোফাইল লাগবে। নমুনার সাথে মিলিয়ে নিন।");
    setBusy(true);
    setError(null);
    setRes(null);
    try {
      const r = await checkTense({ userId: user.id, tense: item.tense, prompt: item.promptBn, sentence: text });
      setRes(r);
      onDone();
    } catch (e) {
      setError((e as Error).message);
      setSample(true);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="rounded-2xl border border-line p-4">
      <p className="bn text-lg font-semibold">{item.promptBn}</p>
      {tense ? (
        <p className="mt-1 text-sm text-muted">
          Tense: {tense.name} · <span className="font-mono">{tense.formula}</span>
        </p>
      ) : null}
      <textarea
        value={text}
        onChange={(e) => setText(e.target.value)}
        rows={2}
        className="mt-3 w-full rounded-xl border border-line bg-white px-3 py-2 text-lg"
        placeholder="ইংরেজিতে বলুন বা লিখুন…"
        aria-label="আপনার উত্তর"
      />
      <div className="mt-2 flex flex-wrap items-center gap-2">
        <button type="button" className="btn-primary" disabled={busy || text.trim().split(/\s+/).length < 3} onClick={() => void submit()}>
          {busy ? "AI দেখছে…" : "✔ যাচাই করুন"}
        </button>
        {mic.mode ? (
          <button
            type="button"
            className="btn-ghost"
            disabled={mic.busy}
            onClick={() =>
              mic.listening ? mic.stop() : mic.start({ lang: "en", onText: (t) => setText((old) => (old.trim() ? `${old.trim()} ${t}` : t)) })
            }
          >
            {mic.busy ? (
              "AI শুনছে…"
            ) : mic.listening ? (
              <>
                <MicLevel level={mic.level} /> ■ বলা শেষ
              </>
            ) : (
              "🎤 বলুন"
            )}
          </button>
        ) : null}
        <button type="button" className="text-sm text-brand hover:underline" onClick={() => setSample(!sample)}>
          {sample ? "নমুনা লুকান" : "নমুনা দেখুন"}
        </button>
      </div>
      {sample ? (
        <p className="mt-2 flex items-center gap-2 rounded-xl bg-paper px-3 py-2 text-sm">
          <span className="text-muted">নমুনা:</span> <span className="font-semibold">{item.sample}</span>
          <SpeakButton text={item.sample} className="py-0.5" />
        </p>
      ) : null}
      {mic.error ? <p className="mt-2 text-sm text-bad">{mic.error}</p> : null}
      {error ? <p className="bn mt-2 text-sm text-bad">{error}</p> : null}
      {res ? (
        <div className={`mt-3 space-y-1 rounded-xl p-3 ${res.rightTense && res.correct ? "bg-good-soft" : "bg-warn-soft"}`} aria-live="polite">
          <p className="bn font-semibold">
            {res.rightTense && res.correct ? "✅ চমৎকার! tense আর বাক্য দুটোই ঠিক।" : res.rightTense ? "✅ tense ঠিক, ছোট একটা ভুল আছে:" : "❌ tense-টা দেখুন:"}
          </p>
          {res.corrected && res.corrected !== text.trim() ? (
            <p className="flex items-center gap-2 font-semibold">
              {res.corrected}
              <SpeakButton text={res.corrected} />
            </p>
          ) : null}
          {res.tipBn ? <p className="bn text-sm">{res.tipBn}</p> : null}
        </div>
      ) : null}
    </div>
  );
}
