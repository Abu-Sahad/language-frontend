import type { Metadata } from "next";
import Link from "next/link";
import { Contents } from "@/components/home/Contents";
import { PageHeader } from "@/components/PageHeader";
import { getLevels } from "@/lib/api";
import { bnNum as bn } from "@/lib/bn";

export const metadata: Metadata = { title: "সূচিপত্র: সব অধ্যায়, শূন্য থেকে C1" };

export default async function LevelsPage() {
  const levels = await getLevels();
  const chapters = levels.flatMap((l) => l.chapters);
  return (
    <>
      <PageHeader
        path="/levels"
        title="সব অধ্যায়"
        intro={
          <>
            শূন্য থেকে C1, {bn(chapters.length)}টা অধ্যায়। একটার পর একটা পড়ুন; আগে জানা থাকলে অধ্যায়ের টেস্ট বা লেভেল-আপ টেস্ট দিয়ে এগিয়ে যান। কোথা থেকে শুরু করবেন না জানলে{" "}
            <Link href="/level-test" className="link">
              লেভেল টেস্ট
            </Link>{" "}
            বলে দেবে।
          </>
        }
      />
      <div className="-mt-7">
        <div className="-mt-[1.5px]">
          <Contents
            notes={{
              goals: Object.fromEntries(levels.map((l) => [l.id, l.goalBn])),
              chapters: Object.fromEntries(chapters.map((c) => [c.n, c.goalBn])),
            }}
          />
        </div>
      </div>
      <p className="border-t-[1.5px] border-ink pt-6">
        হাতে Essential Grammar in Use বা English Vocabulary in Use আছে? কোন Unit এখানে কোন পাঠে,{" "}
        <Link href="/books" className="link">
          মিলিয়ে দেখুন
        </Link>
        ।
      </p>
    </>
  );
}
