import type { Metadata } from "next";
import Link from "next/link";
import { bnNum } from "@/lib/bn";
import { Phrasebook } from "@/components/Phrasebook";
import { getPhrases } from "@/lib/api";
import { PageHeader } from "@/components/PageHeader";

export const metadata: Metadata = { title: "দরকারি বাক্য (Phrasebook)" };

export default async function PhrasesPage() {
  const groups = await getPhrases();
  const total = groups.reduce((n, g) => n + g.phrases.length, 0);

  return (
    <div className="space-y-6">
      <PageHeader
        path="/phrases"
        title="দরকারি বাক্য"
        intro={<>রোজকার জীবনের {bnNum(total)}টা তৈরি বাক্য, {bnNum(groups.length)}টা পরিস্থিতিতে ভাগ করা: দোকান, ডাক্তার, অফিস, ফোন, ব্যাংক, পথ, জরুরি অবস্থা… শুনুন, জোরে বলুন, মুখস্থ করুন। বাংলা বা ইংরেজি লিখে খুঁজতেও পারবেন।</>}
      />
      <Phrasebook groups={groups} />
      <div className="card flex flex-wrap items-center justify-between gap-3 border-brand/40 bg-brand-soft">
        <p className="bn">এই বাক্যগুলো এবার কাজে লাগান — চ্যাটবটের সাথে কথা বলে অনুশীলন করুন।</p>
        <Link href="/chat" className="btn-primary">
          💬 চ্যাটবট খুলুন
        </Link>
      </div>
    </div>
  );
}
