"use client";

import Link from "next/link";
import { useRef, useState, type ReactNode } from "react";
import { saveDay } from "@/lib/api";
import { bnNum as bn } from "@/lib/bn";
import { celebrateOnce } from "@/lib/celebrate";
import type { DayDetail, DayExercise, Exercise, User } from "@/lib/types";
import { useStoredState } from "@/lib/useStoredState";
import { Flashcards } from "../Flashcards";
import { Icon, type IconName } from "../Icon";
import { useLearner } from "../LearnerProvider";
import { NextStepAfter } from "../NextStepAfter";
import { Shadowing } from "../Shadowing";
import { SpeakButton } from "../SpeakButton";
import { SpeechCheck } from "../SpeechCheck";
import { TenseDrill } from "../TenseDrill";
import { WeekGoal } from "../WeekGoal";
import { Examples, Mistakes } from "./GrammarLesson";
import { Runner } from "./Runner";
import { Script } from "./Script";
import { OnePage, Section, Spread } from "./Shell";
import { WordTable } from "./WordTable";

// A full lesson: the chapter's grammar and words brought together in a
// conversation. It is long, so it has its own small tabs, in the order to do
// them; each ends with "done, the next one", which ticks its tasks. All tasks
// ticked, the lesson is done.

/** One tab: what it shows and which tasks of the checklist it finishes. */
type Part = { id: string; label: string; icon: IconName; tasks: number[]; body: ReactNode };

const isText = (v: unknown): v is string => typeof v === "string";

const exercise = (x: DayExercise): Exercise =>
  x.type === "choice"
    ? { type: "choice", q: x.q, bn: "", options: x.options, answer: x.answer, whyBn: x.whyBn ?? "" }
    : x.type === "order"
      ? { type: "order", bn: x.bn, tiles: x.words, accept: [x.answer], sentence: x.en }
      : { type: "type", bn: x.bn, hint: "", accept: x.accept };

type Log = { tasks: boolean[]; hours: string; note: string };

/** The ticks, hours and note of a full lesson, saved as they are made, one after the other. */
function useLog(user: User | null, day: number, size: number) {
  const { setDayProgress } = useLearner();
  const saved = user?.progress[day];
  const id = user?.id ?? null;
  const [draft, setDraft] = useState<{ id: string | null; log: Log } | null>(null);
  const [state, setState] = useState<"idle" | "saving" | "saved" | "failed">("idle");
  const queue = useRef<Promise<void>>(Promise.resolve());
  const typing = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  const log: Log =
    draft && draft.id === id
      ? draft.log
      : { tasks: saved?.tasks?.length === size ? saved.tasks : Array<boolean>(size).fill(false), hours: saved?.hours != null ? String(saved.hours) : "", note: saved?.note ?? "" };

  function save(next: Log) {
    if (!id) return;
    const hours = next.hours.trim() === "" ? null : Number(next.hours);
    if (hours !== null && (!Number.isFinite(hours) || hours < 0 || hours > 24)) return;
    setState("saving");
    queue.current = queue.current.then(() =>
      saveDay(id, day, { tasks: next.tasks, hours, note: next.note }).then(
        (r) => {
          setDayProgress(day, r);
          setState("saved");
          if (r.status === "done" && saved?.status !== "done") celebrateOnce(`day-${day}`);
        },
        () => setState("failed")
      )
    );
  }

  return {
    log,
    state,
    retry: () => save(log),
    tick(list: number[], on = true) {
      const next = { ...log, tasks: log.tasks.map((t, i) => (list.includes(i) ? on : t)) };
      setDraft({ id, log: next });
      clearTimeout(typing.current);
      save(next);
    },
    /** Hours and note are saved a moment after the typing stops. */
    write(change: Partial<Log>) {
      const next = { ...log, ...change };
      setDraft({ id, log: next });
      clearTimeout(typing.current);
      typing.current = setTimeout(() => save(next), 800);
    },
  };
}

