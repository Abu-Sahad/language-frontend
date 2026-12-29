import type { Metadata } from "next";
import Link from "next/link";
import { DoneCheck, DoneCount } from "@/components/LessonQuiz";
import { bnNum } from "@/lib/bn";
import { getGrammarList } from "@/lib/api";
import { PageHeader } from "@/components/PageHeader";

export const metadata: Metadata = { title: "Grammar লাইব্রেরি" };

export default async function GrammarListPage() {
  const topics = await getGrammarList();

  return (
    <div className="space-y-6">
      <PageHeader
        path="/grammar"
        title="Grammar লাইব্রেরি"
        aside={<DoneCount kind="grammar" total={topics.length} />}
        intro={<>কথা বলার জন্য যে {bnNum(topics.length)}টা grammar দরকার, প্রতিটা বাংলায় বোঝানো, উদাহরণসহ, শেষে ৩ প্রশ্নের ছোট যাচাই। ক্রম অনুযায়ী পড়ুন, অথবা যেটা কঠিন লাগে সেটা খুলুন।</>}
      >
        <p className="bn mt-3 max-w-3xl rounded-2xl bg-white/70 px-4 py-3 text-sm text-muted ring-1 ring-line">
          📚 টপিকের তালিকা আর ক্রম মেলানো হয়েছে নামকরা grammar বইয়ের শুরুর সিলেবাসের সাথে (যেমন Murphy-র <i>Essential Grammar in Use</i>,
          Swan-এর <i>Practical English Usage</i>), আর বাঙালিদের যে ভুলগুলো সবচেয়ে বেশি হয় (Swan ও Smith-এর <i>Learner English</i>-এর ধারা ধরে)
          সেগুলো প্রতিটা টপিকের টিপসে আলাদা করে দেখানো। ব্যাখ্যা, উদাহরণ আর প্রশ্ন সব এই সাইটের নিজের লেখা, কোনো বই থেকে কপি না।
        </p>
      </PageHeader>

      <ol className="grid gap-3 md:grid-cols-2">
        {topics.map((t, i) => (
          <li key={t.slug}>
            <Link href={`/grammar/${t.slug}`} className="card reveal group flex h-full items-start gap-4 transition hover:border-brand">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-soft font-bold text-brand">
                {bnNum(i + 1)}
              </span>
              <span className="flex-1">
                <span className="flex items-start justify-between gap-2">
                  <span className="font-semibold group-hover:text-brand">{t.title}</span>
                  <DoneCheck kind="grammar" slug={t.slug} />
                </span>
                <span className="bn block text-sm text-muted">{t.titleBn}</span>
                <span className="bn mt-1 block text-sm">{t.summaryBn}</span>
                <span className="mt-2 inline-block text-xs text-muted">
                  {t.level}
                  {t.chapter ? ` · অধ্যায় ${bnNum(t.chapter)}` : ""}
                </span>
              </span>
            </Link>
          </li>
        ))}
      </ol>
    </div>
  );
}
