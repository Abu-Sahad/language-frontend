"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Bar } from "@/components/Bar";
import { ChapterMap } from "@/components/ChapterMap";
import { Figures } from "@/components/Figures";
import { HardSoundsCard } from "@/components/HardSounds";
import { Icon, type IconName } from "@/components/Icon";
import { useLearner } from "@/components/LearnerProvider";
import { NeedProfile } from "@/components/NeedProfile";
import { PageHeader } from "@/components/PageHeader";
import { ReminderCard } from "@/components/Reminders";
import { SkillsCard } from "@/components/SkillsCard";
import { SpeakButton } from "@/components/SpeakButton";
import { ColumnChart, shortDate } from "@/components/SpeakingCharts";
import { SpeakingProgressCard } from "@/components/SpeakingProgress";
import { deleteUser, getDashboard } from "@/lib/api";
import { bnNum as bn } from "@/lib/bn";
import type { Badge, Dashboard, User } from "@/lib/types";

/** The full lessons, spread over chapters 6–31, and the ones that end with a test. */
const TOTAL_LESSONS = 45;
const TEST_LESSONS: Record<number, number> = { 1: 7, 2: 14, 3: 21, 4: 28, 5: 35, 6: 42, 7: 45 };

export default function DashboardPage() {
  const { user, loading } = useLearner();
  if (loading) return <div className="h-64 animate-pulse rounded-2xl bg-paper" aria-busy="true" />;
  if (!user)
    return (
      <>
        <PageHeader path="/dashboard" title="আমার খাতা" intro="কতদূর এলেন, কোন শব্দ শিখলেন, কোন টেস্টে কত পেলেন।" />
        <NeedProfile why="অগ্রগতির হিসাব আপনার নামে জমা থাকে।" />
      </>
    );
  return <Board key={user.id} user={user} />;
}

function Board({ user }: { user: User }) {
  const [data, setData] = useState<Dashboard | null>(null);
  const [error, setError] = useState<string | null>(null);
  const s = user.stats;

  useEffect(() => {
    let alive = true;
    getDashboard(user.id)
      .then((d) => alive && setData(d))
      .catch((e: unknown) => alive && setError(e instanceof Error ? e.message : "লোড হয়নি"));
    return () => {
      alive = false;
    };
  }, [user.id, s.xp]);

  return (
    <>
      <PageHeader path="/dashboard" title={`${user.name}-এর খাতা`} line={false}>
        <div className="mt-4 max-w-md">
          <p className="flex justify-between gap-4 font-bold">
            XP স্তর {bn(s.level)}
            <span className="font-normal text-muted">পরের স্তরে আর {bn(s.levelSize - s.levelXp)} XP</span>
          </p>
          <Bar value={s.levelXp / s.levelSize} label="পরের স্তরের অগ্রগতি" fill="bg-flag" className="mt-1.5 h-3.5" />
        </div>
      </PageHeader>
      <div className="space-y-14">
        <Figures
          label="সংক্ষেপে"
          items={[
            { label: "পরপর পড়েছেন", value: `${bn(s.streak)} দিন`, sub: `সবচেয়ে বেশি ${bn(s.bestStreak)} দিন` },
            { label: "অধ্যায় শেষ", value: bn(user.done.chapter?.length ?? 0), sub: user.path.chapter ? `এখন Chapter ${user.path.chapter}` : user.path.level === null ? "পুরো কোর্স শেষ" : "এবার লেভেল-আপ টেস্ট", href: "/levels" },
            { label: "মোট XP", value: bn(s.xp) },
            { label: "শব্দ শেখা", value: bn(s.wordsLearned), sub: `ধরেছেন ${bn(s.wordsStarted)}টা`, href: "/words" },
            { label: "শব্দ পাকা", value: bn(s.wordsMastered), sub: "এক মাস পরেও মনে আছে" },
            { label: "আজ রিভিশন", value: `${bn(s.wordsDue)}টা`, sub: "শব্দ বাকি", href: "/review" },
          ]}
        />
        <ChapterMap />
        {error ? <p className="text-bad">{error}</p> : null}
        {data ? <Parts user={user} data={data} /> : error ? null : <div className="h-56 animate-pulse rounded-2xl bg-paper" aria-busy="true" />}
        <ReminderCard />
        <div className="border-b-[1.5px] border-ink">
          <Lessons user={user} />
          <Account user={user} />
        </div>
      </div>
    </>
  );
}

