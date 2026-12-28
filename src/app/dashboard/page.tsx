"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ChapterMap } from "@/components/ChapterMap";
import { useLearner } from "@/components/LearnerProvider";
import { SpeakingProgressCard } from "@/components/SpeakingProgress";
import { SpeakingPlanCard } from "@/components/SpeakingPlanCard";
import { SkillsCard } from "@/components/SkillsCard";
import { HardSoundsCard } from "@/components/HardSounds";
import { ReminderCard } from "@/components/Reminders";
import { bnNum } from "@/lib/bn";
import { deleteUser, getDashboard } from "@/lib/api";
import { sessionSteps } from "@/lib/session";
import type { Dashboard, User } from "@/lib/types";

/** The full lessons, spread over chapters 6–31, and the ones that end with a test. */
const TOTAL_LESSONS = 45;
const TEST_LESSONS: Record<number, number> = { 1: 7, 2: 14, 3: 21, 4: 28, 5: 35, 6: 42, 7: 45 };

export default function DashboardPage() {
  const { user, loading } = useLearner();

  if (loading) return <div className="card h-64 animate-pulse" aria-busy="true" />;
  if (!user) {
    return (
      <div className="card mx-auto max-w-xl text-center">
        <p className="text-4xl" aria-hidden>
          📊
        </p>
        <h1 className="mt-2 text-2xl font-bold">ড্যাশবোর্ড দেখতে প্রোফাইল খুলুন</h1>
        <p className="mt-1 text-muted">আপনার streak, XP, শব্দ আর টেস্টের ফলাফল এখানে দেখা যাবে।</p>
        <Link href="/" className="btn-primary mt-4">
          হোম পাতায় শুরু করুন
        </Link>
      </div>
    );
  }
  return <Board key={user.id} user={user} />;
}

