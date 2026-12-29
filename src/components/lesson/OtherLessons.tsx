import Link from "next/link";
import { asExercise } from "@/lib/exercise";
import type { PhraseGroup, Story, WordPack } from "@/lib/types";
import { Icon } from "../Icon";
import { NextStepAfter } from "../NextStepAfter";
import { Shadowing } from "../Shadowing";
import { StoryReader } from "../StoryReader";
import { WordDrill } from "../WordDrill";
import { Runner } from "./Runner";
import { Below, Section, Spread } from "./Shell";
import { WordTable } from "./WordTable";

/** Words of one topic: heard, covered, remembered, used. */
export function WordsLesson({ pack }: { pack: WordPack }) {
  return (
    <Spread
      left={
        <>
          <Section i={0} title="শুনুন আর সাথে বলুন">
            <p>শব্দটার সাথে নিচের বাক্যটাও পড়ুন, শব্দ একা একা মনে থাকে না। তারপর এক পাশ ঢেকে নিজেকে পরীক্ষা করুন।</p>
            <WordTable words={pack.words} />
          </Section>
          <Section i={1} title="নিজের কথায় বসান">
            <p>পাঁচটা শব্দ বেছে নিন। প্রতিটা দিয়ে নিজের জীবনের একটা সত্যি বাক্য বানিয়ে জোরে বলুন।</p>
            <Link href="/journal" className="btn-ghost">
              <Icon name="pencil" />
              ডায়েরিতে লিখে ভুল দেখান
            </Link>
          </Section>
        </>
      }
      right={<WordDrill key={pack.id} kind="words" slug={pack.id} words={pack.words} />}
    />
  );
}

/** Ready sentences for one situation, learnt whole. */
export function PhrasesLesson({ group }: { group: PhraseGroup }) {
  const words = group.phrases.map(([en, bn]) => ({ en, bn }));
  return (
    <Spread
      left={
        <>
          <Section i={0} title="পুরো বাক্যটাই শিখুন">
            <p>এগুলো ভেঙে ভেঙে শব্দ ধরে মুখস্থ করার দরকার নেই। পুরো বাক্যটা একসাথে শুনুন, একই সুরে বলুন। দরকারের সময় আস্ত বাক্যটাই মুখে আসবে।</p>
            <WordTable words={words} />
          </Section>
          <Section i={1} title="কোথায় বলবেন, ভেবে রাখুন">
            <p>তিনটা বাক্য বেছে নিন। কার সাথে, কোন জায়গায় এই সপ্তাহে বলতে পারবেন, মনে মনে ঠিক করুন। তারপর AI-এর সাথে একবার মহড়া দিন।</p>
            <Link href="/chat" className="btn-ghost">
              <Icon name="chat" />
              চ্যাটে মহড়া দিন
            </Link>
          </Section>
        </>
      }
      right={<WordDrill key={group.id} kind="phrases" slug={group.id} words={words} />}
    />
  );
}

/** A story with its questions beside it, then read aloud line by line. */
export function StoryLesson({ s }: { s: Story }) {
  return (
    <>
      <Spread
        left={
          <Section i={0} title="গল্পটা পড়ুন">
            <StoryReader key={s.slug} sentences={s.sentences} />
          </Section>
        }
        right={
          <Runner
            key={s.slug}
            kind="reading"
            slug={s.slug}
            items={s.questions.map(asExercise)}
            title="গল্পটা বুঝেছেন?"
            intro="উত্তর মনে না পড়লে গল্পে ফিরে খুঁজে নিন, সেটাও পড়ার অনুশীলন।"
            after={<NextStepAfter kind="reading" slug={s.slug} />}
          />
        }
      />
      <Below>
        <Section i={1} title="এবার জোরে পড়ুন" id="shadow">
          <Shadowing
            key={`sh-${s.slug}`}
            storeKey={`story-${s.slug}`}
            lines={s.sentences.map(([en, bnText]) => ({ en, bn: bnText }))}
            intro="একটা বাক্য শুনুন, তারপর একই সুরে পড়ুন। চোখ, কান আর মুখ একসাথে কাজ করলে গল্পের শব্দগুলো নিজের হয়ে যায়।"
          />
        </Section>
      </Below>
    </>
  );
}