function Parts({ user, data }: { user: User; data: Dashboard }) {
  const days = data.activity.filter((a) => a.xp > 0);
  const total = days.reduce((n, a) => n + a.xp, 0);
  return (
    <>
      <div className="grid gap-x-12 gap-y-12 lg:grid-cols-2">
        <section aria-labelledby="xp-h" className="min-w-0">
          <h2 id="xp-h" className="text-xl">
            গত ২৮ দিন
          </h2>
          <p className="mb-3 text-sm text-muted">{days.length ? `${bn(days.length)} দিন পড়েছেন, মোট ${bn(total)} XP` : "এখনো কিছু জমা হয়নি। একটা পাঠ শেষ করলেই এখানে প্রথম দাগটা উঠবে।"}</p>
          {days.length ? <ColumnChart points={data.activity.map((a) => ({ date: a.date, value: a.xp }))} from={data.activity[0].date} to={data.activity.at(-1)!.date} label="XP" height={180} /> : null}
          {days.length ? (
            <details className="mt-2 text-sm">
              <summary className="font-bold text-muted hover:text-ink">ছকে দেখুন</summary>
              <table className="table-plain mt-2 max-w-xs">
                <thead>
                  <tr>
                    <th>তারিখ</th>
                    <th>XP</th>
                  </tr>
                </thead>
                <tbody>
                  {days.map((a) => (
                    <tr key={a.date}>
                      <td>{shortDate(a.date)}</td>
                      <td>{bn(a.xp)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </details>
          ) : null}
        </section>
        <Tests user={user} />
      </div>

      <Finished user={user} data={data} />
      <div className="grid gap-x-12 gap-y-12 lg:grid-cols-2">
        <SkillsCard userId={user.id} />
        <section aria-labelledby="hard-h">
          <h2 id="hard-h" className="text-xl">
            যে শব্দগুলো বেশি ভুল হয়
          </h2>
          {data.hardest.length ? (
            <ul className="mt-3 border-t-[1.5px] border-ink">
              {data.hardest.map((w) => (
                <li key={w.en} className="flex items-center gap-3 border-b-[1.5px] border-line py-1.5">
                  <SpeakButton text={w.en} />
                  <span className="min-w-0 flex-1 leading-snug">
                    <b className="text-lg">{w.en}</b> <span className="text-muted">{w.bn}</span>
                  </span>
                  <span className="shrink-0 text-sm text-muted">{bn(w.wrong)} বার ভুল</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-1 text-muted">এখনো নেই। রিভিশন করলে কঠিন শব্দগুলো এখানে জমবে।</p>
          )}
        </section>
      </div>
      <SpeakingProgressCard userId={user.id} />
      <HardSoundsCard userId={user.id} />
      <Badges badges={data.badges} />
    </>
  );
}

/** How much of each kind of lesson is finished. */
function Finished({ user, data }: { user: User; data: Dashboard }) {
  const t = data.libraryTotals;
  const d = user.done;
  const rows: { href: string; label: string; n: number; total: number }[] = [
    { href: "/grammar", label: "Grammar", n: d.grammar.length, total: t.grammar },
    { href: "/vocab", label: "শব্দের প্যাক", n: d.words.length, total: t.wordPacks },
    { href: "/sounds", label: "উচ্চারণ", n: d.sounds.length, total: t.sounds },
    { href: "/listening", label: "শুনে বোঝা", n: d.listening.length, total: t.listening },
    { href: "/reading", label: "গল্প", n: d.reading.length, total: t.reading },
    { href: "/conversations", label: "কথোপকথন", n: d.conversation.length, total: t.conversations },
    { href: "/phrases", label: "দরকারি বাক্য", n: d.phrases.length, total: t.phraseGroups },
    { href: "/levels", label: "লেভেল-আপ টেস্ট", n: d.level.length, total: t.levels },
  ];
  const extra = [
    d.talk.length ? `পার্টনারের সাথে ${bn(d.talk.length)}টা বিষয়ে পুরো কথা` : null,
    data.journal.entries ? `ডায়েরিতে ${bn(data.journal.entries)}টা লেখা, ${bn(data.journal.words)} শব্দ` : null,
    data.chat.messages ? `চ্যাটে ${bn(data.chat.messages)}টা মেসেজ` : null,
  ].filter(Boolean);
  return (
    <section aria-labelledby="finished-h">
      <h2 id="finished-h" className="text-xl">
        যা যা শেষ করেছেন
      </h2>
      <ul className="mt-3 grid gap-x-12 border-t-[1.5px] border-ink md:grid-cols-2">
        {rows.map((x) => (
          <li key={x.href} className="grid grid-cols-[8.5rem_1fr_4.5rem] items-center gap-3 border-b-[1.5px] border-line py-2.5">
            <Link href={x.href} className="font-bold hover:underline">
              {x.label}
            </Link>
            <Bar value={x.total ? x.n / x.total : 0} label={x.label} fill="bg-flag" className="h-2.5" />
            <span className="text-right text-sm">
              <b>{bn(x.n)}</b>/{bn(x.total)}
            </span>
          </li>
        ))}
      </ul>
      {extra.length ? <p className="mt-3">{extra.join(", ")}।</p> : null}
    </section>
  );
}

/** Best score on each test of the full lessons, against the 80% pass line. */
function Tests({ user }: { user: User }) {
  return (
    <section aria-labelledby="tests-h">
      <h2 id="tests-h" className="text-xl">
        রিভিশন টেস্টে সেরা ফল
      </h2>
      <p className="mb-3 text-sm text-muted">দাগটা ৮০%, এর ওপরে মানে পাস</p>
      <ul className="border-t-[1.5px] border-ink">
        {Object.entries(TEST_LESSONS).map(([id, lesson]) => {
          const t = user.tests[id];
          const pct = t ? Math.round((t.best / t.total) * 100) : 0;
          return (
            <li key={id} className="grid grid-cols-[8.5rem_1fr_3.5rem] items-center gap-3 border-b-[1.5px] border-line py-2">
              <Link href={`/test/${id}`} className="leading-tight font-bold hover:underline">
                {id === "7" ? "Final Test" : `টেস্ট ${bn(Number(id))}`}
                <span className="block text-sm font-normal text-muted">পাঠ {bn(lesson)}</span>
              </Link>
              <span className="relative">
                <Bar value={pct / 100} label={`টেস্ট ${id}`} fill={pct >= 80 ? "bg-good" : "bg-flag"} className="h-3" />
                <span className="absolute -inset-y-1 left-[80%] w-[1.5px] bg-ink" aria-hidden />
              </span>
              <span className={`text-right text-sm font-bold ${pct >= 80 ? "text-good" : t ? "" : "text-muted"}`}>{t ? `${bn(pct)}%` : "বাকি"}</span>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

const STAMP: Record<string, IconName> = {
  "first-step": "check",
  "first-chapter": "book",
  "streak-7": "flame",
  "streak-30": "flame",
  "words-100": "words",
  "words-300": "words",
  "word-packs": "cards",
  perfect: "star",
  halfway: "map",
  writer: "pencil",
  chatter: "chat",
  reader: "book",
  grammar: "bulb",
  "hours-50": "clock",
  finisher: "trophy",
  "clear-voice": "mic",
  "talker-7": "phone",
  "chapters-10": "chapters",
  "chapters-all": "trophy",
};

/** Stamps, as a teacher puts them in a notebook: the earned ones first. */
function Badges({ badges }: { badges: Badge[] }) {
  const list = [...badges].sort((a, b) => Number(b.earned) - Number(a.earned));
  return (
    <section aria-labelledby="badges-h">
      <h2 id="badges-h" className="text-xl">
        সিল <span className="font-normal text-muted">{bn(badges.length)}টার {bn(badges.filter((b) => b.earned).length)}টা পেয়েছেন</span>
      </h2>
      <ul className="mt-4 grid gap-x-8 gap-y-5 sm:grid-cols-2 lg:grid-cols-3">
        {list.map((b) => (
          <li key={b.id} className="flex items-center gap-3.5">
            <span
              className={`grid size-14 shrink-0 place-items-center rounded-full border-2 ${b.earned ? "border-ink bg-flag" : "border-dashed border-muted/50 text-muted/60"}`}
            >
              <Icon name={STAMP[b.id] ?? "flag"} className="size-6" />
            </span>
            <span className="leading-snug">
              <b className={b.earned ? "" : "text-muted"}>{b.title}</b>
              <span className="block text-sm text-muted">{b.earned ? "পেয়েছেন" : b.hint}</span>
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}

const STATUS = { done: "শেষ", partial: "কিছুটা", not_started: "বাকি" } as const;

function Lessons({ user }: { user: User }) {
  return (
    <details className="group border-t-[1.5px] border-ink">
      <summary className="flex list-none items-center justify-between gap-3 py-3 font-bold">
        ৪৫টা বড় পাঠের হিসাব
        <Icon name="down" className="transition group-open:rotate-180" />
      </summary>
      <div className="overflow-x-auto pb-4">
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
              const status = p?.status ?? "not_started";
              return (
                <tr key={d}>
                  <td className="whitespace-nowrap">
                    <Link href={`/lesson/${d}`} className="link">
                      পাঠ {bn(d)}
                    </Link>
                  </td>
                  <td className={status === "done" ? "font-bold text-good" : status === "partial" ? "" : "text-muted"}>{STATUS[status]}</td>
                  <td>{p?.hours != null ? bn(p.hours) : "–"}</td>
                  <td className="max-w-xs truncate">{p?.note || ""}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </details>
  );
}

function Account({ user }: { user: User }) {
  const { signOut } = useLearner();
  const [copied, setCopied] = useState(false);
  return (
    <details className="group border-t-[1.5px] border-ink">
      <summary className="flex list-none items-center justify-between gap-3 py-3 font-bold">
        আপনার কোড ও প্রোফাইল
        <Icon name="down" className="transition group-open:rotate-180" />
      </summary>
      <div className="max-w-xl pb-5">
        <p>অন্য ফোন বা কম্পিউটারে চালাতে এই কোডটা দিন। কাউকে দেখাবেন না।</p>
        <div className="mt-2 flex items-center gap-2">
          <code className="min-w-0 flex-1 truncate rounded-lg bg-paper px-3 py-2">{user.id}</code>
          <button type="button" className="btn-ghost" onClick={() => void navigator.clipboard?.writeText(user.id).then(() => setCopied(true), () => {})}>
            <Icon name={copied ? "check" : "copy"} />
            {copied ? "কপি হয়েছে" : "কপি"}
          </button>
        </div>
        <div className="mt-5 flex flex-wrap gap-2">
          <button type="button" onClick={signOut} className="btn-ghost">
            এই ডিভাইস থেকে বের হই
          </button>
          <DeleteProfile user={user} onDeleted={signOut} />
        </div>
      </div>
    </details>
  );
}

function DeleteProfile({ user, onDeleted }: { user: User; onDeleted: () => void }) {
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);

  if (!confirming)
    return (
      <button type="button" onClick={() => setConfirming(true)} className="px-3 font-bold text-bad hover:underline">
        প্রোফাইল মুছে ফেলি
      </button>
    );
  return (
    <div className="w-full rounded-xl bg-bad-soft p-4">
      <p className="font-bold">সব অগ্রগতি, শব্দ আর স্কোর চিরতরে মুছে যাবে। নিশ্চিত?</p>
      <div className="mt-3 flex gap-2">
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
          হ্যাঁ, মুছে ফেলি
        </button>
        <button type="button" onClick={() => setConfirming(false)} className="btn-ghost">
          না, থাক
        </button>
      </div>
      {problem ? <p className="mt-2 text-bad">{problem}</p> : null}
    </div>
  );
}
