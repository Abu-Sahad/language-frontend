import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { SpeakPage } from "@/components/chapter/SpeakPage";
import { Icon } from "@/components/Icon";
import { BasicsLesson } from "@/components/lesson/BasicsLesson";
import { FullLesson } from "@/components/lesson/FullLesson";
import { GrammarLesson } from "@/components/lesson/GrammarLesson";
import { ListenLesson } from "@/components/lesson/ListenLesson";
import { PhrasesLesson, StoryLesson, WordsLesson } from "@/components/lesson/OtherLessons";
import { Runner } from "@/components/lesson/Runner";
import { LessonFoot, LessonHead, LessonKicker, OnePage } from "@/components/lesson/Shell";
import { SoundLesson } from "@/components/lesson/SoundLesson";
import { TalkLesson } from "@/components/lesson/TalkLesson";
import { getBasics, getConversation, getDay, getGrammar, getListeningItem, getPhrases, getSound, getStory, getWordPacks } from "@/lib/api";
import { bnNum as bn } from "@/lib/bn";
import { loadChapter, orNotFound } from "@/lib/chapter";
import { asExercise } from "@/lib/exercise";
import type { ChapterDetail, LevelStep } from "@/lib/types";

// The pages of a chapter: its lessons by number, the talking page and the test.

/** What page of the chapter an address means; null when there is no such page. */
function partOf(c: ChapterDetail, part: string) {
  if (part === "speak" || part === "test") return part;
  const n = Number(part);
  const step = Number.isInteger(n) ? c.steps[n - 1] : undefined;
  return step ? { n, step } : null;
}

export async function generateMetadata({ params }: PageProps<"/chapter/[n]/[part]">): Promise<Metadata> {
  const { n, part } = await params;
  const c = await loadChapter(n);
  const page = partOf(c, part);
  const title = !page ? c.titleBn : page === "speak" ? "বলুন ও লিখুন" : page === "test" ? "অধ্যায়ের টেস্ট" : page.step.kind === "grammar" ? page.step.label : page.step.labelBn;
  return { title: `${title} · Chapter ${c.n}` };
}

export default async function PartPage({ params }: PageProps<"/chapter/[n]/[part]">) {
  const { n, part } = await params;
  const c = await loadChapter(n);
  const page = partOf(c, part);
  if (!page) notFound();
  if (page === "speak")
    return (
      <article>
        <LessonHead c={c} title="Your turn to speak" titleBn="বলুন ও লিখুন: এই অধ্যায়ের সবকিছু নিজের কথায়" kicker="নিজের কথা" />
        <SpeakPage key={c.n} c={c} />
        <LessonFoot c={c} i={c.steps.length + 1} />
      </article>
    );
  if (page === "test") return <ChapterTest c={c} />;
  return (
    <article>
      <LessonHead c={c} title={page.step.label} titleBn={page.step.labelBn} kicker={<LessonKicker n={page.n} step={page.step} />} />
      {await lesson(page.step)}
      <LessonFoot c={c} i={page.n} />
    </article>
  );
}

/** The lesson itself, by its kind. */
async function lesson({ kind, slug }: LevelStep) {
  switch (kind) {
    case "basics":
      return <BasicsLesson key={slug} slug={slug} b={await getBasics()} />;
    case "grammar":
      return <GrammarLesson key={slug} t={await orNotFound(getGrammar(slug))} />;
    case "sounds":
      return <SoundLesson key={slug} s={await orNotFound(getSound(slug))} />;
    case "words": {
      const pack = (await getWordPacks()).find((p) => p.id === slug);
      return pack ? <WordsLesson key={slug} pack={pack} /> : notFound();
    }
    case "phrases": {
      const group = (await getPhrases()).find((g) => g.id === slug);
      return group ? <PhrasesLesson key={slug} group={group} /> : notFound();
    }
    case "reading":
      return <StoryLesson key={slug} s={await orNotFound(getStory(slug))} />;
    case "listening":
      return <ListenLesson key={slug} item={await orNotFound(getListeningItem(slug))} />;
    case "conversation":
      return <TalkLesson key={slug} c={await orNotFound(getConversation(slug))} />;
    case "plan":
      return <FullLesson key={slug} d={await orNotFound(getDay(Number(slug)))} />;
  }
}

function ChapterTest({ c }: { c: ChapterDetail }) {
  const total = c.test.questions.length;
  const after = c.lastInLevel
    ? { href: `/levels/${c.level}`, label: `${c.levelCode} লেভেল-আপ টেস্ট দিন` }
    : c.next
      ? { href: `/chapter/${c.next.n}`, label: `অধ্যায় ${bn(c.next.n)}: ${c.next.titleBn}` }
      : { href: "/levels", label: "সূচিপত্র" };
  return (
    <article>
      <LessonHead c={c} title="Chapter test" titleBn={`অধ্যায়ের টেস্ট: ${c.titleBn}`} kicker={`${bn(total)}টা প্রশ্ন`} />
      <OnePage>
        <Runner
          key={c.n}
          kind="chapter"
          slug={String(c.n)}
          items={c.test.questions.map(asExercise)}
          title="শুরু করুন"
          intro={`${bn(total)}টার মধ্যে ${bn(c.test.pass)}টা ঠিক হলে পাস, তখন অধ্যায়টা শেষ ধরা হবে। আগে থেকে জানা থাকলে পাঠ না পড়েও দিতে পারেন।`}
          passMark={c.test.pass}
          after={
            <Link href={after.href} className="btn-primary">
              {after.label}
              <Icon name="arrow-right" />
            </Link>
          }
        />
      </OnePage>
      <LessonFoot c={c} i={c.steps.length + 2} />
    </article>
  );
}