export function FullLesson({ d }: { d: DayDetail }) {
  const { user } = useLearner();
  const day = useLog(user, d.day, d.checklist.length);
  const parts = d.type === "lesson" ? lessonParts(d) : reviewParts(d);
  const all: Part[] = [...parts, { id: "end", label: "শেষ", icon: "flag", tasks: [], body: <End d={d} day={day} user={user} /> }];
  const [open, setOpen] = useStoredState<string>(`lesson.${d.day}.part`, all[0].id, isText);
  const at = Math.max(0, all.findIndex((p) => p.id === open));
  const top = useRef<HTMLDivElement>(null);
  const finished = (p: Part) => p.tasks.length > 0 && p.tasks.every((t) => day.log.tasks[t]);

  function go(i: number) {
    setOpen(all[i].id);
    // The new tab starts at its beginning, not where the last one was left.
    if (top.current && top.current.getBoundingClientRect().top < 0) top.current.scrollIntoView({ block: "start" });
  }

  return (
    <div ref={top} className="scroll-mt-[4.1rem]">
      <div role="tablist" aria-label="এই পাঠের অংশ" className="no-scrollbar sticky top-[4.1rem] z-20 flex overflow-x-auto border-b-[1.5px] border-line bg-white">
        {all.map((p, i) => (
          <button
            key={p.id}
            type="button"
            role="tab"
            id={`tab-${p.id}`}
            aria-selected={i === at}
            aria-controls="lesson-part"
            onClick={() => go(i)}
            className={`flex min-w-max flex-1 items-center justify-center gap-2 border-r-[1.5px] border-line px-4 pt-2 pb-2.5 font-bold transition-colors last:border-r-0 ${i === at ? "bg-flag" : "text-muted hover:bg-soft hover:text-ink"}`}
          >
            <Icon name={finished(p) ? "check" : p.icon} className={`size-5 ${finished(p) && i !== at ? "text-good" : ""}`} />
            {p.label}
          </button>
        ))}
      </div>
      <div id="lesson-part" role="tabpanel" aria-labelledby={`tab-${all[at].id}`} key={all[at].id}>
        {all[at].body}
      </div>
      {at < all.length - 1 ? (
        <div className="flex justify-center border-t-[1.5px] border-line bg-soft px-4 py-5">
          <button
            type="button"
            className="btn-primary"
            onClick={() => {
              if (!finished(all[at])) day.tick(all[at].tasks);
              go(at + 1);
            }}
          >
            {finished(all[at]) ? null : <Icon name="check" />}
            {finished(all[at]) ? "পরের অংশ" : "এটা হয়েছে, পরের অংশ"}: {all[at + 1].label}
            <Icon name="arrow-right" />
          </button>
        </div>
      ) : null}
    </div>
  );
}

// ---------- The tabs of a lesson ----------

