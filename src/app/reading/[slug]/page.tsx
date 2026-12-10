import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { LessonQuiz } from "@/components/LessonQuiz";
import { Shadowing } from "@/components/Shadowing";
import { StoryReader } from "@/components/StoryReader";
import { ApiError, getStory } from "@/lib/api";
import type { Story } from "@/lib/types";
import { PageHeader } from "@/components/PageHeader";

async function load(slug: string): Promise<Story> {
  try {
    return await getStory(slug);
  } catch (e) {
    if (e instanceof ApiError && e.status === 404) notFound();
    throw e;
  }
}

export async function generateMetadata({ params }: PageProps<"/reading/[slug]">): Promise<Metadata> {
  const s = await load((await params).slug);
  return { title: `${s.title} — পড়া` };
}

export default async function StoryPage({ params }: PageProps<"/reading/[slug]">) {
  const s = await load((await params).slug);

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <PageHeader
        path="/reading"
        parent={{ href: "/reading", label: "গল্প" }}
        icon={s.icon}
        title={s.title}
        sub={<>{s.titleBn} · লেভেল {s.level}</>}
      />

      <StoryReader key={s.slug} sentences={s.sentences} />
      <div id="shadow" className="scroll-mt-24">
        <Shadowing
          key={`sh-${s.slug}`}
          storeKey={`story-${s.slug}`}
          lines={s.sentences.map(([en, bnText]) => ({ en, bn: bnText }))}
          intro="গল্পের প্রতিটা বাক্য শুনে সাথে সাথে একই সুরে বলুন: পড়া, শোনা আর বলা একসাথে। AI প্রতিবার স্কোর দেবে।"
        />
      </div>
      <LessonQuiz key={`q-${s.slug}`} kind="reading" slug={s.slug} questions={s.questions} title="গল্পটা বুঝেছেন?" />

      <nav className="flex justify-between gap-3" aria-label="অন্য গল্প">
        {s.prev ? (
          <Link href={`/reading/${s.prev.slug}`} className="btn-ghost">
            ← {s.prev.title}
          </Link>
        ) : (
          <span />
        )}
        {s.next ? (
          <Link href={`/reading/${s.next.slug}`} className="btn-primary">
            {s.next.title} →
          </Link>
        ) : (
          <span />
        )}
      </nav>
    </div>
  );
}
