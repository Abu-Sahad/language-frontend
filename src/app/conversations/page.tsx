import type { Metadata } from "next";
import { Catalog } from "@/components/Catalog";
import { DoneCount } from "@/components/Done";
import { PageHeader } from "@/components/PageHeader";
import { getConversations } from "@/lib/api";
import { bnNum as bn } from "@/lib/bn";

export const metadata: Metadata = { title: "কথোপকথন" };

export default async function ConversationsPage() {
  const list = await getConversations();
  return (
    <>
      <PageHeader
        path="/conversations"
        title="কথোপকথন"
        aside={<DoneCount kind="conversation" total={list.length} />}
        intro={`দোকান, দর্জি, ডাক্তার, ব্যাংক, অফিস, ইন্টারভিউ: ${bn(list.length)}টা আসল পরিস্থিতি। আগে পুরোটা শুনুন, তারপর একজনের অংশ নিজে বলুন।`}
      />
      <Catalog kind="conversation" first="bn" notes={Object.fromEntries(list.map((c) => [c.slug, `${bn(c.lines)}টা লাইন`]))} />
    </>
  );
}
