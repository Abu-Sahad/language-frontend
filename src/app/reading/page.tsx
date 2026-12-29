import type { Metadata } from "next";
import { Catalog } from "@/components/Catalog";
import { DoneCount } from "@/components/Done";
import { PageHeader } from "@/components/PageHeader";
import { getStories } from "@/lib/api";
import { bnNum as bn } from "@/lib/bn";

export const metadata: Metadata = { title: "ছোট গল্প" };

export default async function ReadingPage() {
  const stories = await getStories();
  return (
    <>
      <PageHeader
        path="/reading"
        title="ছোট গল্প"
        aside={<DoneCount kind="reading" total={stories.length} />}
        intro={`${bn(stories.length)}টা গল্প, সহজ থেকে কঠিন। আগে বাংলা ছাড়া পড়ে দেখুন; যে বাক্যে আটকাবেন, শুধু সেটায় চাপ দিন। শেষে কয়েকটা প্রশ্ন।`}
      />
      <Catalog kind="reading" notes={Object.fromEntries(stories.map((s) => [s.slug, `${bn(s.words)} শব্দ`]))} />
    </>
  );
}
