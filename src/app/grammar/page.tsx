import type { Metadata } from "next";
import Link from "next/link";
import { Catalog } from "@/components/Catalog";
import { DoneCount } from "@/components/Done";
import { PageHeader } from "@/components/PageHeader";
import { getGrammarList } from "@/lib/api";
import { bnNum as bn } from "@/lib/bn";

export const metadata: Metadata = { title: "সব নিয়ম (Grammar)" };

export default async function GrammarListPage() {
  const topics = await getGrammarList();
  return (
    <>
      <PageHeader
        path="/grammar"
        title="সব নিয়ম"
        aside={<DoneCount kind="grammar" total={topics.length} />}
        intro={
          <>
            কথা বলতে আর লিখতে যে {bn(topics.length)}টা নিয়ম লাগে, অধ্যায়ের ক্রমে। প্রতিটা বাংলায় বোঝানো, সাথে উদাহরণ আর অনুশীলন। কোনটায় কাঁচা, জানতে{" "}
            <Link href="/skills" className="link">
              দক্ষতার মানচিত্র
            </Link>{" "}
            দেখুন।
          </>
        }
      />
      <Catalog kind="grammar" find="নিয়মের নাম লিখুন: past, article, প্রশ্ন…" notes={Object.fromEntries(topics.map((t) => [t.slug, t.summaryBn]))} />
    </>
  );
}