function lessonParts(d: DayDetail): Part[] {
  const x = d.lesson;
  const examples = d.extras?.examples ?? {};
  const mistakes = x ? [x.mistake] : [];
  return [
    ...(x
      ? [
          {
            id: "listen",
            label: "শুনুন",
            icon: "headphones" as const,
            tasks: [0],
            body: (
              <Spread
                left={
                  <Section i={0} title={x.dialogue.titleBn}>
                    <p>একবার পুরোটা শুনুন, বাংলা দেখে মানে বুঝুন। তারপর বাংলা লুকিয়ে আরেকবার। এই পাঠের নিয়ম আর শব্দগুলো কোথায় বসেছে, খেয়াল করুন।</p>
                    <Script lines={x.dialogue.lines} />
                  </Section>
                }
                right={
                  <div>
                    <h2 className="text-xl sm:text-2xl">এবার আপনার মুখে</h2>
                    <div className="mt-3">
                      <Shadowing key={`day-${d.day}`} storeKey={`day-${d.day}`} lines={x.dialogue.lines} />
                    </div>
                  </div>
                }
              />
            ),
          },
        ]
      : []),
    ...(d.grammar
      ? [
          {
            id: "rule",
            label: "নিয়ম",
            icon: "pencil" as const,
            tasks: [1],
            body: (
              <Spread
                left={
                  <>
                    <Section i={0} title="নিয়মটা এক নজরে">
                      <Formula text={d.grammar.formula} />
                      <p>{d.grammar.explainBn}</p>
                      <Examples rows={d.grammar.examples.map((e) => [e.en, e.bn])} />
                    </Section>
                    {x?.plus ? (
                      <Section i={1} title={x.plus.titleBn}>
                        <Formula text={x.plus.formula} />
                        <p>{x.plus.explainBn}</p>
                        <Examples rows={x.plus.examples.map((e) => [e.en, e.bn])} />
                      </Section>
                    ) : null}
                  </>
                }
                right={
                  <div className="space-y-9">
                    {mistakes.length ? (
                      <section>
                        <h2 className="text-xl sm:text-2xl">এখানে আমাদের ভুল হয়</h2>
                        <div className="mt-3">
                          <Mistakes list={mistakes} />
                        </div>
                      </section>
                    ) : null}
                    <SpeechCheck key={`speech-${d.day}`} sentences={d.grammar.examples} />
                  </div>
                }
              />
            ),
          },
        ]
      : []),
    {
      id: "words",
      label: "শব্দ",
      icon: "words",
      tasks: [2],
      body: (
        <Spread
          left={
            <>
              <Section i={0} title={`এই পাঠের ${bn(d.words.length)}টা শব্দ`}>
                <WordTable words={d.words.map((w) => ({ en: w.en, bn: w.bn, example: examples[w.en] }))} />
                {d.extraBn ? <p className="rounded-xl bg-soft px-4 py-3">{d.extraBn}</p> : null}
              </Section>
              {x?.phrases.length ? (
                <Section i={1} title="আস্ত মুখস্থ করার বাক্য">
                  <p>এগুলো ভাঙবেন না। যেমন আছে তেমনই মুখে তুলে নিন, কথার মধ্যে সরাসরি বসে যাবে।</p>
                  <Examples rows={x.phrases.map((p) => [p.en, p.bn])} />
                </Section>
              ) : null}
              {d.verbList.length ? (
                <Section i={x?.phrases.length ? 2 : 1} title={d.verbsShowPast ? "Verb আর তার past form" : `আরও ${bn(d.verbList.length)}টা verb`}>
                  <p>{d.verbsShowPast ? "জোড়া ধরে জোরে পড়ুন, ছড়ার মতো: go, went; eat, ate।" : "এখন শুধু শব্দ আর মানে। এগুলোর past form পরে আসবে।"}</p>
                  <WordTable
                    words={d.verbList.map((v) =>
                      d.verbsShowPast ? { en: `${v.present} → ${v.past}`, say: `${v.present}, ${v.past}`, bn: v.bn, example: v.pastExample } : { en: v.present, bn: v.bn, example: v.example }
                    )}
                  />
                </Section>
              ) : null}
            </>
          }
          right={
            <div className="space-y-6">
              <Flashcards key={`day-${d.day}`} words={d.words} examples={examples} title="কার্ড উল্টে মিলিয়ে নিন" />
              <div>
                <p>চিনতে পারা আর মনে করে বলতে পারা এক জিনিস নয়। চার ধাপে নিজের করে নিন: দেখুন, চিনুন, মনে করে বলুন, বাক্যে বসান।</p>
                <Link href={`/daily-words?day=${d.day}`} className="btn-ghost mt-3">
                  <Icon name="cards" />
                  চার ধাপে শিখুন
                </Link>
              </div>
            </div>
          }
        />
      ),
    },
    {
      id: "do",
      label: "অনুশীলন",
      icon: "blocks",
      tasks: [3, 4],
      body: <Practice d={d} />,
    },
    { id: "say", label: "বলুন", icon: "mic", tasks: [5, 6], body: <Say d={d} /> },
  ];
}

/** Lessons 7, 14 … 45: nothing new; the ones before brought back, then a test. */
function reviewParts(d: DayDetail): Part[] {
  const [from, to] = d.reviewDays ?? [1, 1];
  return [
    {
      id: "words",
      label: "শব্দ",
      icon: "words",
      tasks: [0],
      body: (
        <OnePage>
          <Section i={0} title="আগের পাঠগুলোর শব্দ">
            <p>
              নতুন কিছু নেই। পূর্ণ পাঠ {bn(from)} থেকে {bn(to)} পর্যন্ত যা শিখেছেন, এক এক করে মনে করুন। যেটা মনে আসে না, সেটা একটু পরে আবার আসবে।
            </p>
            {d.reviewWords.length ? (
              <Flashcards key={`review-${d.day}`} words={d.reviewWords} title={`${bn(d.reviewWords.length)}টা শব্দ`} />
            ) : (
              <Link href="/practice/words" className="btn-primary">
                সব পাঠের শব্দ ঝালাই করুন
                <Icon name="arrow-right" />
              </Link>
            )}
          </Section>
        </OnePage>
      ),
    },
    { id: "do", label: "অনুশীলন", icon: "blocks", tasks: [], body: <Practice d={d} /> },
    { id: "say", label: "বলুন", icon: "mic", tasks: [3], body: <Say d={d} /> },
    {
      id: "test",
      label: "টেস্ট",
      icon: "target",
      tasks: [2],
      body: (
        <OnePage>
          <Section i={0} title="কী কী পারছেন, আগে নিজেই মিলিয়ে দেখুন">
            <WeekGoal week={d.week} />
          </Section>
          {d.testId ? (
            <Section i={1} title={d.type === "final" ? "শেষ টেস্ট" : `রিভিশন টেস্ট ${bn(d.testId)}`}>
              <p>২০টা প্রশ্ন, আগের পাঠগুলো থেকে মিশিয়ে। ১৬টা বা তার বেশি ঠিক হলে আপনি পরের পাঠের জন্য তৈরি।</p>
              <Link href={`/test/${d.testId}`} className="btn-primary">
                টেস্ট শুরু করুন
                <Icon name="arrow-right" />
              </Link>
            </Section>
          ) : null}
        </OnePage>
      ),
    },
  ];
}

