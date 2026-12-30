"use client";

import Link from "next/link";
import { useState } from "react";
import { checkAnswer, markDone } from "@/lib/api";
import { bnNum as bn } from "@/lib/bn";
import { celebrate } from "@/lib/celebrate";
import { talkLevel } from "@/lib/levelProgress";
import type { ChapterDetail, LiveLink } from "@/lib/types";
import { Icon, type IconName } from "../Icon";
import { useLearner } from "../LearnerProvider";
import { Section, Spread } from "../lesson/Shell";
import { OpenAnswer } from "../OpenAnswer";
import { SpeakButton } from "../SpeakButton";
import { WritePad } from "../Writing";

const LIVE_ICON: Record<LiveLink["kind"], IconName> = { chat: "chat", scenario: "users", page: "book" };

/** After the lessons of a chapter: its words and rules in the learner's own talk and writing. */
export function SpeakPage({ c }: { c: ChapterDetail }) {
  const { user } = useLearner();
  const live: { href: string; icon: IconName; title: string; note: string }[] = [
    { href: `/partner?chapter=${c.n}`, icon: "phone", title: "বন্ধুর সাথে ফোনে কথা", note: "এই অধ্যায়ের বিষয় নিয়ে ৫–১০ মিনিটের আড্ডা।" },
    ...c.live.map((l) => ({ href: l.href, icon: LIVE_ICON[l.kind], title: l.labelBn, note: l.label })),
  ];
  return (
    <Spread
      left={
        <>
          <Section i={0} title="প্রশ্নগুলোর উত্তর দিন">
            <p>প্রশ্নটা শুনুন। কাগজে না লিখে সোজা মুখে বলার চেষ্টা করুন, দু-এক বাক্যই যথেষ্ট। আটকে গেলে দেওয়া শুরুটা ধরে এগোন।</p>
            <ol className="space-y-6">
              {c.talk.map(([en, bnText, start]) => (
                <li key={en}>
                  <OpenAnswer
                    label={en}
                    start={start}
                    check={async (text, userId) => {
                      const r = await checkAnswer({ userId, question: en, text, level: Math.min(5, Math.max(0, talkLevel(user) - 1)) });
                      return { ok: r.correct, verdict: r.correct ? "ঠিক বলেছেন" : "একটু ঠিক করে নিন", corrected: r.corrected, tip: r.tipBn, better: r.better };
                    }}
                    head={
                      <div className="flex items-start gap-1">
                        <div className="flex-1">
                          <p className="text-xl leading-snug font-bold">{en}</p>
                          <p className="text-muted">{bnText}</p>
                        </div>
                        <SpeakButton text={en} className="-mr-2" />
                      </div>
                    }
                  />
                </li>
              ))}
            </ol>
          </Section>
          <Section i={1} title="এবার লিখুন">
            <p>
              <b>{c.write[0]}</b>
              <span className="block text-muted">{c.write[1]}</span>
            </p>
            <WritePad key={c.n} prompt={c.write[0]} draftKey={`write.${c.n}`} />
          </Section>
          <Finished c={c} />
        </>
      }
      right={
        <section>
          <h2 className="text-xl sm:text-2xl">কারও সাথে বলতে চাইলে</h2>
          <p className="mt-1">AI, তবে কথা বলবে মানুষের মতোই। ভুল হলে হাসবে না, ঠিক করে দেবে।</p>
          <ul className="mt-3 border-t-[1.5px] border-line">
            {live.map((l) => (
              <li key={l.href} className="border-b-[1.5px] border-line">
                <Link href={l.href} className="group flex items-start gap-3 py-3.5">
                  <Icon name={l.icon} className="mt-0.5 size-7" />
                  <span className="min-w-0 flex-1">
                    <span className="block text-lg leading-snug font-bold">{l.title}</span>
                    <span className="mt-0.5 block text-sm">{l.note}</span>
                  </span>
                  <Icon name="arrow-right" className="mt-1 size-6 transition group-hover:translate-x-1" />
                </Link>
              </li>
            ))}
          </ul>
        </section>
      }
    />
  );
}

function Finished({ c }: { c: ChapterDetail }) {
  const { user, refresh } = useLearner();
  const [state, setState] = useState<"idle" | "busy" | "failed">("idle");
  const [xp, setXp] = useState(0);
  const done = !!user?.done.speak?.includes(String(c.n));
  const toTest = (
    <Link href={`/chapter/${c.n}/test`} className="btn-primary" prefetch>
      অধ্যায়ের টেস্ট দিন
      <Icon name="arrow-right" />
    </Link>
  );
  if (!user) return <div className="mt-10 sm:pl-[3.25rem]">{toTest}</div>;
  return (
    <div className="mt-10 sm:pl-[3.25rem]" aria-live="polite">
      {done ? (
        <div className="flex flex-wrap items-center gap-4">
          <p className="flex items-center gap-2 font-bold text-good">
            <Icon name="check" />
            এই পাতা শেষ
            {xp ? <span className="flag text-ink">+{bn(xp)} XP</span> : null}
          </p>
          {toTest}
        </div>
      ) : (
        <button
          type="button"
          className="btn-primary"
          disabled={state === "busy"}
          onClick={() => {
            setState("busy");
            markDone(user.id, "speak", String(c.n)).then(
              (r) => {
                setXp(r.xp);
                setState("idle");
                celebrate({ pieces: 60 });
                refresh();
              },
              () => setState("failed")
            );
          }}
        >
          <Icon name="check" />
          বলেছি আর লিখেছি
        </button>
      )}
      {state === "failed" ? <p className="mt-2 text-sm text-bad">সেভ হয়নি, আবার চাপুন।</p> : null}
    </div>
  );
}
