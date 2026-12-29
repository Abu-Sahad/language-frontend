import Link from "next/link";
import { Contents } from "@/components/home/Contents";
import { HomeSwitch, Visitors } from "@/components/home/HomeSwitch";
import { LevelBook } from "@/components/home/LevelBook";
import { StartForm } from "@/components/home/StartForm";
import { Icon } from "@/components/Icon";
import { Runner } from "@/components/lesson/Runner";
import { GUTTER, Ruled } from "@/components/lesson/Shell";
import { getLevels, getTips } from "@/lib/api";
import { bnNum as bn } from "@/lib/bn";
import { STEP_KIND } from "@/lib/levelProgress";
import type { Exercise, LessonKind, Level, Tips } from "@/lib/types";

async function safe<T>(load: () => Promise<T>): Promise<T | null> {
  try {
    return await load();
  } catch {
    return null; // the page still opens when the server is down
  }
}

/** The chapter shown as an example: it has a lesson of every kind. */
const SAMPLE = 8;
/** What a learner does in each kind of lesson. */
const DOES: Partial<Record<LessonKind, string>> = {
  grammar: "বাংলায় বোঝানো, উদাহরণ আর চলমান ছবি। বাঙালিরা যে ভুলটা করে, সেটাও।",
  words: "শুনুন, বাক্যে দেখুন, তারপর বাংলা দেখে মনে করুন।",
  plan: "নতুন নিয়ম আর শব্দ একসাথে কথায় বসান।",
  sounds: "মুখ কীভাবে নড়বে জেনে মাইকে বলে মিলিয়ে নিন।",
  reading: "জানা শব্দে লেখা গল্প। আটকালে বাক্যে চাপ দিন, বাংলা আসবে।",
  listening: "আগে কানে শুনুন, পরে লেখা দেখুন। গতি কমানো যায়।",
  conversation: "দুজনের কথা শুনুন, তারপর একজনের অংশ আপনি বলুন।",
};

/** One lesson of each kind from the example chapter, as its real pages. */
function Inside({ levels }: { levels: Level[] }) {
  const c = levels.flatMap((l) => l.chapters).find((x) => x.n === SAMPLE);
  if (!c) return null;
  const rows = [
    ...c.steps
      .map((s, i) => ({ s, n: i + 1 }))
      .filter(({ s }, i, all) => DOES[s.kind] && all.findIndex((x) => x.s.kind === s.kind) === i)
      .map(({ s, n }) => ({ href: s.href, tile: bn(n), title: s.kind === "grammar" ? s.label : s.labelBn, kind: STEP_KIND[s.kind].bn, body: DOES[s.kind], minutes: s.minutes })),
    { href: `/chapter/${c.n}/speak`, tile: <Icon name="talk" />, title: "বলুন ও লিখুন", kind: null, body: "নিজের কথা বলুন, AI ভুল ধরে বাংলায় বুঝিয়ে দেয়।", minutes: null },
    { href: `/chapter/${c.n}/test`, tile: <Icon name="target" />, title: "অধ্যায়ের টেস্ট", kind: null, body: "পাস করলে পরের অধ্যায়। না হলে কোথায় ফাঁক, দেখিয়ে দেয়।", minutes: null },
  ];
  return (
    <>
      <p className="mt-2 max-w-2xl text-lg">
        যেমন{" "}
        <Link href={`/chapter/${c.n}`} className="flag align-[0.1em] text-base hover:brightness-95">
          Chapter {c.n}
        </Link>
        , {c.titleBn}। ভেতরে {bn(c.steps.length)}টা ছোট পাঠ, শেষে একটা টেস্ট।
      </p>
      <ol className="mt-5 border-t-[1.5px] border-ink">
        {rows.map((r) => (
          <li key={r.href} className="border-b-[1.5px] border-line last:border-ink">
            <Link href={r.href} className="flex items-center gap-3.5 py-2.5 transition-colors hover:bg-soft sm:-mx-3 sm:rounded-lg sm:px-3">
              <span className="grid size-10 shrink-0 place-items-center rounded-lg border-[1.5px] border-ink bg-white text-lg leading-none font-bold">{r.tile}</span>
              <span className="min-w-0 flex-1 leading-snug">
                <span className="font-bold">
                  {r.title}
                  {r.kind ? <span className="ml-2 text-sm text-deep">{r.kind}</span> : null}
                </span>
                <span className="block text-sm leading-snug">{r.body}</span>
              </span>
              {r.minutes ? <span className="shrink-0 text-sm text-muted">{bn(r.minutes)} মিনিট</span> : null}
            </Link>
          </li>
        ))}
      </ol>
    </>
  );
}

/** A taste of the practice pages, one of each kind. */
const TRY: Exercise[] = [
  { type: "choice", q: "She ___ a teacher.", bn: "সে একজন শিক্ষক।", options: ["am", "is", "are"], answer: 1, whyBn: "He, she আর একজনের নামের সাথে is বসে।" },
  { type: "fix", words: ["He", "go", "to", "school", "every", "day."], wrong: 1, right: "He goes to school every day.", whyBn: "রোজকার কাজে he বা she-র সাথে verb-এ s লাগে: goes।" },
  { type: "order", bn: "তুমি কোথায় থাকো?", tiles: ["live?", "do", "Where", "you"], accept: ["Where do you live?"], sentence: "Where do you live?" },
  { type: "type", bn: "আমি চা খাই না।", hint: "tea", accept: ["I don't drink tea.", "I do not drink tea.", "I don't have tea."] },
];

