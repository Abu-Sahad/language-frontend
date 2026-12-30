"use client";

import Link from "next/link";
import { Icon } from "@/components/Icon";
import { useLearner } from "@/components/LearnerProvider";
import { NeedProfile } from "@/components/NeedProfile";
import { PageHeader } from "@/components/PageHeader";
import { bnNum as bn } from "@/lib/bn";
import type { User } from "@/lib/types";

const FINAL_TEST = "7";
const PASS = 0.8;
const INTRO = "প্রথম ৩১টা অধ্যায়ের (Starter থেকে B1−) শেষে যে Final Test, তাতে ৮০% পেলে এখানে আপনার নামে সার্টিফিকেট হবে। প্রিন্ট করতে বা PDF রাখতে পারবেন।";

export default function CertificatePage() {
  const { user, loading } = useLearner();
  if (loading) return <div className="h-96 animate-pulse rounded-2xl bg-paper" aria-busy="true" />;
  const final = user?.tests[FINAL_TEST];
  if (user && final && final.best / final.total >= PASS) return <Certificate user={user} />;
  return (
    <>
      <PageHeader path="/certificate" title="সার্টিফিকেট" intro={INTRO} />
      {user ? <NotYet user={user} /> : <NeedProfile why="সার্টিফিকেট হবে আপনার নামে।" />}
    </>
  );
}

function NotYet({ user }: { user: User }) {
  const final = user.tests[FINAL_TEST];
  const steps = [
    { ok: user.stats.daysDone >= 40, text: `৪৫টা বড় পাঠের অন্তত ৪০টা শেষ (এখন ${bn(user.stats.daysDone)}টা)`, href: "/levels" },
    { ok: [1, 2, 3, 4, 5, 6].every((t) => !!user.tests[t]), text: "মাঝের ছয়টা রিভিশন টেস্ট দেওয়া", href: "/dashboard" },
    { ok: false, text: final ? `Final Test-এ ৮০% (আপনার সেরা ${bn(Math.round((final.best / final.total) * 100))}%)` : "Final Test-এ ৮০% পাওয়া", href: "/test/7" },
  ];
  return (
    <section aria-labelledby="todo">
      <h2 id="todo" className="text-xl">
        আপনার যা বাকি
      </h2>
      <ol className="mt-3 max-w-2xl border-t-[1.5px] border-line">
        {steps.map((s) => (
          <li key={s.text} className="border-b-[1.5px] border-line last:border-transparent">
            <Link href={s.href} className="flex items-center gap-3.5 py-3 text-lg hover:bg-soft">
              <span className={`grid size-9 shrink-0 place-items-center rounded-lg border-[1.5px] ${s.ok ? "border-flag bg-flag" : "border-edge bg-white"}`}>{s.ok ? <Icon name="check" /> : null}</span>
              <span className="flex-1">{s.text}</span>
              <Icon name="arrow-right" />
            </Link>
          </li>
        ))}
      </ol>
    </section>
  );
}

/** One page flag for each level of the first part, hanging from the top edge. */
const FLAGS = ["Starter", "A1", "A2", "B1−"];

function Certificate({ user }: { user: User }) {
  const final = user.tests[FINAL_TEST];
  const pct = Math.round((final.best / final.total) * 100);
  const passed = [1, 2, 3, 4, 5, 6].filter((t) => {
    const r = user.tests[t];
    return !!r && r.best / r.total >= PASS;
  }).length;
  const date = new Date(final.takenAt).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });

  return (
    <>
      <div className="no-print mb-5 flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl">অভিনন্দন! Starter থেকে B1− পার করেছেন।</h1>
        <button type="button" className="btn-primary" onClick={() => window.print()}>
          <Icon name="print" />
          প্রিন্ট করুন বা PDF রাখুন
        </button>
      </div>

      <article lang="en" className="certificate relative mx-auto flex aspect-[1.414] max-w-4xl flex-col items-center justify-center overflow-hidden border-2 border-ink bg-white text-center">
        <div className="absolute top-0 right-6 flex gap-1.5 sm:right-10" aria-hidden>
          {FLAGS.map((f, i) => (
            <span key={f} data-l={i} className="rounded-b-lg bg-flag px-2 pt-3 pb-1.5 text-xs font-bold sm:px-3 sm:pt-6 sm:pb-2 sm:text-base">
              {f}
            </span>
          ))}
        </div>
        <p className="absolute top-3 left-6 font-bold sm:top-6 sm:left-10 sm:text-xl">English45</p>
        <p className="text-lg font-bold sm:text-3xl">Certificate</p>
        <p className="mt-2 text-sm text-muted sm:mt-6 sm:text-lg">This is to certify that</p>
        <p className="ruled mt-1 w-full text-3xl font-bold sm:mt-2 sm:text-6xl">{user.name}</p>
        <p className="mt-2 max-w-2xl px-6 text-xs leading-relaxed sm:mt-6 sm:text-lg">
          has passed the final test of the first part of the course, <b>Chapters 1 to 31, Starter to B1−</b>, with <b>{pct}%</b>
          {passed ? (
            <>
              {" "}
              and {passed} of its 6 revision tests with 80% or more
            </>
          ) : null}
          .
        </p>
        <p className="mt-2 text-sm font-bold sm:mt-8 sm:text-lg">{date}</p>
      </article>

      <section className="no-print mt-10 max-w-3xl">
        <h2 className="text-xl">এরপর Chapter 32, B1</h2>
        <p className="mt-1">একই নিয়মে চলুন: রোজ একটু রিভিশন, দুই-তিনটা নতুন পাঠ, আর সপ্তাহে অন্তত তিন দিন মুখে ইংরেজি বলা।</p>
        <Link href="/chapter/32" className="btn-primary mt-4">
          Chapter 32 খুলুন
          <Icon name="arrow-right" />
        </Link>
      </section>
    </>
  );
}
