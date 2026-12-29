"use client";

import Link from "next/link";
import { useState } from "react";
import { bnNum as bn } from "@/lib/bn";
import { Frames } from "../chapter/Frames";
import { Icon } from "../Icon";

type Page = { id: number; code: string; goal: string; chapters: { n: number; title: string }[] };

/** A sentence a learner can say by the end of each level, with words to change in it. */
const LINES: { en: string; bn: string; slots: [string, string][][] }[] = [
  { en: "My name is {0}.", bn: "আমার নাম {0}।", slots: [[["Rahim", "রহিম"], ["Nadia", "নাদিয়া"], ["Shuvo", "শুভ"]]] },
  { en: "I go to work {0}.", bn: "আমি {0} কাজে যাই।", slots: [[["by bus", "বাসে"], ["on foot", "হেঁটে"], ["at nine", "নয়টায়"]]] },
  { en: "Yesterday I {0}.", bn: "কাল আমি {0}।", slots: [[["missed the bus", "বাস ধরতে পারিনি"], ["met an old friend", "এক পুরোনো বন্ধুর দেখা পেয়েছি"], ["cooked for my family", "বাসার সবার জন্য রান্না করেছি"]]] },
  { en: "I have worked here for {0}.", bn: "আমি এখানে {0} ধরে কাজ করছি।", slots: [[["three years", "তিন বছর"], ["six months", "ছয় মাস"], ["a long time", "অনেক দিন"]]] },
  { en: "If I were you, I would {0}.", bn: "আপনার জায়গায় থাকলে আমি {0}।", slots: [[["take the job", "চাকরিটা নিতাম"], ["call her now", "এখনই তাকে ফোন করতাম"], ["wait a little", "একটু অপেক্ষা করতাম"]]] },
  { en: "I should have {0}.", bn: "আমার উচিত ছিল {0}।", slots: [[["told you earlier", "আপনাকে আগে জানানো"], ["checked the date", "তারিখটা দেখে নেওয়া"], ["asked for help", "সাহায্য চাওয়া"]]] },
  { en: "Rarely have I {0}.", bn: "{0}।", slots: [[["met such a patient teacher", "এত ধৈর্যশীল শিক্ষক আমি কমই পেয়েছি"], ["read such a clear report", "এত পরিষ্কার রিপোর্ট আমি কমই পড়েছি"], ["heard a better answer", "এর চেয়ে ভালো উত্তর আমি কমই শুনেছি"]]] },
];

/** The seven levels as page flags: turn to one and see what you can say there. */
export function LevelBook({ levels }: { levels: Page[] }) {
  const [at, setAt] = useState(0);
  const level = levels[at];
  return (
    <div data-l={level.id} className="flex h-full flex-col bg-soft px-4 pt-5 pb-7 transition-colors duration-300 sm:px-8 xl:px-9">
      <div role="tablist" aria-label="লেভেল" className="flex gap-1 sm:gap-1.5">
        {levels.map((l, i) => (
          <button
            key={l.id}
            type="button"
            role="tab"
            aria-selected={i === at}
            data-l={l.id}
            onClick={() => setAt(i)}
            className={`rounded-lg border-[1.5px] px-1.5 pt-1 pb-1.5 text-sm leading-tight font-bold transition max-sm:flex-1 sm:px-2.5 sm:text-base ${i === at ? "border-ink bg-flag" : "border-transparent bg-flag/55 hover:bg-flag"}`}
          >
            {l.code}
          </button>
        ))}
      </div>
      <div key={at} role="tabpanel" className="mt-6 animate-slide">
        <p className="mb-3 text-lg font-bold">{level.code} শেষে যেমন কথা বলতে পারবেন</p>
        <Frames frames={[LINES[at]]} />
        <p className="mt-7 font-bold">এই লেভেলে যা শিখবেন</p>
        <p className="mt-0.5">{level.goal}</p>
      </div>
      <div className="mt-auto flex flex-wrap items-end justify-between gap-3 pt-6">
        <ol className="flex flex-wrap gap-1.5" aria-label={`${level.code}-এর অধ্যায়`}>
          {level.chapters.map((c) => (
            <li key={c.n}>
              <Link href={`/chapter/${c.n}`} title={c.title} aria-label={`Chapter ${c.n}: ${c.title}`} className="grid size-9 place-items-center rounded-lg border-[1.5px] border-ink bg-white font-bold transition hover:-translate-y-0.5 hover:bg-flag">
                {bn(c.n)}
              </Link>
            </li>
          ))}
        </ol>
        {at + 1 < levels.length ? (
          <button type="button" className="btn-ghost" onClick={() => setAt(at + 1)}>
            তার পরে?
            <Icon name="arrow-right" />
          </button>
        ) : null}
      </div>
    </div>
  );
}
