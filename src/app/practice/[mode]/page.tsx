import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Dictation } from "@/components/Dictation";
import { PageHeader } from "@/components/PageHeader";
import { SentenceBuilder } from "@/components/SentenceBuilder";
import { WordPractice } from "@/components/WordPractice";

const modes = {
  words: {
    icon: "🃏",
    title: "শব্দ কার্ড",
    body: "যা শিখেছেন তা থেকে এলোমেলো ২০টা শব্দ। বাংলা দেখে ইংরেজি মনে করুন, তারপর উল্টে মিলিয়ে নিন।",
  },
  sentence: {
    icon: "🧱",
    title: "বাক্য সাজাও",
    body: "এলোমেলো শব্দগুলো ঠিক ক্রমে সাজিয়ে বাক্য বানান। এতে ইংরেজি বাক্যের গঠন (Subject + Verb + Object) মাথায় বসে যায়।",
  },
  listen: {
    icon: "🎧",
    title: "শুনে লেখো (Dictation)",
    body: "বাক্যটা শুনে টাইপ করুন। প্রথমে ধীরে, পরে স্বাভাবিক গতিতে — কেউ ইংরেজিতে বললে বোঝার অভ্যাস এভাবেই তৈরি হয়।",
  },
} as const;

type Mode = keyof typeof modes;
const isMode = (m: string): m is Mode => m in modes;

export async function generateMetadata({ params }: PageProps<"/practice/[mode]">): Promise<Metadata> {
  const { mode } = await params;
  return { title: isMode(mode) ? modes[mode].title : "অনুশীলন" };
}

export default async function PracticeModePage({ params }: PageProps<"/practice/[mode]">) {
  const { mode } = await params;
  if (!isMode(mode)) notFound();
  const info = modes[mode];

  return (
    <div className="space-y-6">
      <PageHeader path={`/practice/${mode}`} icon={info.icon} title={info.title} intro={info.body} />

      {mode === "words" ? <WordPractice /> : mode === "sentence" ? <SentenceBuilder /> : <Dictation />}

      <p className="bn text-sm text-muted">💡 প্রোফাইল খোলা থাকলে প্রতিটা সঠিক উত্তরে XP পাবেন (অনুশীলন থেকে দিনে সর্বোচ্চ ১০০ XP)।</p>
    </div>
  );
}