/** The pattern of a sentence, on the lines of the exercise book. */
function Formula({ text }: { text: string }) {
  return (
    <div className="overflow-hidden rounded-xl border-[1.5px] border-edge bg-white pt-1 pb-2">
      {text.split(/\s+·\s+/).map((line) => (
        <span key={line} className="ruled px-4 text-xl font-bold">
          {line}
        </span>
      ))}
    </div>
  );
}

function Practice({ d }: { d: DayDetail }) {
  const items = d.extras?.exercises.map(exercise) ?? [];
  const tense = (
    <Section i={0} title="Tense: সময় বুঝে verb">
      <TenseDrill key={`tense-${d.day}`} day={d.day} drill={d.tense} />
    </Section>
  );
  if (!items.length) return <OnePage>{tense}</OnePage>;
  return <Spread left={tense} right={<Runner key={`ex-${d.day}`} kind="exercise" slug={`day-${d.day}`} items={items} title={d.type === "lesson" ? "এই পাঠ থেকে" : "আগের পাঠগুলো থেকে"} />} />;
}

function Say({ d }: { d: DayDetail }) {
  const { user } = useLearner();
  const pron = d.lesson?.pron;
  const classed = !!user?.done.class?.includes(`day-${d.day}`);
  const talked = !!user?.done.talk?.includes(`day-${d.day}`);
  const tasks = (
    <>
      <Section i={0} title="জোরে বলুন">
        <p>{d.speak}</p>
      </Section>
      <Section i={1} title="খাতায় লিখুন">
        <p>{d.write}</p>
        <Link href="/journal" className="btn-ghost">
          <Icon name="pencil" />
          ডায়েরিতে লিখে ভুল দেখান
        </Link>
      </Section>
    </>
  );
  const withAi = (
    <section>
      <h2 className="text-xl sm:text-2xl">এবার কারও সাথে</h2>
      <ul className="mt-3 border-t-[1.5px] border-line">
        <Live href={`/teacher?lesson=day-${d.day}`} icon="board" title="শিক্ষকের সাথে ক্লাস" done={classed}>
          ১৫ মিনিট। বাংলায় বুঝিয়ে দেবেন, মুখে মুখে অনুশীলন করাবেন, ভুল হলে তখনই ঠিক করে দেবেন।
        </Live>
        <Live href={`/partner?day=${d.day}`} icon="phone" title="বন্ধুর সাথে ফোনে কথা" done={talked}>
          ৫–১০ মিনিট এই পাঠের বিষয় নিয়ে আড্ডা, যা শিখলেন সেটাই কাজে লাগিয়ে।
        </Live>
      </ul>
    </section>
  );
  return (
    <Spread
      left={
        <>
          {tasks}
          {pron ? (
            <Section i={2} title="উচ্চারণে একটা জিনিস">
              <p>{pron.tipBn}</p>
              <ul className="flex flex-wrap gap-2">
                {pron.examples.map((e) => (
                  <li key={e} className="flex items-center rounded-lg border-[1.5px] border-edge pl-3 font-bold">
                    {e}
                    <SpeakButton text={e} slow />
                  </li>
                ))}
              </ul>
              {pron.sound ? (
                <Link href={`/sounds/${pron.sound}`} className="link">
                  এই ধ্বনির পুরো পাঠ
                </Link>
              ) : null}
            </Section>
          ) : null}
        </>
      }
      right={withAi}
    />
  );
}

/** A talk with the AI, as a row to press. */
function Live({ href, icon, title, done, children }: { href: string; icon: IconName; title: string; done: boolean; children: ReactNode }) {
  return (
    <li className="border-b-[1.5px] border-line">
      <Link href={href} className="group flex items-start gap-3 py-3.5">
        <Icon name={icon} className="mt-0.5 size-7" />
        <span className="min-w-0 flex-1">
          <span className="flex items-center gap-2 text-lg leading-snug font-bold">
            {title}
            {done ? <Icon name="check" className="size-5 text-good" /> : null}
          </span>
          <span className="mt-0.5 block text-sm">{children}</span>
        </span>
        <Icon name="arrow-right" className="mt-1 size-6 transition group-hover:translate-x-1" />
      </Link>
    </li>
  );
}

