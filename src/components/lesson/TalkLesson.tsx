"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { markDone } from "@/lib/api";
import { bnNum as bn } from "@/lib/bn";
import { compareWords } from "@/lib/compare";
import { useListen } from "@/lib/listen";
import type { Conversation } from "@/lib/types";
import { Icon } from "../Icon";
import { useLearner } from "../LearnerProvider";
import { NextStepAfter } from "../NextStepAfter";
import { Shadowing } from "../Shadowing";
import { MicButton, Sheet } from "../Sheet";
import { SpeakButton, speak, stopSpeaking } from "../SpeakButton";
import { Script } from "./Script";
import { Below, Section, Spread } from "./Shell";

type Side = "A" | "B";
const nameOf = (c: Conversation, who: Side) => (c.roles[who] === "You" ? "আপনি" : c.roles[who]);

export function TalkLesson({ c }: { c: Conversation }) {
  return (
    <>
      <Spread
        left={
          <Section i={0} title="শুনুন, পড়ুন, বুঝুন">
            <Script lines={c.lines.map(([who, en, bnText]) => ({ who: nameOf(c, who), en, bn: bnText, pitch: who === "A" ? 1.12 : 0.88 }))} label="পুরো কথা শুনুন" />
          </Section>
        }
        right={<RolePlay key={c.slug} c={c} />}
      />
      <Below>
        <Section i={1} title="একই সুরে বলুন" id="shadow">
          <Shadowing
            key={`sh-${c.slug}`}
            storeKey={`conv-${c.slug}`}
            lines={c.lines.map(([who, en, bnText]) => ({ en, bn: bnText, who: nameOf(c, who) }))}
            doneKind="conversation"
            doneSlug={c.slug}
          />
        </Section>
      </Below>
    </>
  );
}

const MINE: Record<number, string> = {};

/**
 * The learner is one of the two. The other's lines are heard; at the
 * learner's turn only the Bangla is there, and the English is said aloud
 * (into the microphone, if there is one), then compared.
 */