function Board({ user }: { user: User }) {
  const { signOut } = useLearner();
  const [data, setData] = useState<Dashboard | null>(null);
  const [error, setError] = useState<string | null>(null);
  const xp = user.stats.xp;

  useEffect(() => {
    let cancelled = false;
    getDashboard(user.id)
      .then((d) => !cancelled && setData(d))
      .catch((e: unknown) => !cancelled && setError(e instanceof Error ? e.message : "লোড হয়নি"));
    return () => {
      cancelled = true;
    };
  }, [user.id, xp]);

  const s = user.stats;
  const todo = sessionSteps(user).filter((x) => !x.done && !x.bonus);
  const at = user.path.chapter ? `এখন অধ্যায় ${bnNum(user.path.chapter)}` : user.path.level === null ? "পুরো কোর্স শেষ" : "এবার লেভেল-আপ টেস্ট";

  return (
    <div className="space-y-6">
      <header className="hero">
        <div className="relative flex flex-wrap items-end justify-between gap-6">
          <div>
            <p className="text-white/80">ড্যাশবোর্ড</p>
            <h1 className="page-title">{user.name}</h1>
            <p className="mt-1 text-white/80">
              ⭐ XP স্তর {bnNum(s.level)} · মোট {bnNum(s.xp)} XP
            </p>
          </div>
          <div className="w-full max-w-xs">
            <div className="flex justify-between text-sm text-white/85">
              <span>XP স্তর {bnNum(s.level + 1)} পর্যন্ত</span>
              <span>
                {bnNum(s.levelXp)}/{bnNum(s.levelSize)} XP
              </span>
            </div>
            <div className="mt-1 h-3 overflow-hidden rounded-full bg-white/20" role="progressbar" aria-valuenow={s.levelXp} aria-valuemin={0} aria-valuemax={s.levelSize} aria-label="পরের লেভেলের অগ্রগতি">
              <div className="h-full rounded-full bg-sun" style={{ width: `${(s.levelXp / s.levelSize) * 100}%` }} />
            </div>
          </div>
        </div>
      </header>

      <section className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-6" aria-label="সংক্ষেপে">
        <Tile icon="🔥" value={s.streak} label="দিনের streak" sub={`সেরা ${bnNum(s.bestStreak)} দিন`} highlight={s.activeToday} />
        <Tile icon="📖" value={user.done.chapter?.length ?? 0} label="অধ্যায় শেষ" sub={at} href="/levels" />
        <Tile icon="⏱️" value={s.totalHours} label="মোট ঘণ্টা" sub="চেকলিস্টে লেখা" />
        <Tile icon="📚" value={s.wordsLearned} label="শব্দ শেখা" sub={`তালিকায় ${bnNum(s.wordsStarted)}টা`} />
        <Tile icon="🏅" value={s.wordsMastered} label="শব্দ আয়ত্তে" sub="৩০ দিনের বাক্সে" />
        <Tile icon="🔁" value={s.wordsDue} label="আজ রিভিশন" sub="শব্দ বাকি" href="/review" />
      </section>

      <ChapterMap />

      {error ? <p className="card text-bad">{error}</p> : null}
      {!data ? (
        <div className="card h-56 animate-pulse" aria-busy="true" />
      ) : (
        <>
          <div className="grid gap-6 lg:grid-cols-[1.6fr_1fr]">
            <ActivityChart activity={data.activity} />
            <div className="card">
              <h2 className="text-lg font-semibold">আজ যা বাকি</h2>
              {todo.length === 0 ? <p className="bn mt-2 text-good">🏆 আজকের সেশনের সব ধাপ শেষ।</p> : null}
              <ul className="mt-3 space-y-2">
                {todo.slice(0, 5).map((x) => (
                  <NextStep key={x.id} href={x.href} icon={x.icon} text={x.title} />
                ))}
                <NextStep href="/session" icon="▶" text={todo.length > 5 ? `আরও ${bnNum(todo.length - 5)}টা ধাপ: আজকের সেশন` : "আজকের সেশন"} />
              </ul>
            </div>
          </div>

          <SkillsCard userId={user.id} />
          <SpeakingPlanCard userId={user.id} />
          <SpeakingProgressCard userId={user.id} />
          <HardSoundsCard userId={user.id} />
          <ReminderCard />

          <section className="card">
            <h2 className="text-lg font-semibold">দক্ষতা অনুযায়ী অগ্রগতি</h2>
            <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {[
                { href: "/grammar", icon: "🧠", label: "Grammar টপিক", n: user.done.grammar.length, total: data.libraryTotals.grammar },
                { href: "/reading", icon: "📖", label: "গল্প পড়া", n: user.done.reading.length, total: data.libraryTotals.reading },
                { href: "/conversations", icon: "🎭", label: "কথোপকথন", n: user.done.conversation.length, total: data.libraryTotals.conversations },
                { href: "/listening", icon: "🎧", label: "শুনে বোঝা", n: user.done.listening.length, total: data.libraryTotals.listening },
                { href: "/basics", icon: "🔤", label: "শুরুর পাঠ", n: user.done.basics.length, total: data.libraryTotals.basics },
                { href: "/vocab", icon: "🗂️", label: "শব্দের প্যাক", n: user.done.words.length, total: data.libraryTotals.wordPacks },
                { href: "/phrases", icon: "🗨️", label: "কাজের বাক্য", n: user.done.phrases.length, total: data.libraryTotals.phraseGroups },
                { href: "/sounds", icon: "🎙️", label: "উচ্চারণের পাঠ", n: user.done.sounds.length, total: data.libraryTotals.sounds },
                { href: `/lesson/${user.path.lesson}`, icon: "📘", label: "পুরো পাঠ", n: s.daysDone, total: TOTAL_LESSONS },
                { href: "/levels", icon: "🪜", label: "লেভেল পার", n: user.done.level.length, total: data.libraryTotals.levels },
                { href: "/partner", icon: "📞", label: "পার্টনারের সাথে কল", n: user.done.talk.length, total: null, sub: "যত বিষয়ে পুরো কল করেছেন" },
                { href: "/journal", icon: "✍️", label: "ডায়েরিতে লেখা", n: data.journal.entries, total: null, sub: `মোট ${bnNum(data.journal.words)} শব্দ` },
                { href: "/mistakes", icon: "📕", label: "ভুলের খাতায় বাকি", n: user.stats.mistakesOpen ?? 0, total: null, sub: "ঠিক করে বলার অনুশীলন করুন" },
                { href: "/chat", icon: "💬", label: "চ্যাটবটে মেসেজ", n: data.chat.messages, total: null, sub: `${bnNum(data.chat.topics)}টা বিষয়ে কথা বলেছেন` },
              ].map((x) => (
                <Link key={x.href} href={x.href} className="rounded-xl border border-line p-3 transition hover:border-brand">
                  <p className="text-sm text-muted">
                    <span aria-hidden>{x.icon}</span> {x.label}
                  </p>
                  <p className="mt-1 text-2xl font-bold">
                    {bnNum(x.n)}
                    {x.total ? <span className="text-base font-normal text-muted">/{bnNum(x.total)}</span> : null}
                  </p>
                  {x.total ? (
                    <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-paper">
                      <div className="h-full rounded-full bg-good" style={{ width: `${Math.min(100, (x.n / x.total) * 100)}%` }} />
                    </div>
                  ) : (
                    <p className="mt-1 text-xs text-muted">{x.sub}</p>
                  )}
                </Link>
              ))}
            </div>
          </section>

          <section className="card">
            <h2 className="text-lg font-semibold">Badge</h2>
            <p className="text-sm text-muted">
              {bnNum(data.badges.filter((b) => b.earned).length)}/{bnNum(data.badges.length)}টা অর্জিত
            </p>
            <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
              {data.badges.map((b) => (
                <div
                  key={b.id}
                  className={`rounded-2xl border p-3 text-center ${b.earned ? "border-accent/40 bg-accent-soft" : "border-line bg-paper"}`}
                >
                  <p className={`text-3xl ${b.earned ? "" : "opacity-30 grayscale"}`} aria-hidden>
                    {b.icon}
                  </p>
                  <p className={`mt-1 text-sm font-semibold ${b.earned ? "" : "text-muted"}`}>{b.title}</p>
                  <p className="text-xs text-muted">{b.earned ? "✓ অর্জিত" : b.hint}</p>
                </div>
              ))}
            </div>
          </section>

          <div className="grid gap-6 lg:grid-cols-2">
            <TestChart user={user} />
            <div className="card">
              <h2 className="text-lg font-semibold">যে শব্দগুলো বেশি ভুল হয়</h2>
              {data.hardest.length === 0 ? (
                <p className="mt-2 text-muted">এখনো নেই। রিভিশন করলে এখানে কঠিন শব্দগুলো দেখা যাবে।</p>
              ) : (
                <ul className="mt-3 divide-y divide-line">
                  {data.hardest.map((w) => (
                    <li key={w.en} className="flex items-center justify-between py-2">
                      <span>
                        <span className="font-semibold">{w.en}</span>
                        <span className="bn ml-2 text-muted">{w.bn}</span>
                      </span>
                      <span className="text-sm text-muted">
                        ✗ {bnNum(w.wrong)} · ✓ {bnNum(w.right)}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </>
      )}

      <DayTable user={user} />

      <details className="card text-sm">
        <summary className="cursor-pointer font-semibold">প্রোফাইল ও ডেটা</summary>
        <p className="mt-2 text-muted">অন্য ডিভাইসে চালাতে এই কোড ব্যবহার করুন (গোপন রাখুন):</p>
        <code className="mt-1 block truncate rounded-lg bg-paper px-3 py-2">{user.id}</code>
        <div className="mt-4 flex flex-wrap gap-3">
          <button type="button" onClick={signOut} className="btn-ghost">
            এই ডিভাইস থেকে বের হন
          </button>
          <DeleteProfile user={user} onDeleted={signOut} />
        </div>
      </details>
    </div>
  );
}

function Tile({
  icon,
  value,
  label,
  sub,
  highlight,
  href,
}: {
  icon: string;
  value: number | string;
  label: string;
  sub: string;
  highlight?: boolean;
  href?: string;
}) {
  const body = (
    <>
      <p className="text-sm text-muted">
        <span aria-hidden>{icon}</span> {label}
      </p>
      <p className="mt-1 text-3xl font-bold">{typeof value === "number" ? bnNum(value) : value}</p>
      <p className="text-xs text-muted">{sub}</p>
    </>
  );
  const cls = `card p-4 sm:p-4 ${highlight ? "border-accent/40 bg-accent-soft" : ""}`;
  return href ? (
    <Link href={href} className={`${cls} transition hover:border-brand`}>
      {body}
    </Link>
  ) : (
    <div className={cls}>{body}</div>
  );
}

function NextStep({ href, icon, text }: { href: string; icon: string; text: string }) {
  return (
    <li>
      <Link href={href} className="flex items-center gap-3 rounded-xl border border-line p-3 transition hover:border-brand hover:bg-brand-soft">
        <span className="text-xl" aria-hidden>
          {icon}
        </span>
        <span className="font-medium">{text}</span>
        <span className="ml-auto text-brand" aria-hidden>
          →
        </span>
      </Link>
    </li>
  );
}

const shortDate = (date: string) =>
  new Date(`${date}T00:00:00`).toLocaleDateString("bn-BD", { day: "numeric", month: "short" });

/** XP earned per day over the last four weeks: one series, one hue. */
function ActivityChart({ activity }: { activity: Dashboard["activity"] }) {
  const max = Math.max(50, ...activity.map((a) => a.xp));
  const total = activity.reduce((n, a) => n + a.xp, 0);
  const activeDays = activity.filter((a) => a.xp > 0).length;

  return (
    <section className="card">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="text-lg font-semibold">গত ২৮ দিনে প্রতিদিনের XP</h2>
        <p className="text-sm text-muted">
          {bnNum(activeDays)} দিন পড়েছেন · মোট {bnNum(total)} XP
        </p>
      </div>
      <div className="relative mt-4 h-40">
        <div className="absolute inset-x-0 top-0 border-t border-dashed border-line" aria-hidden />
        <span className="absolute -top-2.5 right-0 bg-white pl-1 text-[11px] text-muted">{bnNum(max)}</span>
        <div className="absolute inset-0 flex items-end gap-[2px]" role="img" aria-label={`গত ২৮ দিনে ${bnNum(activeDays)} দিন পড়েছেন, মোট ${bnNum(total)} XP`}>
          {activity.map((a) => (
            <div key={a.date} className="group relative flex h-full flex-1 items-end">
              <div
                className={`w-full rounded-t-[4px] ${a.xp > 0 ? "bg-brand group-hover:bg-brand-dark" : "bg-line"}`}
                style={{ height: a.xp > 0 ? `${Math.max(4, (a.xp / max) * 100)}%` : "2px" }}
              />
              <div className="pointer-events-none absolute bottom-full left-1/2 z-10 mb-1 hidden -translate-x-1/2 rounded-lg bg-ink px-2 py-1 text-xs whitespace-nowrap text-white group-hover:block">
                {shortDate(a.date)}: {bnNum(a.xp)} XP
              </div>
            </div>
          ))}
        </div>
      </div>
      <div className="mt-1 flex justify-between border-t border-line pt-1 text-[11px] text-muted">
        <span>{shortDate(activity[0].date)}</span>
        <span>আজ</span>
      </div>
      <details className="mt-3 text-sm">
        <summary className="cursor-pointer text-muted">টেবিল হিসেবে দেখুন</summary>
        <table className="table-plain mt-2">
          <thead>
            <tr>
              <th>তারিখ</th>
              <th>XP</th>
            </tr>
          </thead>
          <tbody>
            {activity
              .filter((a) => a.xp > 0)
              .map((a) => (
                <tr key={a.date}>
                  <td>{shortDate(a.date)}</td>
                  <td>{bnNum(a.xp)}</td>
                </tr>
              ))}
          </tbody>
        </table>
      </details>
    </section>
  );
}

/** Best score on each test of the full lessons, against the 80% pass line. */
function TestChart({ user }: { user: User }) {
  return (
    <section className="card">
      <h2 className="text-lg font-semibold">পুরো পাঠের টেস্টে সেরা স্কোর</h2>
      <p className="text-sm text-muted">দাগটা ৮০% — এর উপরে মানে প্রস্তুত</p>
      <ul className="mt-4 space-y-2.5">
        {Object.entries(TEST_LESSONS).map(([id, lesson]) => {
          const t = user.tests[id];
          const pct = t ? Math.round((t.best / t.total) * 100) : 0;
          return (
            <li key={id} className="grid grid-cols-[7rem_1fr_4.5rem] items-center gap-3 text-sm">
              <Link href={`/test/${id}`} className="font-medium hover:text-brand">
                {id === "7" ? "Final Test" : `টেস্ট ${bnNum(Number(id))}`} <span className="text-muted">পাঠ {bnNum(lesson)}</span>
              </Link>
              <div className="relative h-3 rounded-full bg-paper" title={t ? `${bnNum(t.best)}/${bnNum(t.total)} · ${bnNum(t.attempts)} বার` : "এখনো দেননি"}>
                <div className="absolute inset-y-0 left-0 rounded-full bg-brand" style={{ width: `${pct}%` }} />
                <div className="absolute inset-y-[-3px] left-[80%] w-0.5 bg-ink/40" aria-hidden />
              </div>
              <span className={`text-right font-semibold ${!t ? "text-muted" : pct >= 80 ? "text-good" : "text-warn"}`}>
                {t ? `${bnNum(pct)}%${pct >= 80 ? " ✓" : ""}` : "—"}
              </span>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

const STATUS = {
  done: { label: "সম্পূর্ণ", cls: "bg-good-soft text-good" },
  partial: { label: "অর্ধেক", cls: "bg-warn-soft text-warn" },
  not_started: { label: "শুরু হয়নি", cls: "bg-paper text-muted" },
} as const;

function DayTable({ user }: { user: User }) {
  return (
    <details className="card">
      <summary className="cursor-pointer text-lg font-semibold">পাঠ ধরে বিস্তারিত হিসাব</summary>
      <div className="mt-4 overflow-x-auto">
        <table className="table-plain">
          <thead>
            <tr>
              <th>পাঠ</th>
              <th>অবস্থা</th>
              <th>ঘণ্টা</th>
              <th>নোট</th>
            </tr>
          </thead>
          <tbody>
            {Array.from({ length: TOTAL_LESSONS }, (_, i) => i + 1).map((d) => {
              const p = user.progress[d];
              const st = STATUS[p?.status ?? "not_started"];
              return (
                <tr key={d}>
                  <td>
                    <Link href={`/lesson/${d}`} className="font-semibold text-brand hover:underline">
                      পাঠ {bnNum(d)}
                    </Link>
                  </td>
                  <td>
                    <span className={`chip ${st.cls}`}>{st.label}</span>
                  </td>
                  <td>{p?.hours != null ? bnNum(p.hours) : "—"}</td>
                  <td className="bn max-w-xs truncate text-muted">{p?.note || ""}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </details>
  );
}

function DeleteProfile({ user, onDeleted }: { user: User; onDeleted: () => void }) {
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);

  if (!confirming) {
    return (
      <button type="button" onClick={() => setConfirming(true)} className="btn-ghost text-bad">
        প্রোফাইল মুছে ফেলুন
      </button>
    );
  }
  return (
    <div className="w-full rounded-xl border border-bad/30 bg-bad-soft p-3">
      <p className="font-semibold text-bad">সব অগ্রগতি, শব্দ আর স্কোর চিরতরে মুছে যাবে। নিশ্চিত?</p>
      <div className="mt-2 flex gap-2">
        <button
          type="button"
          disabled={busy}
          className="btn-bad"
          onClick={() => {
            setBusy(true);
            deleteUser(user.id)
              .then(onDeleted)
              .catch((e: unknown) => {
                setProblem(e instanceof Error ? e.message : "মোছা যায়নি");
                setBusy(false);
              });
          }}
        >
          হ্যাঁ, মুছে ফেলুন
        </button>
        <button type="button" onClick={() => setConfirming(false)} className="btn-ghost">
          না
        </button>
      </div>
      {problem ? <p className="mt-2 text-bad">{problem}</p> : null}
    </div>
  );
}
