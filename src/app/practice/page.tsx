import type { Metadata } from "next";
import Link from "next/link";
import { Dictation } from "@/components/Dictation";
import { SentenceBuilder } from "@/components/SentenceBuilder";
import { WordPractice } from "@/components/WordPractice";
import { HubGroups, HubHeader } from "@/components/Hub";
import { PRACTICE } from "@/lib/siteMap";

export const metadata: Metadata = { title: "অনুশীলন" };

const modes = {
  words: {
    label: "🃏 শব্দ কার্ড",
    title: "শব্দ কার্ড",
    body: "যা শিখেছেন তা থেকে এলোমেলো ২০টা শব্দ। বাংলা দেখে ইংরেজি মনে করুন, তারপর উল্টে মিলিয়ে নিন।",
  },
  sentence: {
    label: "🧱 বাক্য সাজাও",
    title: "বাক্য সাজাও",
    body: "এলোমেলো শব্দগুলো ঠিক ক্রমে সাজিয়ে বাক্য বানান। এতে ইংরেজি বাক্যের গঠন (Subject + Verb + Object) মাথায় বসে যায়।",
  },
  listen: {
    label: "🎧 শুনে লেখো",
    title: "শুনে লেখো (Dictation)",
    body: "বাক্যটা শুনে টাইপ করুন। প্রথমে ধীরে, পরে স্বাভাবিক গতিতে — কেউ ইংরেজিতে বললে বোঝার অভ্যাস এভাবেই তৈরি হয়।",
  },
} as const;

type Mode = keyof typeof modes;

export default async function PracticePage({ searchParams }: PageProps<"/practice">) {
  const raw = (await searchParams).mode;
  if (typeof raw !== "string" || !(raw in modes)) return <PracticeHub />;
  const mode = raw as Mode;
  const info = modes[mode];

  return (
    <div className="space-y-6">
      <header>
        <nav className="text-sm text-muted" aria-label="আপনি এখানে">
          <Link href="/practice" className="hover:text-brand hover:underline">
            🎯 অনুশীলন
          </Link>{" "}
          › {info.title}
        </nav>
        <h1 className="mt-1 text-3xl font-bold sm:text-4xl">{info.title}</h1>
        <p className="bn mt-2 max-w-3xl text-lg text-muted">{info.body}</p>
      </header>

      <nav className="inline-flex flex-wrap gap-1 rounded-2xl bg-line/60 p-1" aria-label="অনুশীলনের ধরন">
        {(Object.keys(modes) as Mode[]).map((m) => (
          <Link
            key={m}
            href={`/practice?mode=${m}`}
            className={m === mode ? "tab-active" : "tab"}
            aria-current={m === mode ? "page" : undefined}
            scroll={false}
          >
            {modes[m].label}
          </Link>
        ))}
      </nav>

      {mode === "words" ? <WordPractice /> : mode === "sentence" ? <SentenceBuilder /> : <Dictation />}

      <p className="bn text-sm text-muted">
        💡 প্রোফাইল খোলা থাকলে প্রতিটা সঠিক উত্তরে XP পাবেন (অনুশীলন থেকে দিনে সর্বোচ্চ ১০০ XP)।
      </p>
    </div>
  );
}

function PracticeHub() {
  return (
    <div className="space-y-10">
      <HubHeader
        section="practice"
        title="অনুশীলন: যা শিখলেন, তা ব্যবহার করুন"
        intro="এখানে নতুন পাঠ নেই — এগুলো টুল, যা দিয়ে শেখা জিনিস মুখে আনবেন, মনে রাখবেন আর ভুল ঠিক করবেন। প্রতিটার পাশে লেখা আছে কখন কাজে লাগে।"
      />

      <Link
        href="/session"
        className="card flex flex-wrap items-center justify-between gap-3 border-brand/40 bg-brand-soft transition hover:-translate-y-0.5 hover:shadow-md"
      >
        <span className="bn">
          <b>▶ কোনটা করবেন বুঝতে পারছেন না?</b> “আজকের সেশন” রোজকার দরকারি টুলগুলো একটার পর একটা ক্রম ধরে চালায় (প্রায় ১ ঘণ্টা)।
        </span>
        <span className="font-semibold text-brand">সেশন শুরু করুন →</span>
      </Link>

      <HubGroups groups={PRACTICE} />
    </div>
  );
}
