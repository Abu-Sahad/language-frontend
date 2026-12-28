"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import { bnNum } from "@/lib/bn";
import { saveDay } from "@/lib/api";
import { celebrateOnce } from "@/lib/celebrate";
import type { DayProgress } from "@/lib/types";
import { useLearner } from "./LearnerProvider";

type Draft = { tasks: boolean[]; hours: string; note: string };

function draftFrom(saved: DayProgress | undefined, size: number): Draft {
  return {
    tasks: saved?.tasks?.length === size ? saved.tasks : Array(size).fill(false),
    hours: saved?.hours != null ? String(saved.hours) : "",
    note: saved?.note ?? "",
  };
}

export function DayChecklist({ day, checklist }: { day: number; checklist: string[] }) {
  const { user, loading } = useLearner();

  if (loading) return <div className="card text-muted">লোড হচ্ছে…</div>;
  if (!user) {
    return (
      <div className="card">
        <h3 className="text-lg font-semibold">আজকের চেকলিস্ট</h3>
        <p className="mt-2 text-muted">
          টিক দিয়ে প্রগ্রেস সেভ করতে আগে{" "}
          <Link href="/" className="font-semibold text-brand underline">
            হোম পেজে নাম দিয়ে শুরু করুন
          </Link>
          ।
        </p>
        <ul className="mt-3 list-disc space-y-1 pl-5">
          {checklist.map((c) => (
            <li key={c}>{c}</li>
          ))}
        </ul>
      </div>
    );
  }

  // Remount when the profile changes so the draft starts from saved data.
  return (
    <ChecklistForm
      key={`${user.id}-${day}`}
      userId={user.id}
      day={day}
      checklist={checklist}
      saved={user.progress[day]}
    />
  );
}

function ChecklistForm({
  userId,
  day,
  checklist,
  saved,
}: {
  userId: string;
  day: number;
  checklist: string[];
  saved: DayProgress | undefined;
}) {
  const { setDayProgress } = useLearner();
  const [draft, setDraft] = useState<Draft>(() => draftFrom(saved, checklist.length));
  const [state, setState] = useState<"idle" | "saving" | "saved" | "error">("idle");
  const [error, setError] = useState<string | null>(null);
  const typing = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  /** Hours and note save a moment after typing stops, not only on leaving the field. */
  function edit(next: Draft) {
    setDraft(next);
    setState("idle");
    clearTimeout(typing.current);
    typing.current = setTimeout(() => void persist(next), 800);
  }

  async function persist(next: Draft, completing = false) {
    clearTimeout(typing.current);
    const hours = next.hours.trim() === "" ? null : Number(next.hours);
    if (hours !== null && (!Number.isFinite(hours) || hours < 0 || hours > 24)) {
      setState("error");
      setError("ঘণ্টা ০ থেকে ২৪-এর মধ্যে লিখুন");
      return;
    }
    setState("saving");
    try {
      const result = await saveDay(userId, day, { tasks: next.tasks, hours, note: next.note });
      setDayProgress(day, result);
      setState("saved");
      // The last box of the day just got ticked: a little party.
      if (completing && result.status === "done") celebrateOnce(`day-${day}`);
      setError(null);
    } catch (e) {
      setState("error");
      setError(e instanceof Error ? e.message : "সেভ হয়নি");
    }
  }

  function toggle(i: number) {
    const next = { ...draft, tasks: draft.tasks.map((t, j) => (j === i ? !t : t)) };
    setDraft(next);
    void persist(next, next.tasks.every(Boolean) && !draft.tasks.every(Boolean));
  }

  const done = draft.tasks.filter(Boolean).length;
  const all = done === checklist.length;

  return (
    <div className="card">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-lg font-semibold">আজকের চেকলিস্ট</h3>
        <span
          className={`rounded-full px-3 py-1 text-sm font-semibold ${
            all ? "bg-good-soft text-good" : done > 0 ? "bg-warn-soft text-warn" : "bg-paper text-muted"
          }`}
        >
          {bnNum(done)}/{bnNum(checklist.length)} {all ? "· Done" : done > 0 ? "· অর্ধেক" : ""}
        </span>
      </div>

      <ul className="mt-4 space-y-2">
        {checklist.map((item, i) => (
          <li key={item}>
            <label className="flex cursor-pointer items-start gap-3 rounded-xl p-2 hover:bg-paper">
              <input
                type="checkbox"
                checked={draft.tasks[i]}
                onChange={() => toggle(i)}
                className="mt-1.5 h-5 w-5 shrink-0 accent-brand"
              />
              <span className={draft.tasks[i] ? "text-muted line-through" : ""}>{item}</span>
            </label>
          </li>
        ))}
      </ul>

      <div className="mt-4 grid gap-3 sm:grid-cols-[10rem_1fr]">
        <label className="block">
          <span className="text-sm font-medium text-muted">আজ কত ঘণ্টা পড়লেন</span>
          <input
            type="number"
            inputMode="decimal"
            min={0}
            max={24}
            step={0.5}
            value={draft.hours}
            onChange={(e) => edit({ ...draft, hours: e.target.value })}
            onBlur={() => void persist(draft)}
            className="mt-1 w-full rounded-xl border border-line px-3 py-2"
            placeholder="যেমন 3"
          />
        </label>
        <label className="block">
          <span className="text-sm font-medium text-muted">নোট / আজকের ভুল বা কঠিন শব্দ</span>
          <textarea
            value={draft.note}
            maxLength={1000}
            onChange={(e) => edit({ ...draft, note: e.target.value })}
            onBlur={() => void persist(draft)}
            rows={2}
            className="mt-1 w-full rounded-xl border border-line px-3 py-2"
          />
        </label>
      </div>

      <p className="mt-2 h-5 text-sm" aria-live="polite">
        {state === "saving" ? <span className="text-muted">সেভ হচ্ছে…</span> : null}
        {state === "saved" ? <span className="text-good">সেভ হয়েছে</span> : null}
        {state === "error" ? <span className="text-bad">{error}</span> : null}
      </p>
    </div>
  );
}
