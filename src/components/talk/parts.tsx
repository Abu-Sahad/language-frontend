"use client";

import type { ReactNode } from "react";
import { MicLevel } from "../AiPronounce";
import { Waves } from "../Controls";
import { Icon } from "../Icon";
import { SpeakButton } from "../SpeakButton";

// What the chat, the partner's call and the teacher's class share.

export type TalkPhase = "idle" | "connecting" | "speaking" | "listening" | "thinking" | "ended";

/** The other person, by the first letter of the name. */
export function Avatar({ name, className = "size-10 text-lg" }: { name: string; className?: string }) {
  return (
    <span aria-hidden className={`grid shrink-0 place-items-center rounded-full border-[1.5px] border-edge bg-flag leading-none font-extrabold ${className}`}>
      {/^\P{M}\p{M}*/u.exec(name)?.[0]}
    </span>
  );
}

/** Three dots while an answer is on its way. */
export function Dots() {
  return (
    <span className="inline-flex gap-1" role="status" aria-label="লিখছে">
      {[0, 150, 300].map((ms) => (
        <span key={ms} className="size-2 animate-bounce rounded-full bg-ink" style={{ animationDelay: `${ms}ms` }} />
      ))}
    </span>
  );
}

/** Who is talking now, seen at a glance: the voice's bars, the open mic or the dots. */
export function TalkFace({ name, phase, micOn, level }: { name: string; phase: TalkPhase; micOn: boolean; level: number | null }) {
  const mine = phase === "listening" && micOn;
  return (
    <span className="relative inline-grid">
      {mine ? <span aria-hidden className="absolute inset-0 animate-ping rounded-full bg-flag opacity-40" /> : null}
      <Avatar name={name} className="relative size-28 text-5xl" />
      <span aria-hidden className={`absolute -right-2 bottom-0 grid h-10 min-w-10 place-items-center rounded-full border-[1.5px] border-edge px-2 ${mine ? "bg-ink text-white" : "bg-white"}`}>
        {phase === "speaking" ? <Waves /> : phase === "listening" ? mine && level !== null ? <MicLevel level={level} /> : <Icon name={micOn ? "mic" : "keyboard"} /> : <Dots />}
      </span>
    </span>
  );
}

/** A part that opens when asked for. */
export function Fold({ title, children }: { title: ReactNode; children: ReactNode }) {
  return (
    <details className="group border-b-[1.5px] border-line first:border-t-[1.5px]">
      <summary className="flex list-none items-center justify-between gap-3 py-3.5 font-bold">
        {title}
        <Icon name="down" className="transition group-open:rotate-180" />
      </summary>
      <div className="pt-1 pb-6">{children}</div>
    </details>
  );
}

/** One setting: its name over the control. */
export function Setting({ label, note, children }: { label: string; note?: ReactNode; children: ReactNode }) {
  return (
    <label className="block">
      <span className="font-bold">{label}</span>
      <span className="mt-1 flex gap-2">{children}</span>
      {note ? <span className="mt-1 block text-sm text-muted">{note}</span> : null}
    </label>
  );
}

/** What was said and how to say it: struck through, then right, then why. */
export function Fixes({ items }: { items: { said: string; better?: string | null; tips?: string[] }[] }) {
  return (
    <ul className="mt-3 border-t-[1.5px] border-line">
      {items.map((x, i) => (
        <li key={i} className="border-b-[1.5px] border-line py-3">
          <p className="text-muted line-through decoration-bad decoration-2">{x.said}</p>
          {x.better ? (
            <p className="flex items-center gap-1 text-lg font-bold text-good">
              {x.better} <SpeakButton text={x.better} />
            </p>
          ) : null}
          {x.tips?.map((t) => (
            <p key={t} className="text-sm">
              {t}
            </p>
          ))}
        </li>
      ))}
    </ul>
  );
}

/** What went well beside what to work on. */
export function TwoLists({ good, next }: { good: string[]; next: string[] }) {
  return (
    <div className="grid gap-x-10 gap-y-6 sm:grid-cols-2">
      {[
        { title: "যা ভালো হয়েছে", list: good, icon: "check" as const, tone: "text-good" },
        { title: "পরের বার যা দেখবেন", list: next, icon: "arrow-right" as const, tone: "text-deep" },
      ].map((x) =>
        x.list.length ? (
          <div key={x.title}>
            <h2 className="text-lg">{x.title}</h2>
            <ul className="mt-1.5 space-y-1.5">
              {x.list.map((t) => (
                <li key={t} className="flex gap-2">
                  <Icon name={x.icon} className={`mt-1 size-4 ${x.tone}`} />
                  <span className="min-w-0">{t}</span>
                </li>
              ))}
            </ul>
          </div>
        ) : null
      )}
    </div>
  );
}

/** Marks out of five, one bar each. */
export function Marks({ items }: { items: { label: string; value: number }[] }) {
  return (
    <ul className="space-y-2.5">
      {items.map(({ label, value }) => (
        <li key={label} className="grid grid-cols-[7.5rem_1fr_1.5rem] items-center gap-3">
          <span>{label}</span>
          <span className="flex gap-1" role="img" aria-label={`${label}: ৫-এর মধ্যে ${value.toLocaleString("bn-BD")}`}>
            {[1, 2, 3, 4, 5].map((n) => (
              <span key={n} className={`h-3 flex-1 rounded-sm border-[1.5px] border-edge ${n <= value ? "bg-flag" : "bg-white"}`} />
            ))}
          </span>
          <b className="text-right">{value.toLocaleString("bn-BD")}</b>
        </li>
      ))}
    </ul>
  );
}

/** A problem said plainly, near the thing it is about. */
export function Problem({ children }: { children: ReactNode }) {
  return (
    <p role="alert" className="flex gap-2 font-bold text-bad">
      <Icon name="alert" className="mt-0.5" />
      <span className="min-w-0">{children}</span>
    </p>
  );
}
