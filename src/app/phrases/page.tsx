import type { Metadata } from "next";
import Link from "next/link";
import { PageHeader } from "@/components/PageHeader";
import { Phrasebook } from "@/components/Phrasebook";
import { getPhrases } from "@/lib/api";
import { bnNum as bn } from "@/lib/bn";

export const metadata: Metadata = { title: "দরকারি বাক্য" };

export default async function PhrasesPage() {
  const groups = await getPhrases();
  const total = groups.reduce((n, g) => n + g.phrases.length, 0);
  return (
    <>
      <PageHeader
        path="/phrases"
        title="দরকারি বাক্য"
        intro={
          <>
            দোকান, ডাক্তার, অফিস, ফোন, ব্যাংক, রাস্তা, বিপদ: {bn(groups.length)}টা জায়গার {bn(total)}টা তৈরি বাক্য। শুনুন, জোরে বলুন, তারপর বাংলা দেখে মনে করুন। কোথাও যাওয়ার আগে সেই জায়গারটা দেখে নিন, পরে{" "}
            <Link href="/partner" className="link">
              পার্টনারের সাথে
            </Link>{" "}
            একবার মহড়া দিন।
          </>
        }
      />
      <Phrasebook groups={groups} />
    </>
  );
}