/** The last tab: what is ticked and what is not, a note, and where to go on. */
function End({ d, day, user }: { d: DayDetail; day: ReturnType<typeof useLog>; user: User | null }) {
  const { log, state } = day;
  const left = log.tasks.filter((t) => !t).length;
  return (
    <Spread
      left={
        <Section i={0} title={left ? `আর ${bn(left)}টা বাকি` : "পাঠটা শেষ"}>
          <p>{left ? "যেগুলো সত্যিই করেছেন, সেগুলোয় টিক দিন। সব টিক পড়লে পাঠটা শেষ ধরা হবে।" : "সব কাজ হয়েছে। দু-তিন দিন পরে শব্দগুলো নিজে থেকেই রিভিশনে আসবে।"}</p>
          <ul className="border-t-[1.5px] border-line">
            {d.checklist.map((item, i) => (
              <li key={item} className="border-b-[1.5px] border-line">
                <label className="flex cursor-pointer items-start gap-3 py-2.5 hover:bg-soft">
                  <input type="checkbox" checked={log.tasks[i]} onChange={() => day.tick([i], !log.tasks[i])} className="peer sr-only" />
                  <span
                    aria-hidden
                    className={`mt-0.5 grid size-6 shrink-0 place-items-center rounded-md border-[1.5px] outline-offset-2 outline-brand peer-focus-visible:outline-[2.5px] ${log.tasks[i] ? "border-good bg-good text-white" : "border-edge bg-white"}`}
                  >
                    {log.tasks[i] ? <Icon name="check" className="size-4" /> : null}
                  </span>
                  <span className={log.tasks[i] ? "text-muted" : "font-bold"}>{item}</span>
                </label>
              </li>
            ))}
          </ul>
          {!user ? (
            <p>
              টিকগুলো সেভ রাখতে{" "}
              <Link href="/#start" className="link">
                নাম দিয়ে শুরু করুন
              </Link>
              ।
            </p>
          ) : null}
          {state === "failed" ? (
            <p className="text-bad" role="alert">
              সেভ হয়নি, ইন্টারনেট দেখে নিন।{" "}
              <button type="button" className="link text-bad" onClick={day.retry}>
                আবার সেভ করুন
              </button>
            </p>
          ) : null}
          {left ? null : <NextStepAfter kind="plan" slug={String(d.day)} />}
        </Section>
      }
      right={
        <div className="space-y-8">
          {user ? (
            <section>
              <h2 className="text-xl sm:text-2xl">নিজের জন্য লিখে রাখুন</h2>
              <label className="mt-3 block">
                <span className="text-sm font-bold">কোথায় আটকেছেন, কোন শব্দটা কঠিন</span>
                <textarea value={log.note} maxLength={1000} rows={3} onChange={(e) => day.write({ note: e.target.value })} className="field mt-1" />
              </label>
              <label className="mt-3 flex items-center gap-3">
                <span className="text-sm font-bold">কত ঘণ্টা লাগল?</span>
                <input type="number" inputMode="decimal" min={0} max={24} step={0.5} value={log.hours} onChange={(e) => day.write({ hours: e.target.value })} className="field w-24 py-1.5" placeholder="1.5" />
              </label>
              <p className="mt-2 h-6 text-sm text-muted" aria-live="polite">
                {state === "saving" ? "সেভ হচ্ছে…" : state === "saved" ? "সেভ হয়েছে" : ""}
              </p>
            </section>
          ) : null}
          {d.extras?.more.length ? (
            <section>
              <h2 className="text-xl sm:text-2xl">আরও করতে চাইলে</h2>
              <ul className="mt-3 border-t-[1.5px] border-line">
                {d.extras.more.map((m) => (
                  <Live
                    key={m.href}
                    href={m.href}
                    icon={m.kind === "sounds" ? "mic" : m.kind === "words" ? "words" : "chat"}
                    title={m.label}
                    done={m.kind !== "chat" && !!user?.done[m.kind].includes(m.slug)}
                  >
                    {m.labelBn} · {bn(m.minutes)} মিনিট
                  </Live>
                ))}
              </ul>
            </section>
          ) : null}
        </div>
      }
    />
  );
}
