import Link from "next/link";
import { asExercise } from "@/lib/exercise";
import type { GrammarTopic, Lesson, LessonBlock } from "@/lib/types";
import { GrammarScene } from "../GrammarScene";
import { Icon } from "../Icon";
import { NextStepAfter } from "../NextStepAfter";
import { SpeakButton } from "../SpeakButton";
import { Marked } from "./Marked";
import { Runner } from "./Runner";
import { Section, Spread } from "./Shell";

const plain = (s: string) => s.replaceAll("*", "");

/** English sentences with the Bangla under each and a button to hear them. */
export function Examples({ rows }: { rows: [string, string][] }) {
  return (
    <ul className="border-t-[1.5px] border-line">
      {rows.map(([en, bn]) => (
        <li key={en} className="flex items-start justify-between gap-3 border-b-[1.5px] border-line py-2">
          <div>
            <p className="text-lg leading-snug font-bold">
              <Marked text={en} />
            </p>
            <p className="text-muted">{bn}</p>
          </div>
          <SpeakButton text={plain(en)} className="-mr-2" />
        </li>
      ))}
    </ul>
  );
}

function Table({ head, rows }: { head: string[] | null; rows: string[][] }) {
  return (
    <div className="thin-scrollbar overflow-x-auto">
      <table className="table-plain w-auto min-w-[min(100%,26rem)]">
        {head ? (
          <thead>
            <tr>
              {head.map((h, i) => (
                <th key={i}>
                  <Marked text={h} />
                </th>
              ))}
            </tr>
          </thead>
        ) : null}
        <tbody>
          {rows.map((r, i) => (
            <tr key={i}>
              {r.map((cell, k) => (
                <td key={k}>
                  <Marked text={cell} />
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function Block({ b, slug }: { b: LessonBlock; slug: string }) {
  if ("p" in b)
    return (
      <p>
        <Marked text={b.p} />
      </p>
    );
  if ("examples" in b) return <Examples rows={b.examples} />;
  if ("table" in b) return <Table {...b.table} />;
  if ("note" in b)
    return (
      <p className="rounded-xl bg-soft px-4 py-3">
        <Marked text={b.note} />
      </p>
    );
  return <GrammarScene slug={slug} />;
}

/** The older short lesson in the same shape, for a topic whose full lesson isn't written yet. */
function short(t: GrammarTopic): Lesson {
  return {
    intro: t.summaryBn,
    sections: [
      { title: "বুঝে নিন", blocks: [...t.explainBn.map((p) => ({ p })), { scene: true as const }] },
      { title: "নিয়ম", blocks: [{ table: { head: null, rows: t.rules } }] },
      { title: "উদাহরণ", blocks: [{ examples: t.examples }, { note: t.tipBn }] },
    ],
    mistakes: [],
    say: { taskBn: "নিয়মটা দিয়ে নিজের জীবনের তিনটা বাক্য জোরে বলুন।", starters: [] },
    exercises: [],
  };
}

/** What Bangla speakers say wrong: the wrong line struck out, the right one under it, and why. */
export function Mistakes({ list, columns = false }: { list: Lesson["mistakes"]; columns?: boolean }) {
  return (
    <ul className={`border-t-[1.5px] ${columns ? "grid gap-x-10 border-line md:grid-cols-2" : "border-line"}`}>
      {list.map((m) => (
        <li key={m.wrong} className="border-b-[1.5px] border-line py-3">
          <p className="flex items-start gap-2 text-lg leading-snug text-muted">
            <Icon name="close" className="mt-0.5 size-5 text-bad" />
            <span className="line-through decoration-bad decoration-2">{m.wrong}</span>
          </p>
          <p className="mt-1 flex items-start gap-2 text-lg leading-snug font-bold">
            <Icon name="check" className="mt-0.5 size-5 text-good" />
            <span>{m.right}</span>
          </p>
          <p className="mt-1 pl-7">{m.whyBn}</p>
        </li>
      ))}
    </ul>
  );
}

/** Lines to fill in aloud or on paper: how each sentence starts, on the lines of the exercise book. */
export function Starters({ lines }: { lines: string[] }) {
  return (
    <div className="overflow-hidden rounded-xl border-[1.5px] border-edge bg-white pt-1 pb-2">
      {lines.map((s) => (
        <span key={s} className="ruled px-4 text-xl">
          {s}
        </span>
      ))}
    </div>
  );
}

export function GrammarLesson({ t }: { t: GrammarTopic }) {
  const lesson = t.lesson ?? short(t);
  const n = lesson.sections.length;
  return (
    <Spread
      left={
        <>
          <p className="mb-9 text-xl leading-relaxed sm:text-[1.4375rem]">
            <Marked text={lesson.intro} />
          </p>
          {lesson.sections.map((s, i) => (
            <Section key={s.title} i={i} title={s.title}>
              {s.blocks.map((b, k) => (
                <Block key={k} b={b} slug={t.slug} />
              ))}
            </Section>
          ))}
          {lesson.mistakes.length ? (
            <Section i={n} title="এখানে আমাদের ভুল হয়">
              <Mistakes list={lesson.mistakes} />
            </Section>
          ) : null}
          <Section i={n + (lesson.mistakes.length ? 1 : 0)} title="এবার নিজের কথা বলুন">
            <p>{lesson.say.taskBn}</p>
            {lesson.say.starters.length ? <Starters lines={lesson.say.starters} /> : null}
            <Link href={`/teacher?lesson=g-${t.slug}`} className="btn-ghost">
              <Icon name="mic" />
              শিক্ষকের সাথে মুখে করুন
            </Link>
          </Section>
        </>
      }
      right={
        <Runner
          key={t.slug}
          kind="grammar"
          slug={t.slug}
          items={[...t.quiz.map((q, i) => asExercise({ ...q, item: `q-${t.slug}-${i}` })), ...lesson.exercises]}
          intro="পড়া শেষ হলে এগুলো করুন। ভুল হলে কারণটা সাথে সাথেই দেখা যাবে।"
          after={<NextStepAfter kind="grammar" slug={t.slug} />}
        />
      }
    />
  );
}
