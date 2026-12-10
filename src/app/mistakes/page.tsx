"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useLearner } from "@/components/LearnerProvider";
import { SpeakButton } from "@/components/SpeakButton";
import { AiPronounce, MicLevel } from "@/components/AiPronounce";
import { useListen } from "@/lib/listen";
import { getMistakes, markMistake } from "@/lib/api";
import { celebrate } from "@/lib/celebrate";
import { compareWords } from "@/lib/compare";
import type { Mistake, MistakeList, User } from "@/lib/types";
import { PageHeader } from "@/components/PageHeader";

// The mistakes notebook: every sentence the chat tutor or a speaking partner
// corrected, in one place, with a practice mode to write or say each one right.

const bn = (n: number) => n.toLocaleString("bn-BD");
const PASS = 90;
/** Typing "doesnt" for "doesn't" on a phone keyboard still counts as right. */
const loose = (s: string) => s.replace(/['’‘`]/g, "");
const scoreOf = (target: string, text: string) => compareWords(loose(target), loose(text)).score;

/** To practise now: never fixed, or due for a review. */
const todo = (m: Mistake) => !m.fixed || !!m.due;
const dayMonth = (iso: string) => new Date(iso).toLocaleDateString("bn-BD", { day: "numeric", month: "short" });

type Filter = "open" | "fixed" | "all";
const FILTERS: [Filter, string][] = [
  ["open", "বাকি"],
  ["fixed", "ঠিক করেছি"],
  ["all", "সব"],
];

function when(iso: string) {
  const d = new Date(iso);
  const days = Math.floor((Date.now() - d.getTime()) / 86_400_000);
  if (days < 1) return "আজ";
  if (days < 2) return "গতকাল";
  if (days < 7) return `${bn(days)} দিন আগে`;
  return d.toLocaleDateString("bn-BD", { day: "numeric", month: "short" });
}

export default function MistakesPage() {
  const { user, loading } = useLearner();
  return (
    <div className="space-y-6">
      <PageHeader
        path="/mistakes"
        icon="📕"
        title="ভুলের খাতা"
        intro="চ্যাটবট, শিক্ষকের ক্লাস আর AI পার্টনারের সাথে কথা বলার সময় যত বাক্য ঠিক করে দেওয়া হয়েছে, সব এখানে জমা থাকে। প্রতিটা আবার ঠিক করে লিখুন বা মুখে বলুন: একই ভুল আর হবে না।"
      />
      {loading ? (
        <div className="card h-64 animate-pulse" aria-busy="true" />
      ) : user ? (
        <Notebook key={user.id} user={user} />
      ) : (
        <div className="card">
          <p className="text-lg font-semibold">ভুলের খাতা রাখতে আগে প্রোফাইল খুলুন</p>
          <p className="bn mt-1 text-muted">প্রোফাইল থাকলে চ্যাট আর কলের সব সংশোধন এখানে নিজে থেকেই জমা হবে।</p>
          <Link href="/" className="btn-primary mt-4">
            হোম পাতায় নাম দিয়ে শুরু করুন
          </Link>
        </div>
      )}
    </div>
  );
}

function Notebook({ user }: { user: User }) {
  const { refresh } = useLearner();
  const [data, setData] = useState<MistakeList | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState<Filter>("open");
  const [queue, setQueue] = useState<number[] | null>(null);
  const [step, setStep] = useState(0);
  const [earned, setEarned] = useState(0);

  useEffect(() => {
    let alive = true;
    getMistakes(user.id).then(
      (d) => alive && setData(d),
      (e: Error) => alive && setError(e.message)
    );
    return () => {
      alive = false;
    };
  }, [user.id]);

  function update(id: number, change: Partial<Mistake> | null) {
    setData((d) => {
      if (!d) return d;
      const items = change ? d.items.map((m) => (m.id === id ? { ...m, ...change } : m)) : d.items.filter((m) => m.id !== id);
      const fixed = items.filter((m) => m.fixed).length;
      const due = items.filter((m) => m.fixed && m.due).length;
      return { items, counts: { total: items.length, open: items.filter(todo).length, fixed, due } };
    });
  }

  async function act(m: Mistake, action: "fixed" | "missed" | "hide" | "reset") {
    try {
      const { xp, learnt, next } = await markMistake(user.id, m.id, action);
      if (action === "missed") return 0;
      if (action === "hide") update(m.id, null);
      else if (action === "reset") update(m.id, { fixed: false });
      // Practising a fixed one before its review is due changes nothing.
      else if (todo(m))
        update(m.id, {
          fixed: true,
          fixes: m.fixes + 1,
          due: false,
          learnt: !!learnt,
          recall: 100,
          next: next ?? null,
        });
      if (xp) setEarned((e) => e + xp);
      refresh();
      return xp;
    } catch (e) {
      setError((e as Error).message);
      return 0;
    }
  }

  function startPractice(first?: number) {
    if (!data) return;
    // Reviews the memory model thinks are most likely forgotten come first, then new ones.
    const open = data.items
      .filter(todo)
      .sort((a, b) => (a.fixed ? (a.recall ?? 50) : 101) - (b.fixed ? (b.recall ?? 50) : 101))
      .map((m) => m.id);
    const ids = first !== undefined ? [first, ...open.filter((id) => id !== first)] : open;
    if (!ids.length) return;
    setQueue(ids);
    setStep(0);
    setEarned(0);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  if (error && !data) return <p className="card bn text-bad">{error}</p>;
  if (!data) return <div className="card h-64 animate-pulse" aria-busy="true" />;

  if (!data.items.length) {
    return (
      <div className="card text-center">
        <p className="text-5xl" aria-hidden>
          🌱
        </p>
        <p className="mt-3 text-lg font-semibold">খাতা এখনো খালি</p>
        <p className="bn mx-auto mt-1 max-w-md text-muted">
          চ্যাটবট বা AI পার্টনারের সাথে ইংরেজিতে কথা বলুন। কোনো বাক্যে ভুল হলে তার ঠিক রূপটা এখানে জমা হবে, পরে অনুশীলন করতে পারবেন।
        </p>
        <div className="mt-4 flex flex-wrap justify-center gap-2">
          <Link href="/partner" className="btn-primary">
            📞 পার্টনারের সাথে কথা বলুন
          </Link>
          <Link href="/chat" className="btn-ghost">
            💬 চ্যাটবট
          </Link>
        </div>
      </div>
    );
  }

  if (queue) {
    const current = data.items.find((m) => m.id === queue[step]);
    const finished = step >= queue.length || !current;
    return finished ? (
      <div className="card animate-pop text-center">
        <p className="text-5xl" aria-hidden>
          🏆
        </p>
        <p className="mt-3 text-xl font-bold">অনুশীলন শেষ!</p>
        <p className="bn mt-1 text-muted">
          {bn(queue.length)}টা বাক্য দেখেছেন{earned ? ` · +${bn(earned)} XP` : ""}।{" "}
          {data.counts.open ? `আরও ${bn(data.counts.open)}টা বাকি আছে।` : "খাতার সব ভুল ঠিক করা হয়ে গেছে!"}
        </p>
        <div className="mt-4 flex flex-wrap justify-center gap-2">
          {data.counts.open ? (
            <button type="button" className="btn-primary" onClick={() => startPractice()}>
              বাকিগুলো আবার
            </button>
          ) : null}
          <button type="button" className="btn-ghost" onClick={() => setQueue(null)}>
            খাতায় ফিরে যান
          </button>
        </div>
      </div>
    ) : (
      <div className="space-y-3">
        <div className="flex items-center gap-3">
          <button type="button" className="btn-ghost" onClick={() => setQueue(null)}>
            ← খাতা
          </button>
          <div className="h-2 flex-1 overflow-hidden rounded-full bg-paper" aria-label={`${bn(step + 1)}/${bn(queue.length)}`}>
            <div className="h-full rounded-full bg-brand transition-all" style={{ width: `${(step / queue.length) * 100}%` }} />
          </div>
          <span className="text-sm text-muted">
            {bn(step + 1)}/{bn(queue.length)}
          </span>
        </div>
        <PracticeCard
          key={current.id}
          m={current}
          onFixed={() => act(current, "fixed")}
          onMissed={() => void act(current, "missed")}
          onNext={() => setStep((s) => s + 1)}
        />
      </div>
    );
  }

  const shown = data.items.filter((m) => (filter === "all" ? true : filter === "fixed" ? !todo(m) : todo(m)));
  const { counts } = data;

  return (
    <div className="space-y-4">
      <div className="card flex flex-wrap items-center gap-4">
        <div className="flex gap-6">
          <Count n={counts.total} label="মোট" />
          <Count n={counts.open} label={counts.due ? `বাকি (${bn(counts.due)}টা রিভিউ)` : "বাকি"} tone="text-warn" />
          <Count n={counts.fixed} label="ঠিক করেছি" tone="text-good" />
        </div>
        <div className="ml-auto flex flex-wrap gap-2">
          {counts.open ? (
            <button type="button" className="btn-primary" onClick={() => startPractice()}>
              ▶ অনুশীলন শুরু ({bn(counts.open)})
            </button>
          ) : (
            <span className="chip bg-good-soft text-good">🎉 সব ঠিক করা হয়েছে</span>
          )}
        </div>
        <p className="bn w-full text-xs text-muted">
          🔁 ঠিক করা বাক্য ১, ৩, ৭ আর ২১ দিন পর আবার ফিরে আসবে। প্রতিবার ঠিক বললে একদম পাকা হয়ে যাবে।
        </p>
        {counts.total ? (
          <div className="h-2 w-full overflow-hidden rounded-full bg-paper">
            <div className="h-full rounded-full bg-good transition-all" style={{ width: `${(counts.fixed / counts.total) * 100}%` }} />
          </div>
        ) : null}
      </div>

      {error ? <p className="bn text-bad">{error}</p> : null}

      <div className="flex gap-2" role="tablist" aria-label="কোনগুলো দেখাবে">
        {FILTERS.map(([f, label]) => (
          <button
            key={f}
            type="button"
            role="tab"
            aria-selected={filter === f}
            onClick={() => setFilter(f)}
            className={`rounded-full px-4 py-1.5 text-sm font-semibold transition ${filter === f ? "bg-brand text-white" : "bg-white text-muted hover:text-ink"}`}
          >
            {label}
          </button>
        ))}
      </div>

      {shown.length ? (
        <ul className="space-y-3">
          {shown.map((m) => (
            <li key={m.id}>
              <MistakeCard m={m} onPractice={() => startPractice(m.id)} onHide={() => act(m, "hide")} />
            </li>
          ))}
        </ul>
      ) : (
        <p className="card bn text-center text-muted">{filter === "open" ? "🎉 বাকি কিছু নেই — সব ঠিক করা হয়ে গেছে!" : "এখানে এখনো কিছু নেই।"}</p>
      )}
    </div>
  );
}

function Count({ n, label, tone = "" }: { n: number; label: string; tone?: string }) {
  return (
    <div>
      <p className={`text-2xl font-bold ${tone}`}>{bn(n)}</p>
      <p className="text-sm text-muted">{label}</p>
    </div>
  );
}

/** The learner's sentence with the wrong parts underlined in red. */
function Said({ text, tips }: { text: string; tips: Mistake["tips"] }) {
  const parts = tips.map((t) => t.excerpt.trim()).filter((x) => x.length > 1 && text.toLowerCase().includes(x.toLowerCase()));
  if (!parts.length) return <>{text}</>;
  const re = new RegExp(`(${parts.map((p) => p.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|")})`, "gi");
  return (
    <>
      {text.split(re).map((piece, i) =>
        i % 2 ? (
          <mark key={i} className="rounded bg-bad-soft px-0.5 text-bad underline decoration-wavy decoration-bad/60">
            {piece}
          </mark>
        ) : (
          piece
        )
      )}
    </>
  );
}

function Tips({ tips }: { tips: Mistake["tips"] }) {
  if (!tips.length) return null;
  return (
    <ul className="mt-3 space-y-1.5">
      {tips.map((t, i) => (
        <li key={i} className="bn flex gap-2 text-sm">
          <span aria-hidden>💡</span>
          <span>
            {t.excerpt ? <b className="font-semibold">{t.excerpt}: </b> : null}
            {t.tip}
          </span>
        </li>
      ))}
    </ul>
  );
}

function MistakeCard({ m, onPractice, onHide }: { m: Mistake; onPractice: () => void; onHide: () => void }) {
  return (
    <article className={`card ${m.fixed ? "border-good/30" : ""}`}>
      <div className="flex flex-wrap items-center gap-2 text-xs text-muted">
        <Link href={m.where.href} className="chip bg-paper hover:text-brand">
          {m.where.icon} {m.where.label}
        </Link>
        <span>{when(m.at)}</span>
        {m.due ? (
          <span className="chip bg-warn-soft text-warn">🔁 রিভিউর সময় হয়েছে</span>
        ) : m.learnt ? (
          <span className="chip bg-good-soft text-good">🏆 পাকা হয়ে গেছে</span>
        ) : m.fixed ? (
          <span className="chip bg-good-soft text-good">
            ✓ ঠিক করেছেন{m.fixes > 1 ? ` ×${bn(m.fixes)}` : ""}
            {m.next ? ` · আবার আসবে ${dayMonth(m.next)}` : ""}
          </span>
        ) : null}
        {m.fixed && !m.learnt && m.recall != null ? (
          <span className="chip bg-paper" title="ML স্মৃতির মডেলের হিসাবে এখন ঠিক বলতে পারার সম্ভাবনা">
            🧠 মনে আছে {bn(m.recall)}%
          </span>
        ) : null}
      </div>
      <p className="mt-3 text-sm text-muted">আপনি বলেছিলেন</p>
      <p className="text-lg">
        <Said text={m.said} tips={m.tips} />
      </p>
      {m.corrected ? (
        <>
          <p className="mt-3 text-sm text-muted">ঠিক রূপ</p>
          <p className="flex items-start gap-2 text-lg font-semibold text-good">
            <span className="min-w-0 flex-1">{m.corrected}</span>
            <SpeakButton text={m.corrected} />
          </p>
        </>
      ) : null}
      <Tips tips={m.tips} />
      <div className="mt-4 flex flex-wrap gap-2">
        {!todo(m) ? (
          <button type="button" className="btn-ghost" onClick={onPractice}>
            🔁 আবার বলে দেখুন
          </button>
        ) : (
          <button type="button" className="btn-primary" onClick={onPractice}>
            ✍️ অনুশীলন করুন
          </button>
        )}
        <button type="button" className="btn-ghost text-muted" onClick={onHide} title="AI ভুল ধরেছে মনে হলে খাতা থেকে সরিয়ে দিন">
          🗑 সরান
        </button>
      </div>
    </article>
  );
}

/** One mistake in practice mode: write or say it right, see which words still differ. */
function PracticeCard({ m, onFixed, onMissed, onNext }: { m: Mistake; onFixed: () => Promise<number>; onMissed: () => void; onNext: () => void }) {
  const { user } = useLearner();
  const mic = useListen({ userId: user?.id, src: "mistakes" });
  const [attempt, setAttempt] = useState("");
  const [checked, setChecked] = useState<string | null>(null);
  const [reveal, setReveal] = useState(false);
  const [done, setDone] = useState<{ xp: number } | null>(null);
  const [missSent, setMissSent] = useState(false);
  const passBtn = useRef<HTMLButtonElement>(null);

  const result = m.corrected && checked !== null ? compareWords(m.corrected, checked) : null;
  const passed = !!m.corrected && checked !== null && scoreOf(m.corrected, checked) >= PASS;

  async function succeed() {
    const r = passBtn.current?.getBoundingClientRect();
    celebrate({ x: r ? r.left + r.width / 2 : undefined, y: r ? r.top : undefined, pieces: 50 });
    const xp = await onFixed();
    setDone({ xp });
  }

  function check(text: string) {
    const t = text.trim();
    if (!t) return;
    setChecked(t);
    if (m.corrected && scoreOf(m.corrected, t) >= PASS) void succeed();
    // A review's first try that isn't right: the memory model learns it was forgotten.
    else if (m.corrected && m.fixed && m.due && !missSent) {
      setMissSent(true);
      onMissed();
    }
  }

  function listen() {
    if (mic.listening) return mic.stop();
    mic.start({
      hint: m.corrected ?? undefined,
      onText: (text) => {
        setAttempt(text);
        check(text);
      },
    });
  }

  return (
    <article className="card animate-rise">
      <div className="flex flex-wrap items-center gap-2 text-xs text-muted">
        <span className="chip bg-paper">
          {m.where.icon} {m.where.label}
        </span>
        <span>{when(m.at)}</span>
      </div>
      <p className="mt-3 text-sm text-muted">আপনি বলেছিলেন</p>
      <p className="text-xl">
        <Said text={m.said} tips={m.tips} />
      </p>
      <Tips tips={m.tips} />

      <p className="bn mt-5 font-semibold">
        {m.corrected ? "এবার বাক্যটা ঠিক করে লিখুন বা 🎤 চেপে বলুন:" : "টিপস দেখে বাক্যটা নিজে ঠিক করে লিখুন:"}
      </p>
      <form
        className="mt-2 flex flex-col gap-2 sm:flex-row"
        onSubmit={(e) => {
          e.preventDefault();
          check(attempt);
        }}
      >
        <input
          value={attempt}
          onChange={(e) => setAttempt(e.target.value)}
          disabled={!!done}
          placeholder="Write the sentence correctly…"
          className="min-w-0 flex-1 rounded-xl border border-line bg-white px-4 py-3 text-lg outline-none focus:border-brand"
          autoFocus
          autoComplete="off"
          spellCheck={false}
        />
        <div className="flex gap-2">
          {mic.mode ? (
            <button
              type="button"
              onClick={listen}
              disabled={!!done || mic.busy}
              className={`btn-ghost ${mic.listening ? "border-bad text-bad" : ""}`}
              aria-label={mic.listening ? "বলা শেষ" : "মুখে বলুন"}
            >
              {mic.listening ? <MicLevel level={mic.mode === "ai" ? mic.level : 0.6} /> : "🎤"} {mic.busy ? "লিখছি…" : mic.listening ? "শুনছি…" : "বলুন"}
            </button>
          ) : null}
          <button ref={passBtn} type="submit" className="btn-primary flex-1 sm:flex-none" disabled={!!done || !attempt.trim()}>
            যাচাই
          </button>
        </div>
      </form>

      {mic.error ? <p className="bn mt-2 text-sm text-bad">{mic.error}</p> : null}

      {result && !passed ? (
        <div className="mt-4 rounded-xl bg-warn-soft p-4">
          <p className="bn font-semibold">প্রায় হয়েছে! {bn(scoreOf(m.corrected!, checked!))}% মিলেছে — লাল শব্দগুলো খেয়াল করুন:</p>
          <p className="mt-2 flex flex-wrap gap-1.5 text-lg">
            {result.marks.map((mk, i) => (
              <span key={i} className={mk.ok ? "text-good" : "rounded bg-bad-soft px-1 text-bad"}>
                {mk.ok || reveal ? mk.word : "▢".repeat(Math.min(mk.word.length, 6))}
              </span>
            ))}
          </p>
          {!reveal ? (
            <button type="button" className="mt-2 text-sm font-semibold text-brand underline" onClick={() => setReveal(true)}>
              ঠিক উত্তর দেখুন
            </button>
          ) : null}
        </div>
      ) : null}

      {!m.corrected && checked !== null && !done ? (
        <div className="mt-4 rounded-xl bg-brand-soft p-4">
          <p className="bn">এই বাক্যের পুরো ঠিক রূপ সংরক্ষিত নেই — উপরের টিপসের সাথে নিজের লেখা মিলিয়ে দেখুন।</p>
          <button type="button" className="btn-primary mt-3" onClick={() => void succeed()}>
            ✓ আমি ঠিক করেছি
          </button>
        </div>
      ) : null}

      {reveal && m.corrected && !done ? (
        <p className="mt-3 flex items-center gap-2 text-lg font-semibold text-good">
          {m.corrected} <SpeakButton text={m.corrected} />
        </p>
      ) : null}

      {done ? (
        <div className="mt-4 animate-pop rounded-xl bg-good-soft p-4">
          <p className="text-lg font-bold text-good">🎉 একদম ঠিক!{done.xp ? ` +${bn(done.xp)} XP` : ""}</p>
          {m.corrected ? (
            <p className="mt-1 flex items-center gap-2">
              {m.corrected} <SpeakButton text={m.corrected} />
            </p>
          ) : null}
          <p className="bn mt-1 text-sm text-muted">জোরে আরেকবার বলুন, তাহলে মনে গেঁথে যাবে।</p>
          {m.corrected ? (
            <div className="mt-3 border-t border-good/20 pt-3">
              <AiPronounce target={m.corrected} intro={false} label="🎯 বলে উচ্চারণের স্কোর দেখুন" />
            </div>
          ) : null}
        </div>
      ) : null}

      <div className="mt-5 flex justify-end gap-2">
        <button type="button" className={done ? "btn-primary" : "btn-ghost"} onClick={onNext}>
          {done ? "পরেরটা →" : "এড়িয়ে যান →"}
        </button>
      </div>
    </article>
  );
}
