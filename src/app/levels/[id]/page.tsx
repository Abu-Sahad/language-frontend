import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { cache } from "react";
import { LessonQuiz } from "@/components/LessonQuiz";
import { PageHeader } from "@/components/PageHeader";
import { getLevels } from "@/lib/api";

const bn = (n: number) => n.toLocaleString("bn-BD");

const load = cache(async (id: string) => {
  const level = (await getLevels()).find((l) => String(l.id) === id);
  if (!level) notFound();
  return level;
});

export async function generateMetadata({ params }: PageProps<"/levels/[id]">): Promise<Metadata> {
  const l = await load((await params).id);
  return { title: `${l.code} লেভেল-আপ টেস্ট` };
}

export default async function LevelUpPage({ params }: PageProps<"/levels/[id]">) {
  const l = await load((await params).id);
  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <PageHeader
        path="/levels/test"
        parent={{ href: `/levels#level-${l.id}`, label: `${l.code} · ${l.titleBn}` }}
        icon={l.icon}
        title={`${l.code} লেভেল-আপ টেস্ট`}
        intro={`${bn(l.test.length)}টা প্রশ্ন, অন্তত ${bn(l.passMark)}টা ঠিক হলে এই লেভেল পার। আগে থেকে জানা থাকলে অধ্যায় বাদ দিয়ে সরাসরি টেস্ট দিতে পারেন।`}
      />
      <section className="card">
        <h2 className="font-semibold">টেস্টের আগে দেখে নিন, এগুলো পারেন কি না</h2>
        <ul className="bn mt-2 list-disc space-y-1 pl-5">
          {l.canDo.map((c) => (
            <li key={c}>{c}</li>
          ))}
        </ul>
      </section>
      <LessonQuiz key={`level-${l.id}`} kind="level" slug={String(l.id)} questions={l.test} passMark={l.passMark} title="🏁 টেস্ট" />
    </div>
  );
}
