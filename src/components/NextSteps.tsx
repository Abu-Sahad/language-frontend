"use client";

import Link from "next/link";
import { currentLevel, isStepDone, levelProgress, planDone, stepHref } from "@/lib/levelProgress";
import type { Level } from "@/lib/types";
import { useLearner } from "./LearnerProvider";

const KIND_BN: Record<string, string> = {
  basics: "শুরুর পাঠ",
  grammar: "Grammar",
  reading: "গল্প",
  conversation: "কথোপকথন",
  sounds: "উচ্চারণ",
  words: "শব্দ",
  plan: "আজকের পাঠ",
};

const SHOWN = 3;

/**
 * "What do I do now?": the learner's level, how far through it they are and
 * the next few unfinished lessons, each one click away.
 */
export function NextSteps({ levels }: { levels: Level[] }) {
  const { user, loading } = useLearner();
  if (loading) return <div className="card h-40 animate-pulse" aria-busy="true" />;

  const level = currentLevel(user, levels);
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

  const p = levelProgress(user, level);
  const pct = p.total ? Math.round((p.done / p.total) * 100) : 0;
  const todo = level.steps.filter((s) => isStepDone(user, s) === false).slice(0, SHOWN);
  const chat = level.steps.find((s) => s.kind === "chat");

  return (
    <section className="card" aria-labelledby="next-steps">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="eyebrow">🪜 কোর্সে আপনি এখানে</p>
          <h2 id="next-steps" className="text-2xl font-bold">
            <span aria-hidden>{level.icon}</span> লেভেল {level.id} · {level.code}{" "}
            <span className="bn text-base font-normal text-muted">{level.titleBn}</span>
          </h2>
        </div>
        <div className="w-full sm:w-56">
          <div className="flex justify-between text-sm text-muted">
            <span>এই লেভেলের অগ্রগতি</span>
            <span className="font-semibold text-ink">{pct}%</span>
          </div>
          <div className="mt-1 h-2.5 overflow-hidden rounded-full bg-paper" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label="লেভেলের অগ্রগতি">
            <div className="h-full rounded-full bg-good transition-all" style={{ width: `${pct}%` }} />
          </div>
        </div>
      </div>

      {todo.length > 0 ? (
        <ol className="mt-4 grid gap-2 md:grid-cols-3">
          {todo.map((s, i) => {
            const plan = s.kind === "plan" && s.days ? planDone(user, s.days) : null;
            return (
              <li key={`${s.kind}-${s.slug ?? s.href}`}>
                <Link
                  href={stepHref(user, s)}
                  className={`group flex h-full items-start gap-3 rounded-xl border p-3 transition hover:-translate-y-0.5 hover:border-brand hover:shadow-sm ${
                    i === 0 ? "border-brand bg-brand-soft" : "border-line bg-white"
                  }`}
                >
                  <span
                    className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-sm font-bold ${
                      i === 0 ? "bg-brand text-white" : "bg-paper text-muted"
                    }`}
                  >
                    {i + 1}
                  </span>
                  <span className="min-w-0">
                    <span className="block text-xs font-semibold text-muted">
                      {KIND_BN[s.kind] ?? ""}
                      {plan ? ` · ${plan.n}/${plan.total} দিন শেষ` : ""}
                    </span>
                    <span className="block font-semibold group-hover:text-brand">
                      {plan?.firstOpen ? `Day ${plan.firstOpen}` : s.label}
                    </span>
                    {s.labelBn ? <span className="bn block text-sm text-muted">{s.labelBn}</span> : null}
                  </span>
                </Link>
              </li>
            );
          })}
        </ol>
      ) : (
        <p className="bn mt-4 rounded-xl bg-good-soft p-3 text-good">
          ✓ এই লেভেলের সব পাঠ শেষ! এবার লেভেল-আপ টেস্ট দিয়ে পরের লেভেলে উঠুন।
        </p>
      )}

      <div className="mt-4 flex flex-wrap items-center gap-2">
        <Link href={`/levels#level-${level.id}`} className="btn-ghost">
          🪜 পুরো তালিকা ও লেভেল-আপ টেস্ট
        </Link>
        <span className="bn text-sm text-muted">উপরের “আজকের সেশন” রোজকার কাজ; এগুলো এই লেভেলের বাকি পাঠ, সময় পেলে করুন।</span>
        {chat ? (
          <Link href={chat.href} className="btn-ghost">
            💬 আজ ৫ মিনিট কথা বলুন: {chat.labelBn ?? chat.label}
          </Link>
        ) : null}
        {!user ? <span className="bn text-sm text-muted">প্রোফাইল খুললে এই তালিকা আপনার অগ্রগতি অনুযায়ী বদলাবে।</span> : null}
      </div>
    </section>
  );
}
