import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Dictation } from "@/components/Dictation";
import { PageHeader } from "@/components/PageHeader";
import { SentenceBuilder } from "@/components/SentenceBuilder";
import { WordPractice } from "@/components/WordPractice";

const modes = {
  words: { title: "শব্দ কার্ড", body: "যা শিখেছেন তা থেকে এলোমেলো ২০টা শব্দ। বাংলা দেখে ইংরেজিটা জোরে বলুন, তারপর উল্টে মিলিয়ে নিন।", Practice: WordPractice },
  sentence: { title: "বাক্য সাজাও", body: "এলোমেলো শব্দ ঠিক ক্রমে সাজান। ইংরেজিতে কে করে, কী করে, কাকে করে, এই ক্রমটা এতে অভ্যাস হয়ে যায়।", Practice: SentenceBuilder },
  listen: { title: "শুনে লেখো", body: "বাক্যটা শুনে হুবহু লিখুন। প্রথমে ধীরে শুনলেও চলবে, পরে স্বাভাবিক গতিতে। কান তৈরি করার সবচেয়ে কাজের অনুশীলন এটা।", Practice: Dictation },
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
  const { title, body, Practice } = modes[mode];
  return (
    <>
      <PageHeader path={`/practice/${mode}`} title={title} intro={body} />
      <Practice />
    </>
  );
}
