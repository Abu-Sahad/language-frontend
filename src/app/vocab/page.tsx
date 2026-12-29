import type { Metadata } from "next";
import Link from "next/link";
import { Catalog } from "@/components/Catalog";
import { DoneCount } from "@/components/Done";
import { PageHeader } from "@/components/PageHeader";
import { getWordPacks } from "@/lib/api";
import { bnNum as bn } from "@/lib/bn";

export const metadata: Metadata = { title: "শব্দের প্যাক" };

export default async function VocabPage() {
  const packs = await getWordPacks();
  const total = packs.reduce((n, p) => n + p.words.length, 0);
  return (
    <>
      <PageHeader
        path="/vocab"
        title="শব্দের প্যাক"
        aside={<DoneCount kind="words" total={packs.length} />}
        intro={
          <>
            এক বিষয়ের শব্দ একসাথে: {bn(packs.length)}টা প্যাকে {bn(total)}টা শব্দ, প্রতিটা বাক্যসহ। দিনে একটা প্যাক যথেষ্ট। সব শব্দ এক তালিকায় দেখতে{" "}
            <Link href="/words" className="link">
              শব্দভান্ডার
            </Link>
            ।
          </>
        }
      />
      <Catalog kind="words" first="bn" find="বিষয় লিখুন: food, অফিস, travel…" notes={Object.fromEntries(packs.map((p) => [p.id, `${p.words.slice(0, 3).map((w) => w.en).join(", ")}…`]))} />
    </>
  );
}
