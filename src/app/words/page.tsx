import type { Metadata } from "next";
import { PageHeader } from "@/components/PageHeader";
import { Vocabulary, type VocabTab } from "@/components/vocabulary/Vocabulary";

export const metadata: Metadata = { title: "শব্দভান্ডার: শূন্য থেকে C1" };

const TABS: VocabTab[] = ["words", "practice", "review", "ai"];

export default async function WordsPage({ searchParams }: PageProps<"/words">) {
  const sp = await searchParams;
  const q = typeof sp.q === "string" ? sp.q.slice(0, 60) : "";
  const tab = TABS.find((t) => t === sp.tab) ?? "words";

  return (
    <div className="space-y-6">
      <PageHeader
        path="/words"
        icon="📒"
        title="শব্দভান্ডার"
        intro="শূন্য থেকে C1: সব শব্দ এক জায়গায়। পড়ুন, দাগ দিন, অনুশীলন করুন। দাগ দেওয়া শব্দ ভোলার ঠিক আগে নিজে থেকেই রিভিশনে ফিরে আসবে।"
      />
      <Vocabulary key={`${q}|${tab}`} initialQuery={q} initialTab={tab} />
    </div>
  );
}
