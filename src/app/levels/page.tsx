import type { Metadata } from "next";
import Link from "next/link";
import { HubHeader } from "@/components/Hub";
import { LevelRoadmap } from "@/components/LevelRoadmap";
import { getLevels } from "@/lib/api";

export const metadata: Metadata = { title: "সূচিপত্র: সব অধ্যায়, শূন্য থেকে C1" };

const bn = (n: number) => n.toLocaleString("bn-BD");

export default async function LevelsPage() {
  const levels = await getLevels();
  const chapters = levels.reduce((n, l) => n + l.chapters.length, 0);

  return (
    <div className="space-y-8">
      <HubHeader
        area="course"
        title={`সূচিপত্র: ${bn(chapters)}টা অধ্যায়, শূন্য থেকে C1`}
        intro="বইয়ের মতো এক অধ্যায়ের পর আরেক অধ্যায়। প্রতিটাতে ওই বিষয়ের grammar, শব্দ, উচ্চারণ, গল্প, কথোপকথন আর শেষে একটা ছোট টেস্ট। কতদিনে শেষ করবেন, সেটা আপনার হাতে।"
      />

      <LevelRoadmap levels={levels} />

      <section className="card flex flex-wrap items-center justify-between gap-4" aria-labelledby="books">
        <div className="max-w-2xl">
          <h2 id="books" className="text-xl font-bold">
            📗 হাতে বই আছে?
          </h2>
          <p className="bn mt-1 text-muted">
            Essential Grammar in Use, English Vocabulary in Use আর English Pronunciation in Use-এর কোন Unit এখানে কোন পাঠে, মিলিয়ে দেওয়া আছে। আর কোন কোন বই দেখে কোর্সটা সাজানো, তাও।
          </p>
        </div>
        <Link href="/books" className="btn-ghost">
          বই ধরে পড়ুন →
        </Link>
      </section>

      <p className="bn text-muted">
        রোজ কীভাবে পড়বেন, জানতে{" "}
        <Link href="/guide" className="font-semibold text-brand underline">
          পুরো গাইড
        </Link>{" "}
        দেখুন।
      </p>
    </div>
  );
}
