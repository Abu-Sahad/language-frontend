"use client";

import { useMemo } from "react";
import { seeded } from "@/lib/judgeWord";
import type { Exercise, SoundLesson as Lesson } from "@/lib/types";
import { useStoredState } from "@/lib/useStoredState";
import { NextStepAfter } from "../NextStepAfter";
import { SpeakButton, speakSequence } from "../SpeakButton";
import { SpeechCheck } from "../SpeechCheck";
import { Runner } from "./Runner";
import { Section, Spread } from "./Shell";

const isCount = (v: unknown): v is number => typeof v === "number";

/** What the exercise asks when the lesson has no question of its own. */
const ASK: Record<string, string> = { "word-stress": "জোর কোন অংশে?", "silent-letters": "কোন অক্ষরটা বলা হয় না?" };

/**
 * Pairs: ten times one word of a pair is said, and the learner tells which;
 * another round brings other ones. Else the lesson's own list, shuffled.
 */
function rounds(s: Lesson, round: number): Exercise[] {
  const seed = `${s.id}-${round}`;
  if (s.drill?.length)
    return seeded(s.drill, seed).map(([say, options, answer]) => ({ type: "listen", say, show: say, options, answer, ask: s.askBn ?? ASK[s.id] ?? "শেষের শব্দটা কেমন?" }));
  const both = (s.pairs ?? []).flatMap(([a, aBn, b, bBn]) => [0, 1].map((answer) => ({ options: [a, b], hints: [aBn, bBn], answer })));
  const pool = Array.from({ length: Math.ceil(10 / Math.max(1, both.length)) }, () => both).flat();
  return seeded(pool, seed)
    .slice(0, 10)
    .map((x) => ({ type: "listen", say: x.options[x.answer], ask: "কোন শব্দটা শুনলেন?", ...x }));
}

export function SoundLesson({ s }: { s: Lesson }) {
  const [round, setRound] = useStoredState<number>(`round.${s.id}`, 0, isCount);
  const items = useMemo(() => rounds(s, round), [s, round]);
  const pairs = s.pairs ?? [];

  return (
    <Spread
      left={
        <>
          <Section i={0} title="মুখে কীভাবে বানাবেন">
            <ol className="space-y-3">
              {s.howBn.map((h, i) => (
                <li key={h} className="flex gap-3 text-lg leading-relaxed">
                  <span aria-hidden className="mt-0.5 grid size-7 shrink-0 place-items-center rounded-full border-[1.5px] border-edge text-sm font-bold">
                    {i + 1}
                  </span>
                  <span>{h}</span>
                </li>
              ))}
            </ol>
          </Section>
          {pairs.length ? (
            <Section i={1} title="জোড়ায় জোড়ায় শুনুন">
              <p>একটা ধ্বনি বদলালেই মানে বদলে যায়। প্রতিটা জোড়া পরপর শুনুন, তারপর দুটোই জোরে বলুন।</p>
              <ul className="border-t-[1.5px] border-line">
                {pairs.map(([a, aBn, b, bBn]) => (
                  <li key={a + b} className="grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto] items-center gap-x-3 border-b-[1.5px] border-line py-1.5">
                    {[
                      [a, aBn],
                      [b, bBn],
                    ].map(([en, bn]) => (
                      <span key={en} className="flex items-center gap-1 leading-tight">
                        <SpeakButton text={en} className="-ml-2 px-1.5" />
                        <span className="min-w-0">
                          <b className="block text-lg">{en}</b>
                          <span className="text-sm text-muted">{bn}</span>
                        </span>
                      </span>
                    ))}
                    <button
                      type="button"
                      onClick={() => speakSequence([a, b, a, b].map((text) => ({ text, rate: 0.7 })))}
                      className="rounded-lg border-[1.5px] border-line px-2.5 pt-0.5 pb-1 text-sm font-bold transition-colors hover:border-ink hover:bg-soft"
                    >
                      পরপর
                    </button>
                  </li>
                ))}
              </ul>
            </Section>
          ) : null}
          <Section i={pairs.length ? 2 : 1} title="বাক্যে বলে দেখুন" id="speech-check">
            <SpeechCheck sentences={s.practice.map(([en, bn]) => ({ en, bn }))} />
          </Section>
        </>
      }
      right={
        <Runner
          key={s.id}
          kind="sounds"
          slug={s.id}
          items={items}
          title={pairs.length ? "কান তৈরি করুন" : "শুনে ধরুন"}
          intro={pairs.length ? "একটা শব্দ বলা হবে, দুটোর মধ্যে কোনটা শুনলেন ধরুন। কান যেটা আলাদা করতে পারে, মুখও সেটা আলাদা করে বলতে শেখে।" : "শব্দটা শুনুন, তারপর উত্তর দিন।"}
          after={<NextStepAfter kind="sounds" slug={s.id} />}
          onRestart={() => setRound((r) => r + 1)}
        />
      }
    />
  );
}
