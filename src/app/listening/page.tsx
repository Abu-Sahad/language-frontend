import type { Metadata } from "next";
import { bnNum } from "@/lib/bn";
import { ListeningBoard } from "@/components/Listening";
import { getListeningList } from "@/lib/api";
import { PageHeader } from "@/components/PageHeader";

export const metadata: Metadata = { title: "শুনে বোঝা" };

export default async function ListeningPage() {
  const items = await getListeningList();
  return (
    <div className="space-y-6">
      <PageHeader
        path="/listening"
        icon="🎧"
        title="শুনে বোঝা (Listening)"
        intro={<>{bnNum(items.length)}টা কথোপকথন আর ছোট বক্তৃতা, A1 থেকে C1। শুনুন, তারপর প্রশ্নের উত্তর দিন। লেখা প্রথমে লুকানো থাকে, উত্তর দেওয়ার পরে দেখা যায়। আপনার উত্তর থেকে একটা ML মডেল (IRT) আপনার শোনার লেভেল মাপে আর ঠিক মাপের পরের অংশটা বেছে দেয়।</>}
      />
      <ListeningBoard items={items} />
    </div>
  );
}
