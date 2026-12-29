import type { Metadata } from "next";
import { Catalog } from "@/components/Catalog";
import { DoneCount } from "@/components/Done";
import { HardSoundsCard } from "@/components/HardSounds";
import { PageHeader } from "@/components/PageHeader";
import { getSounds } from "@/lib/api";
import { bnNum as bn } from "@/lib/bn";

export const metadata: Metadata = { title: "উচ্চারণ" };

export default async function SoundsPage() {
  const sounds = await getSounds();
  return (
    <>
      <PageHeader
        path="/sounds"
        title="উচ্চারণ"
        aside={<DoneCount kind="sounds" total={sounds.length} />}
        intro={`বাংলাভাষীদের জন্য কঠিন ${bn(sounds.length)}টা ধ্বনি। মুখ কীভাবে নাড়াবেন, আগে সেটা বাংলায়; তারপর শুনে চেনা, শেষে নিজে বলে মিলিয়ে নেওয়া। দিনে একটা, ১০ মিনিট।`}
      />
      <div className="space-y-10">
        <HardSoundsCard />
        <Catalog kind="sounds" />
      </div>
    </>
  );
}
