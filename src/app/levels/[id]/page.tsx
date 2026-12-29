import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { cache } from "react";
import { Icon } from "@/components/Icon";
import { Runner } from "@/components/lesson/Runner";
import { PageHeader } from "@/components/PageHeader";
import { getLevels } from "@/lib/api";
import { bnNum as bn } from "@/lib/bn";
import { asExercise } from "@/lib/exercise";

const load = cache(async (id: string) => {
  const levels = await getLevels();
  const at = levels.findIndex((l) => String(l.id) === id);
  if (at < 0) notFound();
  return { level: levels[at], next: levels[at + 1] ?? null };
});

export async function generateMetadata({ params }: PageProps<"/levels/[id]">): Promise<Metadata> {
  const { level } = await load((await params).id);
  return { title: `${level.code} লেভেল-আপ টেস্ট` };
}

/** The test at the end of a level: passed, the next level opens. */
export default async function LevelUpPage({ params }: PageProps<"/levels/[id]">) {
  const { level: l, next } = await load((await params).id);
  return (
    <div data-l={l.id}>
      <PageHeader
        path="/levels/test"
        parent={{ href: `/levels#level-${l.id}`, label: `${l.code} · ${l.titleBn}` }}
        title={`${l.code} লেভেল-আপ টেস্ট`}
        intro={`${bn(l.test.length)}টা প্রশ্ন, অন্তত ${bn(l.passMark)}টা ঠিক হলে লেভেল পার। আগে থেকে জানা থাকলে অধ্যায় না পড়েও দিতে পারেন।`}
      />
      <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_20rem] lg:gap-14">
        <Runner
          kind="level"
          slug={String(l.id)}
          items={l.test.map(asExercise)}
          title="টেস্ট"
          passMark={l.passMark}
          after={
            <Link href={next ? `/chapter/${next.chapters[0].n}` : "/levels"} className="btn-primary">
              {next ? `${next.code}: অধ্যায় ${bn(next.chapters[0].n)}` : "সূচিপত্র"}
              <Icon name="arrow-right" />
            </Link>
          }
        />
        <section className="self-start rounded-2xl bg-soft p-5 max-lg:order-first" aria-labelledby="can">
          <h2 id="can" className="text-lg">
            এগুলো পারেন তো?
          </h2>
          <ul className="mt-3 space-y-2">
            {l.canDo.map((c) => (
              <li key={c} className="flex items-start gap-2.5 leading-snug">
                <Icon name="check" className="mt-0.5 size-5 text-deep" />
                {c}
              </li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  );
}
