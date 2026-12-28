"use client";

import Link from "next/link";
import { useLearner } from "./LearnerProvider";

/**
 * Lesson page: the two ways to speak about today's lesson. First a class with
 * the AI teacher (she explains and drills), then a call with a speaking
 * partner (use it in a real chat).
 */
export function DayTalkCard({ day, title }: { day: number; title: string }) {
  const { user } = useLearner();
  const talked = !!user?.done.talk?.includes(`day-${day}`);
  const classed = !!user?.done.class?.includes(`day-${day}`);
  return (
    <div className="grid gap-3 md:grid-cols-2">
      <Link
        href={`/teacher?lesson=day-${day}`}
        className="card flex items-center gap-4 border-brand/30 bg-gradient-to-r from-brand-soft to-white transition hover:border-brand"
      >
        <span className="grid h-14 w-14 shrink-0 place-items-center rounded-full bg-brand text-2xl text-white">👩‍🏫</span>
        <span className="min-w-0 flex-1">
          <span className="block font-bold text-ink">
            ১. শিক্ষকের সাথে আজকের ক্লাস {classed ? <span className="chip ml-1 bg-good-soft text-good">✓ হয়েছে</span> : null}
          </span>
          <span className="bn block text-sm text-muted">
            ১৫ মিনিটে ম্যাডাম বাংলায় বুঝিয়ে দেবেন, তারপর মুখে মুখে অনুশীলন করাবেন। ভুল হলে সাথে সাথে ঠিক করে দেবেন।
          </span>
        </span>
        <span className="hidden text-brand lg:block">শুরু →</span>
      </Link>
      <Link
        href={`/partner?day=${day}`}
        className="card flex items-center gap-4 border-emerald-200 bg-gradient-to-r from-emerald-50 to-white transition hover:border-emerald-400"
      >
        <span className="grid h-14 w-14 shrink-0 place-items-center rounded-full bg-emerald-600 text-2xl text-white">📞</span>
        <span className="min-w-0 flex-1">
          <span className="block font-bold text-ink">
            ২. বন্ধুর সাথে কথা বলে কাজে লাগান {talked ? <span className="chip ml-1 bg-emerald-100 text-emerald-800">✓ হয়েছে</span> : null}
          </span>
          <span className="bn block text-sm text-muted">
            &quot;{title}&quot; নিয়ে AI পার্টনারের সাথে ফোনের মতো ৫–১০ মিনিট আড্ডা, আজকের শব্দ আর grammar ব্যবহার করে।
          </span>
        </span>
        <span className="hidden text-emerald-700 lg:block">কল →</span>
      </Link>
    </div>
  );
}
