"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { bnNum as bn } from "@/lib/bn";
import { Frames } from "../chapter/Frames";
import { Icon } from "../Icon";
import { Journey } from "../journey/Journey";

type Page = { id: number; code: string; goal: string };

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

/** How long the tour stays at each place. */
const STAY = 4200;

/**
 * The first thing a visitor sees: the whole course as a road. A level is a
 * place on it; choosing one takes the rickshaw there and shows a sentence the
 * learner will be able to say by then.
 */
export function RoadHero({ levels, chapters }: { levels: Page[]; chapters: number }) {
  const [at, setAt] = useState(0);
  const [touring, setTouring] = useState(false);
  const last = levels.length - 1;
  const level = levels[at];

  useEffect(() => {
    if (!touring) return;
    const t = window.setTimeout(() => (at < last ? setAt(at + 1) : setTouring(false)), STAY);
    return () => window.clearTimeout(t);
  }, [touring, at, last]);

  function tour() {
    if (touring) return setTouring(false);
    setTouring(true);
    setAt(at === last ? 0 : at + 1);
  }

  return (
    <section data-l={level?.id ?? 0} className="plate sky overflow-hidden">
      <span className="fringe" aria-hidden />
      <div className={`relative z-10 grid gap-x-12 gap-y-8 px-4 pt-12 sm:px-7 sm:pt-16 xl:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]`}>
        <div className="stagger">
          <h1 className="text-[clamp(1.625rem,8.6vw,4.25rem)] leading-[1.26] xl:text-[clamp(3rem,4.3vw,4.5rem)]">
            <span className="writes block">A, B, C থেকে শুরু</span>
            <span className="block">শেষে ইংরেজিতে তর্ক</span>
          </h1>
          <p className="mt-5 max-w-xl text-lg leading-relaxed sm:text-xl">
            {chapters ? `${bn(chapters)}টা অধ্যায়, একটার পর একটা। ` : ""}নিয়ম বুঝবেন বাংলায়, শব্দ শিখবেন, শুনবেন আর নিজের মুখে বলবেন। ভুল হলে AI শিক্ষক সাথে সাথে ধরিয়ে দেয়। পুরোটা ফ্রি।
          </p>
          <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-4">
            <Link href="/chapter/1" className="btn-primary px-7 pt-3 pb-3.5 text-xl">
              Chapter 1 খুলুন
              <Icon name="arrow-right" className="size-6" />
            </Link>
            <Link href="/level-test" className="text-lg font-bold underline decoration-ink/40 decoration-[1.5px] underline-offset-4 hover:decoration-ink">
              কিছুটা জানি, আমার লেভেল দেখি
            </Link>
          </div>
        </div>
        {level ? (
          <div className="min-w-0">
            <div role="tablist" aria-label="লেভেল" className="flex gap-1 rounded-xl bg-white/45 p-1">
              {levels.map((l, i) => (
                <button
                  key={l.id}
                  type="button"
                  role="tab"
                  aria-selected={i === at}
                  onClick={() => {
                    setTouring(false);
                    setAt(i);
                  }}
                  className={`flex-1 rounded-lg px-1 pt-1 pb-1.5 text-sm leading-tight font-bold transition sm:text-base ${i === at ? "bg-ink text-white" : "hover:bg-white/70"}`}
                >
                  {l.code}
                </button>
              ))}
            </div>
            <div key={at} role="tabpanel" className="mt-4 animate-slide sm:min-h-[13.5rem]">
              <p className="mb-2.5 font-bold">{level.code} শেষে যেমন কথা বলতে পারবেন</p>
              <Frames frames={[LINES[at]]} />
            </div>
            <button type="button" onClick={tour} className="btn-ghost mt-4 text-sm" aria-pressed={touring}>
              <Icon name={touring ? "pause" : "play"} />
              {touring ? "থামান" : "পুরো পথ ঘুরে দেখুন"}
            </button>
          </div>
        ) : null}
      </div>
      {level ? <Journey whole at={at * 1000 + [340, 620, 560, 440, 480, 560, 640][at]} level={level.id} className="home-road mt-2" /> : null}
    </section>
  );
}
