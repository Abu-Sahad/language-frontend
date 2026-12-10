import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { LessonQuiz } from "@/components/LessonQuiz";
import { SpeakButton } from "@/components/SpeakButton";
import { ApiError, getGrammar } from "@/lib/api";
import type { GrammarTopic } from "@/lib/types";
import { PageHeader } from "@/components/PageHeader";

async function load(slug: string): Promise<GrammarTopic> {
  try {
    return await getGrammar(slug);
  } catch (e) {
    if (e instanceof ApiError && e.status === 404) notFound();
    throw e;
  }
}

export async function generateMetadata({ params }: PageProps<"/grammar/[slug]">): Promise<Metadata> {
  const t = await load((await params).slug);
  return { title: `${t.title} — Grammar` };
}

export default async function GrammarTopicPage({ params }: PageProps<"/grammar/[slug]">) {
  const t = await load((await params).slug);

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <PageHeader path="/grammar" parent={{ href: "/grammar", label: "Grammar" }} title={t.title} sub={t.titleBn}>
        <p className="bn mt-4 rounded-2xl bg-brand-soft px-4 py-3 text-lg font-medium text-brand">{t.summaryBn}</p>
      </PageHeader>

      <section className="card space-y-3">
        <h2 className="text-xl font-semibold">বুঝে নিন</h2>
        {t.explainBn.map((p) => (
          <p key={p} className="bn text-lg">
            {p}
          </p>
        ))}
      </section>

      <section className="card">
        <h2 className="text-xl font-semibold">নিয়ম (Formula)</h2>
        <ul className="mt-3 space-y-2">
          {t.rules.map(([rule, example]) => (
            <li key={rule} className="rounded-xl border border-line p-3">
              <p className="font-mono font-semibold text-brand">{rule}</p>
              <p className="mt-0.5">{example}</p>
            </li>
          ))}
        </ul>
      </section>

      <section className="card">
        <h2 className="text-xl font-semibold">উদাহরণ — শুনুন ও জোরে বলুন</h2>
        <ul className="mt-3 divide-y divide-line">
          {t.examples.map(([en, bn]) => (
            <li key={en} className="flex items-start justify-between gap-3 py-2.5">
              <div>
                <p className="text-lg font-semibold">{en}</p>
                <p className="bn text-muted">{bn}</p>
              </div>
              <div className="flex">
                <SpeakButton text={en} />
                <SpeakButton text={en} slow />
              </div>
            </li>
          ))}
        </ul>
        <p className="bn mt-3 rounded-xl bg-warn-soft p-3">💡 {t.tipBn}</p>
      </section>

      <LessonQuiz key={t.slug} kind="grammar" slug={t.slug} questions={t.quiz} />

      <Link href={`/smart-practice?skill=${t.slug}`} className="card flex flex-wrap items-center justify-between gap-3 border-brand/40 bg-brand-soft">
        <span className="bn">
          <b>🎯 এই টপিকে আরও অনুশীলন:</b> বইয়ের ধাঁচে আরও প্রশ্ন, উত্তর দিলে আপনার আয়ত্ত সাথে সাথে আপডেট হয়।
        </span>
        <span className="font-semibold text-brand">১০টা প্রশ্ন →</span>
      </Link>

      {t.day ? (
        <div className="card flex flex-wrap items-center justify-between gap-3 bg-paper">
          <p className="bn">
            ৪৫ দিনের প্ল্যানে এটা অনুশীলন হয় <strong>Day {t.day}</strong>-এ।
          </p>
          <Link href={`/day/${t.day}`} className="btn-ghost">
            Day {t.day} খুলুন →
          </Link>
        </div>
      ) : (
        <div className="card flex flex-wrap items-center justify-between gap-3 bg-paper">
          <p className="bn">
            এটা <strong>লেভেল {t.level ?? "B1"}</strong>-এর পাঠ, ৪৫ দিনের প্ল্যান শেষ করার পরের ধাপ। চ্যাটবটে এই নিয়ম দিয়ে ৫টা বাক্য বলে অনুশীলন করুন।
          </p>
          <Link href="/levels" className="btn-ghost">
            লেভেল রোডম্যাপ →
          </Link>
        </div>
      )}

      <nav className="flex justify-between gap-3" aria-label="অন্য টপিক">
        {t.prev ? (
          <Link href={`/grammar/${t.prev.slug}`} className="btn-ghost">
            ← {t.prev.title}
          </Link>
        ) : (
          <span />
        )}
        {t.next ? (
          <Link href={`/grammar/${t.next.slug}`} className="btn-primary">
            {t.next.title} →
          </Link>
        ) : (
          <span />
        )}
      </nav>
    </div>
  );
}
