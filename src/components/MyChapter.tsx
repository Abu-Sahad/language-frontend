"use client";

import Link from "next/link";
import { bnNum as bn } from "@/lib/bn";
import { chapterProgress, currentChapter, currentLevel } from "@/lib/levelProgress";
import type { Level } from "@/lib/types";
import { useLearner } from "./LearnerProvider";

/** The learner's chapter on the home page: what it's for, how far they are, and the way into it. */
export function MyChapter({ levels }: { levels: Level[] }) {
  const { user } = useLearner();
  if (!user) return null;
  const level = currentLevel(user, levels);
  const chapter = currentChapter(user, levels);

  if (!level) {
    return (
      <section className="card border-good bg-good-soft">
        <h2 className="text-xl font-bold text-good">🎉 সব লেভেল পার!</h2>
        <p className="bn mt-1">এখন রোজ AI পার্টনারের সাথে ১০ মিনিট কথা বলুন আর ডায়েরিতে লিখুন, যাতে ইংরেজি ঝরঝরে থাকে।</p>
        <div className="mt-3 flex flex-wrap gap-2">
          <Link href="/partner" className="btn-primary">
            📞 পার্টনারকে কল
          </Link>
          <Link href="/journal" className="btn-ghost">
            ✍️ ডায়েরি
          </Link>
        </div>
      </section>
    );
  }
  if (!chapter) {
    return (
      <section className="card flex flex-wrap items-center justify-between gap-4 border-good bg-good-soft">
        <div>
          <h2 className="text-xl font-bold text-good">✓ {level.code}-এর সব অধ্যায় শেষ!</h2>
          <p className="bn mt-1">এবার লেভেল-আপ টেস্ট দিন। পাস করলেই পরের লেভেল।</p>
        </div>
        <Link href={`/levels/${level.id}`} className="btn-primary">
          🏁 {level.code} লেভেল-আপ টেস্ট
        </Link>
      </section>
    );
  }

  const { done, total } = chapterProgress(user, chapter);
  const pct = total ? Math.round((done / total) * 100) : 0;
  return (
    <section className="card" aria-labelledby="my-chapter">
      <div className="flex flex-wrap items-center justify-between gap-x-8 gap-y-4">
        <div className="min-w-0 max-w-2xl">
          <p className="text-sm font-semibold text-muted">
            আপনার অধ্যায় · {level.code} · {bn(chapter.n)}
          </p>
          <h2 id="my-chapter" className="mt-1 text-2xl font-bold">
            <span aria-hidden>{chapter.icon}</span> {chapter.titleBn}
          </h2>
          <p className="bn mt-1 text-muted">{chapter.goalBn}</p>
        </div>
        <div className="w-full sm:w-56">
          <div className="flex justify-between text-sm text-muted">
            <span>পাঠ শেষ</span>
            <span className="font-semibold text-ink">
              {bn(done)}/{bn(total)}
            </span>
          </div>
          <div className="mt-1 h-2.5 overflow-hidden rounded-full bg-paper" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label="অধ্যায়ের অগ্রগতি">
            <div className="h-full rounded-full bg-good transition-all" style={{ width: `${pct}%` }} />
          </div>
        </div>
      </div>
      <div className="mt-4 flex flex-wrap items-center gap-2">
        <Link href={`/chapter/${chapter.n}`} className="btn-primary">
          পুরো অধ্যায় খুলুন →
        </Link>
        <Link href={`/chapter/${chapter.n}#test`} className="btn-ghost">
          🏁 অধ্যায়ের টেস্ট
        </Link>
        <Link href="/levels" className="btn-ghost">
          📖 সূচিপত্র
        </Link>
      </div>
    </section>
  );
}