export default async function Home() {
  const [levels, tips] = await Promise.all([safe<Level[]>(getLevels), safe<Tips>(getTips)]);
  const chapters = levels?.reduce((n, l) => n + l.chapters.length, 0) ?? 0;
  const contents = levels ? <Contents notes={{ goals: Object.fromEntries(levels.map((l) => [l.id, l.goalBn])) }} /> : null;
  const Heading = "text-[1.75rem] sm:text-[2.25rem]";

  return (
    <>
      <HomeSwitch>
        <section className="grid border-b-[1.5px] border-ink xl:grid-cols-[minmax(0,1.08fr)_minmax(0,1fr)]">
          <div className="flex flex-col justify-center py-9 sm:py-14">
            <h1 className="text-[clamp(2rem,10vw,3.75rem)] leading-[1.12] xl:text-[clamp(2.75rem,3.7vw,3.9rem)]">
              <span className="block">
                <Ruled>A, B, C থেকে শুরু</Ruled>
              </span>
              <span className={`${GUTTER} block pt-1`}>শেষে ইংরেজিতে তর্ক</span>
            </h1>
            <div className={`${GUTTER} mt-6`}>
              <p className="max-w-xl text-xl leading-relaxed">
                {chapters ? `${bn(chapters)}টা অধ্যায়, একটার পর একটা। ` : ""}প্রতিটায় নিয়ম বুঝবেন বাংলায়, শব্দ শিখবেন, শুনবেন আর নিজের মুখে বলবেন। ভুল হলে AI শিক্ষক সাথে সাথে ধরিয়ে দেয়। পুরোটা ফ্রি।
              </p>
              <div className="mt-7 flex flex-wrap items-center gap-x-6 gap-y-4">
                <Link href="/chapter/1" className="btn-primary px-7 pt-3 pb-3.5 text-xl">
                  Chapter 1 খুলুন
                  <Icon name="arrow-right" className="size-6" />
                </Link>
                <Link href="/level-test" className="link text-lg">
                  কিছুটা জানি, আমার লেভেল দেখি
                </Link>
              </div>
            </div>
          </div>
          {levels ? (
            <div className="border-ink max-xl:border-t-[1.5px] xl:border-l-[1.5px]">
              <LevelBook levels={levels.map((l) => ({ id: l.id, code: l.code, goal: l.goalBn, chapters: l.chapters.map((c) => ({ n: c.n, title: c.titleBn })) }))} />
            </div>
          ) : null}
        </section>

        <section data-l="1" aria-labelledby="inside" className="border-b-[1.5px] border-ink xl:grid xl:grid-cols-[minmax(0,1fr)_25.5rem]">
          <div className={`${GUTTER} py-10 sm:py-14`}>
            <h2 id="inside" className={Heading}>
              একটা অধ্যায়ের ভেতরে
            </h2>
            {levels ? <Inside levels={levels} /> : null}
          </div>
          <div className="border-ink bg-soft px-4 py-10 max-xl:border-t-[1.5px] sm:px-8 xl:border-l-[1.5px] xl:px-7 xl:py-14">
            <div className="mx-auto max-w-xl">
              <Runner kind="warmup" slug="home" items={TRY} title="এখনই চারটা করে দেখুন" />
            </div>
          </div>
        </section>
      </HomeSwitch>

      {contents ? (
        <section aria-labelledby="contents" className={`${GUTTER} pt-10 pb-6 sm:pt-14`}>
          <div className="mb-6 flex flex-wrap items-baseline justify-between gap-x-6 gap-y-2">
            <h2 id="contents" className={Heading}>
              সব অধ্যায়
            </h2>
            <Link href="/levels" className="link">
              কোন অধ্যায়ে কী শিখবেন
            </Link>
          </div>
          {contents}
        </section>
      ) : null}

      <Visitors>
        <section id="start" className="scroll-mt-16 border-t-[1.5px] border-ink lg:grid lg:grid-cols-2">
          <div className={`${GUTTER} bg-flag py-10 sm:py-14`}>
            <div className="max-w-md">
              <h2 className={Heading}>নাম দিন, শুরু করুন</h2>
              <p className="mt-2 mb-6 text-lg">পাসওয়ার্ড লাগে না। নাম দিলে কোন পাঠ শেষ, কোন শব্দ মনে আছে, সব আপনার জন্য জমা থাকে।</p>
              <StartForm />
            </div>
          </div>
          {tips ? (
            <div className={`${GUTTER} border-ink py-10 max-lg:border-t-[1.5px] sm:py-14 lg:border-l-[1.5px]`}>
              <h2 className={Heading}>অনেকে যা জানতে চান</h2>
              <div className="mt-5 border-t-[1.5px] border-ink">
                {tips.faq.slice(0, 5).map((f) => (
                  <details key={f.q} className="group border-b-[1.5px] border-line">
                    <summary className="flex list-none items-start justify-between gap-3 py-3 text-lg leading-snug font-bold">
                      {f.q}
                      <Icon name="plus" className="mt-0.5 transition group-open:rotate-45" />
                    </summary>
                    <p className="pr-8 pb-4">{f.a}</p>
                  </details>
                ))}
              </div>
              <p className="mt-4">
                <Link href="/learn#faq" className="link">
                  আরও প্রশ্ন
                </Link>
              </p>
            </div>
          ) : null}
        </section>
      </Visitors>
    </>
  );
}
