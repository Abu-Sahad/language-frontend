import type { Metadata } from "next";
import { ListeningBoard } from "@/components/Listening";
import { PageHeader } from "@/components/PageHeader";
import { getListeningList } from "@/lib/api";
import { bnNum as bn } from "@/lib/bn";

export const metadata: Metadata = { title: "শুনে বোঝা" };

export default async function ListeningPage() {
  const items = await getListeningList();
  return (
    <>
      <PageHeader
        path="/listening"
        title="শুনে বোঝা"
        intro={`${bn(items.length)}টা কথোপকথন আর ছোট বক্তৃতা, সহজ থেকে কঠিন। আগে শুনুন, তারপর প্রশ্নের উত্তর দিন; লেখাটা দেখা যায় উত্তরের পরে। আপনার উত্তর থেকে সাইট আপনার শোনার লেভেল মেপে ঠিক মাপের পরেরটা বেছে দেয়।`}
      />
      <ListeningBoard items={items} />
    </>
  );
}