function RolePlay({ c }: { c: Conversation }) {
  const { user, learnerId, refresh } = useLearner();
  const mic = useListen({ userId: user?.id, src: "shadow" });
  const [me, setMe] = useState<Side>("B");
  /** How many lines are on the page. */
  const [shown, setShown] = useState(0);
  /** What was heard at each of the learner's turns; "" when the answer was only looked at. */
  const [mine, setMine] = useState<Record<number, string>>(MINE);
  const [xp, setXp] = useState<number | null>(null);
  const end = useRef<HTMLDivElement>(null);
  const run = useRef(0);

  useEffect(
    () => () => {
      run.current++;
      stopSpeaking();
    },
    []
  );
  useEffect(() => {
    if (shown) end.current?.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }, [shown, mine]);

  const last = shown - 1;
  const myTurn = shown > 0 && c.lines[last][0] === me && mine[last] === undefined;
  const finished = shown === c.lines.length && !myTurn;

  /** Shows line `i`; the other person's is read, and then the next one comes by itself. */
  function goTo(i: number) {
    const id = ++run.current;
    if (i >= c.lines.length) return complete();
    setShown(i + 1);
    if (c.lines[i][0] === me) return;
    speak(c.lines[i][1], 0.85, () => id === run.current && (i + 1 < c.lines.length ? goTo(i + 1) : complete()));
  }
  function answered(text: string) {
    setMine({ ...mine, [last]: text });
    if (last === c.lines.length - 1) complete();
  }
  function complete() {
    if (!learnerId || xp !== null) return;
    void markDone(learnerId, "conversation", c.slug).then(
      (r) => {
        setXp(r.xp);
        refresh();
      },
      () => {}
    );
  }
  function begin(as: Side) {
    run.current++;
    stopSpeaking();
    mic.cancel();
    setMe(as);
    setMine({});
    setShown(0);
  }

  return (
    <section aria-label="আপনার পালা">
      <h2 className="text-xl sm:text-2xl">এবার আপনি একজন</h2>
      {shown === 0 ? (
        <div className="mt-2 space-y-4">
          <p>অন্যজনের কথা শুনবেন। আপনার পালায় শুধু বাংলাটা থাকবে, ইংরেজিতে আপনি বলবেন। হুবহু না মিললেও চলবে, মানে ঠিক থাকলেই হলো।</p>
          <div className="flex flex-wrap items-center gap-2" role="radiogroup" aria-label="আপনি কে">
            <span className="font-bold">আপনি হবেন</span>
            {(["B", "A"] as const).map((x) => (
              <button
                key={x}
                type="button"
                role="radio"
                aria-checked={me === x}
                onClick={() => setMe(x)}
                className={`rounded-lg border-[1.5px] border-edge px-3 pt-0.5 pb-1 font-bold transition-colors ${me === x ? "bg-ink text-white" : "bg-white hover:bg-flag"}`}
              >
                {c.roles[x] === "You" ? "নিজে" : c.roles[x]}
              </button>
            ))}
          </div>
          <button type="button" className="btn-primary" onClick={() => goTo(0)}>
            শুরু করুন
            <Icon name="arrow-right" />
          </button>
        </div>
      ) : (
        <>
          <ol className="mt-4 space-y-3" aria-live="polite">
            {c.lines.slice(0, shown).map(([who, en, bnText], i) => {
              if (who !== me)
                return (
                  <li key={i} className="mr-8 animate-rise">
                    <span className="text-sm font-bold">{nameOf(c, who)}</span>
                    <div className="flex items-start rounded-xl rounded-tl-none border-[1.5px] border-edge bg-white py-1.5 pr-1 pb-2 pl-3.5">
                      <span className="min-w-0 flex-1">
                        <span className="block leading-snug font-bold">{en}</span>
                        <span className="block text-sm text-muted">{bnText}</span>
                      </span>
                      <SpeakButton text={en} className="px-1.5" />
                    </div>
                  </li>
                );
              if (i === last && myTurn) return null;
              const said = mine[i];
              const { marks, score } = compareWords(en, said ?? "");
              return (
                <li key={i} className="ml-8 animate-rise">
                  <div className="flex items-start rounded-xl rounded-tr-none bg-ink py-1.5 pr-1 pb-2 pl-3.5 text-white">
                    <span className="min-w-0 flex-1">
                      <span className="block leading-snug font-bold">
                        {said
                          ? en.split(/\s+/).map((w, k) => (
                              <span key={k} className={marks[k] && !marks[k].ok ? "underline decoration-flag decoration-2 underline-offset-4" : ""}>
                                {w}{" "}
                              </span>
                            ))
                          : en}
                      </span>
                      {said ? <span className="block text-sm opacity-80">আপনি বলেছেন: {said} ({bn(score)}%)</span> : null}
                    </span>
                    <SpeakButton text={en} className="px-1.5 text-white! hover:bg-white/15!" />
                  </div>
                </li>
              );
            })}
          </ol>

          <div ref={end} className="scroll-mt-28 scroll-mb-24 pt-1">
            {finished ? (
              <div className="mt-4 animate-rise space-y-3">
                <p className="text-lg font-bold text-good">
                  কথা শেষ। {xp ? <span className="flag text-ink">+{bn(xp)} XP</span> : null}
                </p>
                <div className="flex flex-wrap gap-2">
                  <NextStepAfter kind="conversation" slug={c.slug} />
                  <button type="button" className="btn-ghost" onClick={() => begin(me === "A" ? "B" : "A")}>
                    <Icon name="repeat" />
                    এবার অন্যজন হোন
                  </button>
                </div>
              </div>
            ) : myTurn ? (
              <div className="mt-2 animate-rise">
                <p className="font-bold">আপনার পালা</p>
                <Sheet>
                  <p className="pt-1 text-xl font-bold">{c.lines[last][2]}</p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    <MicButton mic={mic} main label="ইংরেজিতে বলুন" onPress={() => mic.start({ hint: c.lines[last][1], onText: answered })} />
                    <button type="button" className={mic.mode ? "btn-ghost" : "btn-primary"} onClick={() => answered("")}>
                      বলেছি, মিলিয়ে দেখি
                    </button>
                  </div>
                  {mic.error ? <p className="mt-2 text-sm text-bad">{mic.error}</p> : null}
                </Sheet>
              </div>
            ) : c.lines[last][0] === me ? (
              <button type="button" className="btn-primary mt-3" onClick={() => goTo(shown)} autoFocus>
                কথা এগোক
                <Icon name="arrow-right" />
              </button>
            ) : null}
          </div>
        </>
      )}
    </section>
  );
}

/** After a conversation: the same place with the AI. */
export function TalkMore({ href, label }: { href: string; label: string }) {
  return (
    <Link href={href} className="btn-ghost">
      <Icon name="phone" />
      {label}
    </Link>
  );
}
