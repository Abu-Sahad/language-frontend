import type { Metadata } from "next";
import Link from "next/link";
import { LevelGroups } from "@/components/LevelGroups";
import { DoneCheck, DoneCount } from "@/components/LessonQuiz";
import { bnNum } from "@/lib/bn";
import { getStories } from "@/lib/api";
import { chipFor } from "@/lib/cefr";
import { PageHeader } from "@/components/PageHeader";

export const metadata: Metadata = { title: "পড়ার অনুশীলন" };

export default async function ReadingPage() {
  const stories = await getStories();

  return (
    <div className="space-y-6">
      <PageHeader
        path="/reading"
        title="ছোট গল্প: পড়ুন ও শুনুন"
        aside={<DoneCount kind="reading" total={stories.length} />}
        intro={<>{bnNum(stories.length)}টা গল্প, লেভেল অনুযায়ী সাজানো। নিজের লেভেলের গল্প বেছে নিন: প্রথমে বাংলা ছাড়া পড়ার চেষ্টা করুন, না বুঝলে বাক্যে চাপ দিন। শেষে ৩টা প্রশ্ন।</>}
      />
      <LevelGroups
        items={stories}
        levelOf={(s) => s.level}
        cols="sm:grid-cols-2 lg:grid-cols-4"
        render={(s) => (
          <li key={s.slug}>
            <Link href={`/reading/${s.slug}`} className="card reveal group flex h-full flex-col transition hover:-translate-y-0.5 hover:border-brand">
              <div className="flex items-start justify-between">
                <span className="text-4xl" aria-hidden>
                  {s.icon}
                </span>
                <DoneCheck kind="reading" slug={s.slug} />
              </div>
              <h3 className="mt-2 text-lg font-semibold group-hover:text-brand">{s.title}</h3>
              <p className="bn text-sm text-muted">{s.titleBn}</p>
              <p className="mt-auto pt-3 text-xs text-muted">
                <span className={`chip mr-1 ${chipFor(s.level)}`}>{s.level}</span>
                {bnNum(s.words)} শব্দ{s.day ? ` · পাঠ ${bnNum(s.day)}+` : ""}
              </p>
            </Link>
          </li>
        )}
      />
    </div>
  );
}
