import type { Metadata } from "next";
import Link from "next/link";
import { LevelGroups } from "@/components/LevelGroups";
import { DoneCheck, DoneCount } from "@/components/LessonQuiz";
import { bnNum } from "@/lib/bn";
import { getConversations } from "@/lib/api";
import { chipFor } from "@/lib/cefr";
import { PageHeader } from "@/components/PageHeader";

export const metadata: Metadata = { title: "কথোপকথন" };

export default async function ConversationsPage() {
  const list = await getConversations();

  return (
    <div className="space-y-6">
      <PageHeader
        path="/conversations"
        title="বাস্তব কথোপকথন"
        aside={<DoneCount kind="conversation" total={list.length} />}
        intro={<>দোকান, দর্জি, ডাক্তার, ব্যাংক, অফিস, ইন্টারভিউ: {bnNum(list.length)}টা বাস্তব পরিস্থিতি। আগে পুরোটা শুনুন, তারপর Role-play-এ নিজের অংশটা নিজে বলুন।</>}
      />
      <LevelGroups
        items={list}
        levelOf={(c) => c.level}
        render={(c) => (
          <li key={c.slug}>
            <Link href={`/conversations/${c.slug}`} className="card reveal group flex h-full flex-col transition hover:-translate-y-0.5 hover:border-brand">
              <div className="flex items-start justify-between">
                <span className="text-4xl" aria-hidden>
                  {c.icon}
                </span>
                <DoneCheck kind="conversation" slug={c.slug} />
              </div>
              <h3 className="bn mt-2 text-lg font-semibold group-hover:text-brand">{c.titleBn}</h3>
              <p className="text-sm text-muted">{c.title}</p>
              <p className="mt-auto pt-3 text-xs text-muted">
                <span className={`chip mr-1 ${chipFor(c.level)}`}>{c.level ?? "B1"}</span>
                {bnNum(c.lines)}টা লাইন{c.day ? ` · পাঠ ${bnNum(c.day)}-এর পাঠে` : ""}
              </p>
            </Link>
          </li>
        )}
      />
    </div>
  );
}
