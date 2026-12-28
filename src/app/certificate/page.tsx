"use client";

import Link from "next/link";
import { bnNum } from "@/lib/bn";
import { useLearner } from "@/components/LearnerProvider";
import type { User } from "@/lib/types";

const FINAL_TEST = "7";
const PASS = 0.8;

export default function CertificatePage() {
  const { user, loading } = useLearner();

  if (loading) return <div className="card h-96 animate-pulse" aria-busy="true" />;
  if (!user) {
    return (
      <div className="card mx-auto max-w-xl text-center">
        <p className="text-5xl" aria-hidden>
          🎓
        </p>
        <h1 className="mt-2 text-2xl font-bold">সার্টিফিকেট</h1>
        <p className="mt-2 text-muted">প্রোফাইল খুলে B1− পর্যন্ত পাঠ শেষ করে Final Test-এ ৮০% পেলে এখানে আপনার নামে সার্টিফিকেট পাবেন।</p>
        <Link href="/" className="btn-primary mt-4">
          শুরু করুন
        </Link>
      </div>
    );
  }

  const final = user.tests[FINAL_TEST];
  const earned = !!final && final.best / final.total >= PASS;
  return earned ? <Certificate user={user} /> : <NotYet user={user} />;
}

function NotYet({ user }: { user: User }) {
  const final = user.tests[FINAL_TEST];
  const steps = [
    { ok: user.stats.daysDone >= 40, text: `৪৫টা পাঠের মধ্যে অন্তত ৪০টা সম্পূর্ণ (এখন ${bnNum(user.stats.daysDone)})`, href: "/levels" },
    {
      ok: [1, 2, 3, 4, 5, 6].every((t) => !!user.tests[t]),
      text: "৬টা রিভিশন টেস্ট দেওয়া",
      href: "/dashboard",
    },
    {
      ok: false,
      text: final ? `Final Test-এ ৮০% (আপনার সেরা ${bnNum(Math.round((final.best / final.total) * 100))}%)` : "Final Test-এ ৮০% পাওয়া",
      href: "/test/7",
    },
  ];

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div className="card text-center">
        <p className="text-5xl" aria-hidden>
          🎓
        </p>
        <h1 className="page-title mt-2">সার্টিফিকেট এখনো বাকি</h1>
        <p className="bn mt-2 text-muted">
          Final Test-এ ৮০% বা বেশি পেলেই আপনার নামে সার্টিফিকেট তৈরি হবে — প্রিন্ট বা PDF করে রাখতে পারবেন।
        </p>
      </div>
      <ol className="card space-y-3">
        {steps.map((s) => (
          <li key={s.text}>
            <Link href={s.href} className="flex items-center gap-3 rounded-xl border border-line p-3 hover:border-brand">
              <span
                className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-sm font-bold ${
                  s.ok ? "bg-good text-white" : "bg-paper text-muted"
                }`}
              >
                {s.ok ? "✓" : "•"}
              </span>
              <span className="bn">{s.text}</span>
            </Link>
          </li>
        ))}
      </ol>
    </div>
  );
}

function Certificate({ user }: { user: User }) {
  const final = user.tests[FINAL_TEST];
  const pct = Math.round((final.best / final.total) * 100);
  const weeklyPassed = [1, 2, 3, 4, 5, 6].filter((t) => {
    const r = user.tests[t];
    return !!r && r.best / r.total >= PASS;
  }).length;
  const date = new Date(final.takenAt).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });

  return (
    <div className="space-y-4">
      <div className="no-print flex flex-wrap items-center justify-between gap-3">
        <p className="font-semibold text-good">🎉 অভিনন্দন! আপনি কোর্সের প্রথম অংশ (শূন্য থেকে B1−) সফলভাবে শেষ করেছেন।</p>
        <button type="button" className="btn-primary" onClick={() => window.print()}>
          🖨️ প্রিন্ট / PDF সেভ করুন
        </button>
      </div>

      <article className="certificate relative mx-auto aspect-[1.414] max-w-4xl overflow-hidden rounded-2xl border-[10px] border-double border-brand bg-white p-8 text-center shadow-lg sm:p-14">
        <div aria-hidden className="absolute -top-20 -left-20 h-56 w-56 rounded-full bg-brand-soft" />
        <div aria-hidden className="absolute -right-20 -bottom-20 h-56 w-56 rounded-full bg-violet-soft" />
        <div className="relative flex h-full flex-col items-center justify-center">
          <p className="text-sm font-semibold tracking-[0.3em] text-brand uppercase">English45</p>
          <h1 className="mt-3 text-3xl font-bold sm:text-5xl">Certificate of Completion</h1>
          <p className="mt-6 text-muted">This is to certify that</p>
          <p className="mt-2 border-b-2 border-line px-8 pb-2 text-3xl font-bold text-brand sm:text-5xl">{user.name}</p>
          <p className="mt-5 max-w-xl text-lg">
            has successfully completed the <strong>Zero to Medium English Programme</strong>, including its lessons,
            revision tests and the final test.
          </p>
          <div className="mt-8 flex flex-wrap justify-center gap-8 text-sm">
            <div>
              <p className="text-2xl font-bold">{pct}%</p>
              <p className="text-muted">Final test</p>
            </div>
            <div>
              <p className="text-2xl font-bold">{weeklyPassed}/6</p>
              <p className="text-muted">Revision tests passed</p>
            </div>
            <div>
              <p className="text-2xl font-bold">{user.stats.xp}</p>
              <p className="text-muted">XP earned</p>
            </div>
            <div>
              <p className="text-2xl font-bold">A2</p>
              <p className="text-muted">Level reached</p>
            </div>
          </div>
          <p className="mt-8 text-sm text-muted">{date}</p>
        </div>
      </article>

      <div className="no-print card">
        <h2 className="text-lg font-semibold">এরপর কী?</h2>
        <p className="bn mt-1 text-muted">
          A2 থেকে B1-এ যেতে একই রুটিন চালিয়ে যান: প্রতিদিন রিভিশন, একটা গল্প বা কথোপকথন, ডায়েরিতে লেখা, আর সপ্তাহে ৩ দিন কারো সাথে ১৫ মিনিট ইংরেজিতে কথা।
        </p>
        <div className="mt-3 flex flex-wrap gap-2">
          <Link href="/reading" className="btn-ghost">
            📖 গল্প পড়ুন
          </Link>
          <Link href="/conversations" className="btn-ghost">
            🎭 কথোপকথন
          </Link>
          <Link href="/journal" className="btn-ghost">
            ✍️ ডায়েরি
          </Link>
        </div>
      </div>
    </div>
  );
}
