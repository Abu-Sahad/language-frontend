import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { DayChecklist } from "@/components/DayChecklist";
import { DayDialogue } from "@/components/DayDialogue";
import { DayExercises } from "@/components/DayExercises";
import { DayMore } from "@/components/DayMore";
import { DayNav, type DaySection } from "@/components/DayNav";
import { DayTalkCard } from "@/components/DayTalkCard";
import { Flashcards } from "@/components/Flashcards";
import { PageSkeleton } from "@/components/PageSkeleton";
import { SpeakButton } from "@/components/SpeakButton";
import { SpeechCheck } from "@/components/SpeechCheck";
import { TenseDrill } from "@/components/TenseDrill";
import { WeekGoal } from "@/components/WeekGoal";
import { ApiError, getConversations, getDay, getGrammarList, getStories } from "@/lib/api";
import type { DayDetail, DayLesson } from "@/lib/types";

async function loadDay(param: string): Promise<DayDetail> {
  const n = Number(param);
  if (!Number.isInteger(n) || n < 1 || n > 45) notFound();
  try {
    return await getDay(n);
  } catch (e) {
    if (e instanceof ApiError && e.status === 404) notFound();
    throw e;
  }
}

export async function generateMetadata({ params }: PageProps<"/day/[day]">): Promise<Metadata> {
  const n = Number((await params).day);
  try {
    const d = await getDay(n);
    return { title: `Day ${d.day}: ${d.title} — ${d.titleBn}` };
  } catch {
    return { title: "দিনের পাঠ" };
  }
}

export default function DayPage({ params }: PageProps<"/day/[day]">) {
  return (
    <Suspense fallback={<PageSkeleton blocks={4} />}>
      <DayContent params={params} />
    </Suspense>
  );
}

async function DayContent({ params }: { params: PageProps<"/day/[day]">["params"] }) {
  const d = await loadDay((await params).day);
  const isLesson = d.type === "lesson";
  // Library lessons that go with this day (optional extras).
  const [topics, talks, stories] = await Promise.all([
    getGrammarList().catch(() => []),
    getConversations().catch(() => []),
    getStories().catch(() => []),
  ]);
  const related = [
    ...topics.filter((t) => t.day === d.day).map((t) => ({ href: `/grammar/${t.slug}`, icon: "🧠", text: `Grammar: ${t.title}` })),
    ...talks.filter((t) => t.day === d.day).map((t) => ({ href: `/conversations/${t.slug}`, icon: "🎭", text: `কথোপকথন: ${t.titleBn}` })),
    ...stories.filter((t) => t.day === d.day).map((t) => ({ href: `/reading/${t.slug}`, icon: "📖", text: `গল্প: ${t.title}` })),
  ];

  const x = d.lesson;
  // Lesson steps: listen → understand the grammar → words → practise → speak.
  const step = isLesson
    ? { listen: 1, learn: x ? 2 : 1, memorize: x ? 3 : 2, tense: x ? 4 : 3, practice: x ? 5 : 4 }
    : { listen: 0, learn: 0, memorize: 0, tense: 1, practice: 2 };
  const sections: DaySection[] = [
    ...(x ? [{ id: "listen", label: "🎧 শুনুন" }] : []),
    ...(d.grammar ? [{ id: "learn", label: "📘 শিখুন" }] : []),
    ...(d.words.length ? [{ id: "memorize", label: "🧠 শব্দ" }] : []),
    ...(d.extras?.exercises.length ? [{ id: `ex-${d.day}`, label: "✏️ অনুশীলন" }] : []),
    ...(d.verbList.length ? [{ id: "verbs", label: "🔤 Verb" }] : []),
    { id: "tense", label: "⏱️ Tense" },
    { id: "practice", label: "🗣️ বলুন ও লিখুন" },
    { id: "talk", label: "📞 AI-এর সাথে কথা" },
    ...(d.grammar ? [{ id: "speech-check", label: "🎙️ উচ্চারণ" }] : []),
    { id: "checklist", label: "✅ চেকলিস্ট" },
  ];

  return (
    <div className="space-y-6">
      <header className="hero">
        <nav className="text-sm text-white/70" aria-label="আপনি এখানে">
          <Link href="/levels" className="hover:text-white hover:underline">
            🪜 কোর্স
          </Link>{" "}
          ›{" "}
          <Link href="/plan" className="hover:text-white hover:underline">
            ৪৫ দিনের পাঠ
          </Link>{" "}
          › Day {d.day}
        </nav>
        <div className="mt-4 flex flex-wrap items-center gap-2">
          <span className="chip bg-sun text-night">{isLesson ? "নতুন পাঠ" : d.type === "final" ? "শেষ দিন · Final Test" : "রিভিশন + টেস্ট"}</span>
          <span className="chip bg-white/10 text-white">
            সপ্তাহ {d.week.n}: {d.week.titleBn}
          </span>
          <span className="chip bg-white/10 text-white">লেভেল {d.week.level}</span>
        </div>
        <h1 className="mt-3 text-3xl font-bold sm:text-5xl">
          Day {d.day}: {d.title}
        </h1>
        <p className="bn mt-2 text-lg text-white/80">{d.titleBn}</p>
        {x ? (
          <p className="bn mt-5 flex max-w-3xl items-start gap-3 rounded-2xl bg-white/10 px-4 py-3 ring-1 ring-white/15">
            <span aria-hidden>🎯</span>
            <span>
              <strong className="text-sun">আজ শেষে আপনি পারবেন:</strong> {x.canDo}
            </span>
          </p>
        ) : null}
      </header>

      <DayNav day={d.day} sections={sections} total={d.checklist.length} />

      {isLesson ? <LessonSteps hasDialogue={!!x} /> : <ReviewIntro d={d} />}

      {!isLesson ? <WeekGoal week={d.week} /> : null}

      {x ? (
        <section className="card" aria-labelledby="listen">
          <StepTitle id="listen" n={step.listen} title="শুনুন" sub={`কথোপকথন: ${x.dialogue.titleBn}`} />
          <p className="bn mt-3 text-sm text-muted">আগে পুরোটা শুনুন, বাংলা দেখে মানে বুঝুন। আজকের grammar আর শব্দগুলো এখানে কীভাবে বসেছে খেয়াল করুন।</p>
          <div className="mt-4">
            <DayDialogue day={d.day} dialogue={x.dialogue} />
          </div>
        </section>
      ) : null}

      {d.grammar ? (
        <section className="card" aria-labelledby="learn">
          <StepTitle id="learn" n={step.learn} title="শিখুন" sub="আজকের grammar" />
          <p className="mt-4 rounded-xl bg-brand-soft px-4 py-3 font-mono text-base font-semibold text-brand sm:text-lg">
            {d.grammar.formula}
          </p>
          <p className="bn mt-4 text-lg">{d.grammar.explainBn}</p>
          <ul className="mt-4 divide-y divide-line rounded-xl border border-line">
            {d.grammar.examples.map((e) => (
              <li key={e.en} className="flex items-start justify-between gap-3 p-3">
                <div>
                  <p className="text-lg font-semibold">{e.en}</p>
                  <p className="bn text-muted">{e.bn}</p>
                </div>
                <div className="flex">
                  <SpeakButton text={e.en} />
                  <SpeakButton text={e.en} slow />
                </div>
              </li>
            ))}
          </ul>
          {x?.plus ? <PlusPoint plus={x.plus} /> : null}
          {x ? <MistakeBox mistake={x.mistake} /> : null}
        </section>
      ) : null}

      {d.words.length > 0 ? (
        <section className="space-y-4" aria-labelledby="memorize">
          <div className="card">
            <StepTitle id="memorize" n={step.memorize} title="মুখস্থ করুন" sub={x ? "আজকের ১০টা শব্দ আর ৪টা কাজের বাক্য" : "আজকের ১০টা শব্দ"} />
            <WordTable words={d.words} examples={d.extras?.examples ?? {}} />
            {d.extraBn ? <p className="bn mt-3 rounded-xl bg-paper p-3">{d.extraBn}</p> : null}
            {x ? <Phrases phrases={x.phrases} /> : null}
            <Link href={`/daily-words?day=${d.day}`} className="btn-primary mt-4">
              📚 ৪ ধাপে শিখুন: দেখুন → চিনুন → মনে করে বলুন → বাক্যে
            </Link>
          </div>
          <Flashcards key={`day-${d.day}`} words={d.words} title="Flashcard দিয়ে যাচাই করুন" />
        </section>
      ) : null}

      {d.extras?.exercises.length ? <DayExercises key={`ex-${d.day}`} day={d.day} exercises={d.extras.exercises} /> : null}

      {d.verbList.length > 0 ? (
        <section className="card" aria-labelledby="verbs">
          <h2 id="verbs" className="text-xl font-semibold">
            {d.verbsShowPast ? "Verb-এর past form" : "আজকের Starter Kit verb"}{" "}
            <span className="text-muted">
              (Verb {d.verbs?.[0]}–{d.verbs?.[1]})
            </span>
          </h2>
          <p className="mt-1 text-sm text-muted">
            {d.verbsShowPast
              ? "Past form-গুলো জোরে পড়ুন: go – went, eat – ate…"
              : "আজ শুধু present form আর বাংলা অর্থ মুখস্থ করুন। Past form আসবে Day 18–19-এ।"}
          </p>
          <div className="mt-4 grid gap-2 sm:grid-cols-2">
            {d.verbList.map((v) => (
              <div key={v.n} className="flex items-center justify-between rounded-xl border border-line px-3 py-2">
                <span>
                  <span className="mr-2 text-sm text-muted">{v.n}.</span>
                  <span className="font-semibold">{v.present}</span>
                  {d.verbsShowPast ? <span className="text-brand"> → {v.past}</span> : null}
                  <span className="bn ml-2 text-muted">({v.bn})</span>
                </span>
                <SpeakButton text={d.verbsShowPast ? `${v.present}, ${v.past}` : v.present} />
              </div>
            ))}
          </div>
          {d.starter ? (
            <p className="mt-4 text-sm">
              আজ Starter Kit থেকে <strong>{d.starter}</strong> অংশটাও পড়ুন:{" "}
              <Link href="/starter" className="font-semibold text-brand underline">
                Starter Kit খুলুন
              </Link>
            </p>
          ) : null}
        </section>
      ) : null}

      <section className="card" aria-labelledby="tense">
        <StepTitle
          id="tense"
          n={step.tense}
          title="Tense: নিজে বলুন"
          sub={isLesson ? "কথা বলতে tense লাগে: আজকের tense + আগের সবগুলো মিশিয়ে" : "এ পর্যন্ত শেখা সব tense মিশিয়ে"}
        />
        <div className="mt-4">
          <TenseDrill key={`tense-${d.day}`} day={d.day} drill={d.tense} />
        </div>
      </section>

      {d.reviewWords.length > 0 ? (
        <Flashcards
          key={`review-${d.day}`}
          words={d.reviewWords}
          title={`রিভিশন: Day ${d.reviewDays?.[0]}–${d.reviewDays?.[1]}-এর শব্দ (${d.reviewWords.length}টা)`}
        />
      ) : null}

      {d.type === "final" ? (
        <div className="card">
          <p>
            আজ পুরো ৪৫ দিনের শব্দ রিভিশন করুন:{" "}
            <Link href="/practice?mode=words" className="font-semibold text-brand underline">
              শব্দ অনুশীলন পাতায় যান
            </Link>
          </p>
        </div>
      ) : null}

      <section className="card" aria-labelledby="practice">
        <StepTitle id="practice" n={step.practice} title="বলুন ও লিখুন" sub="আজকের practice" />
        {x ? <PronFocus pron={x.pron} /> : null}
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <div className="rounded-xl bg-paper p-4">
            <p className="font-semibold">লিখুন (খাতায়)</p>
            <p className="bn mt-1">{d.write}</p>
          </div>
          <div className="rounded-xl bg-paper p-4">
            <p className="font-semibold">বলুন (জোরে)</p>
            <p className="bn mt-1">{d.speak}</p>
          </div>
        </div>
        <div className="mt-4 flex flex-wrap gap-2">
          <Link href="/practice?mode=sentence" className="btn-ghost">
            🧩 বাক্য সাজাও
          </Link>
          <Link href="/practice?mode=listen" className="btn-ghost">
            🎧 শুনে লেখো
          </Link>
          <Link href="/review" className="btn-ghost">
            🔁 আজকের রিভিশন
          </Link>
        </div>
      </section>

      <div id="talk">
        <DayTalkCard day={d.day} title={d.titleBn} />
      </div>
      {d.extras?.more.length ? <DayMore items={d.extras.more} /> : null}

      {related.length > 0 ? (
        <section className="card border-violet/30 bg-violet-soft" aria-label="আজকের সাথে মিলিয়ে">
          <h2 className="font-semibold">আজকের পাঠের সাথে মিলিয়ে (লাইব্রেরি থেকে)</h2>
          <div className="mt-3 flex flex-wrap gap-2">
            {related.map((x) => (
              <Link key={x.href} href={x.href} className="btn-ghost">
                <span aria-hidden>{x.icon}</span> {x.text}
              </Link>
            ))}
          </div>
        </section>
      ) : null}

      {d.testId ? (
        <div className="card flex flex-wrap items-center justify-between gap-3 border-brand/40 bg-brand-soft">
          <div>
            <p className="text-lg font-semibold">
              {d.type === "final" ? "Final Test" : `সাপ্তাহিক Test ${d.testId}`}
            </p>
            <p className="text-muted">২০টা প্রশ্ন · ৮০% বা তার বেশি পেলে আপনি প্রস্তুত</p>
          </div>
          <Link href={`/test/${d.testId}`} className="btn-primary">
            টেস্ট শুরু করুন
          </Link>
        </div>
      ) : null}

      {d.grammar ? (
        <div id="speech-check">
          <SpeechCheck key={`speech-${d.day}`} sentences={d.grammar.examples} />
        </div>
      ) : null}

      <div id="checklist">
        <DayChecklist key={`check-${d.day}`} day={d.day} checklist={d.checklist} />
      </div>

      <nav className="flex justify-between gap-3" aria-label="Day navigation">
        {d.prev ? (
          <Link href={`/day/${d.prev}`} className="btn-ghost">
            ← Day {d.prev}
          </Link>
        ) : (
          <span />
        )}
        <Link href="/plan" className="btn-ghost">
          সব দিন
        </Link>
        {d.next ? (
          <Link href={`/day/${d.next}`} className="btn-ghost">
            Day {d.next} →
          </Link>
        ) : (
          <span />
        )}
      </nav>
    </div>
  );
}

function StepTitle({ id, n, title, sub }: { id: string; n: number; title: string; sub: string }) {
  return (
    <div className="flex items-center gap-3">
      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-brand text-lg font-bold text-white">
        {n}
      </span>
      <div>
        <h2 id={id} className="text-xl font-semibold leading-tight">
          {title}
        </h2>
        <p className="text-sm text-muted">{sub}</p>
      </div>
    </div>
  );
}

function LessonSteps({ hasDialogue }: { hasDialogue: boolean }) {
  return (
    <p className="bn flex flex-wrap items-center gap-x-2 gap-y-1 rounded-2xl border border-dashed border-line bg-white/60 px-4 py-3 text-sm text-muted">
      <b className="text-ink">কীভাবে করবেন:</b>
      <span>নিচের নম্বর দেওয়া ধাপগুলো উপর থেকে নিচে ({hasDialogue ? "শুনুন → শিখুন → শব্দ → অনুশীলন → বলুন" : "শিখুন → শব্দ → অনুশীলন → বলুন"}), প্রায় ২০–৩০ মিনিট।</span>
      <span>উপরের বোতাম চাপলে সেই অংশে যাবেন। শেষে চেকলিস্টে টিক দিন।</span>
    </p>
  );
}

function PlusPoint({ plus }: { plus: NonNullable<DayLesson["plus"]> }) {
  return (
    <div className="mt-6 rounded-2xl border border-violet/30 bg-violet-soft/50 p-4">
      <p className="text-sm font-semibold text-violet">➕ আজকের দ্বিতীয় পয়েন্ট</p>
      <h3 className="bn mt-1 text-lg font-semibold">{plus.titleBn}</h3>
      <p className="mt-2 rounded-xl bg-white px-3 py-2 font-mono font-semibold text-violet">{plus.formula}</p>
      <p className="bn mt-3">{plus.explainBn}</p>
      <ul className="mt-3 divide-y divide-line rounded-xl border border-line bg-white">
        {plus.examples.map((e) => (
          <li key={e.en} className="flex items-start justify-between gap-3 p-3">
            <div>
              <p className="font-semibold">{e.en}</p>
              <p className="bn text-sm text-muted">{e.bn}</p>
            </div>
            <SpeakButton text={e.en} />
          </li>
        ))}
      </ul>
    </div>
  );
}

function MistakeBox({ mistake }: { mistake: DayLesson["mistake"] }) {
  return (
    <div className="mt-6 rounded-2xl border border-warn/40 bg-warn-soft p-4">
      <p className="font-semibold">⚠️ বাংলাভাষীদের সাধারণ ভুল</p>
      <p className="mt-2 flex items-start gap-2">
        <span aria-label="ভুল">❌</span>
        <span className="text-bad line-through decoration-bad/50">{mistake.wrong}</span>
      </p>
      <p className="mt-1 flex items-start gap-2">
        <span aria-label="সঠিক">✅</span>
        <span className="font-semibold text-good">{mistake.right}</span>
      </p>
      <p className="bn mt-2 text-sm">{mistake.whyBn}</p>
    </div>
  );
}

function Phrases({ phrases }: { phrases: DayLesson["phrases"] }) {
  return (
    <div className="mt-6">
      <h3 className="font-semibold">💬 আজকের কাজের বাক্য</h3>
      <p className="bn text-sm text-muted">পুরো বাক্যটাই একসাথে মুখস্থ করুন। এগুলো রেডিমেড, কথায় সরাসরি বসিয়ে দেওয়া যায়।</p>
      <ul className="mt-3 grid gap-2 sm:grid-cols-2">
        {phrases.map((p) => (
          <li key={p.en} className="flex items-center justify-between gap-2 rounded-xl bg-paper px-3 py-2">
            <span className="min-w-0">
              <span className="block font-semibold">{p.en}</span>
              <span className="bn block text-sm text-muted">{p.bn}</span>
            </span>
            <SpeakButton text={p.en.replace(/…/g, "")} />
          </li>
        ))}
      </ul>
    </div>
  );
}

function PronFocus({ pron }: { pron: DayLesson["pron"] }) {
  return (
    <div className="mt-4 rounded-xl border border-brand/30 bg-brand-soft p-4">
      <p className="font-semibold">🎙️ আজকের উচ্চারণ</p>
      <p className="bn mt-1">{pron.tipBn}</p>
      <div className="mt-2 flex flex-wrap gap-2">
        {pron.examples.map((e) => (
          <span key={e} className="inline-flex items-center gap-1 rounded-full bg-white py-0.5 pl-3 pr-1 text-sm font-semibold">
            {e}
            <SpeakButton text={e} slow className="py-0.5" />
          </span>
        ))}
      </div>
      {pron.sound ? (
        <Link href={`/sounds/${pron.sound}`} className="mt-3 inline-block text-sm font-semibold text-brand underline">
          পুরো উচ্চারণের পাঠটা করুন →
        </Link>
      ) : null}
    </div>
  );
}

function ReviewIntro({ d }: { d: DayDetail }) {
  return (
    <div className="bn rounded-xl border border-warn/30 bg-warn-soft px-4 py-3">
      আজ নতুন শব্দ নেই। Day {d.reviewDays?.[0]}–{d.reviewDays?.[1]}-এর শব্দ রিভিশন করুন, পিছিয়ে থাকা দিনের কাজ শেষ করুন,
      তারপর টেস্ট দিন।
    </div>
  );
}

function WordTable({ words, examples }: { words: DayDetail["words"]; examples: Record<string, string> }) {
  return (
    <div className="mt-4 grid gap-2 sm:grid-cols-2">
      {words.map((w) => {
        const example = examples[w.en];
        return (
          <div key={w.en} className="rounded-xl border border-line px-3 py-2">
            <div className="flex items-center justify-between gap-2">
              <span>
                <span className="text-lg font-semibold">{w.en}</span>
                <span className="bn ml-2 text-muted">{w.bn}</span>
              </span>
              <SpeakButton text={w.en} />
            </div>
            {example ? (
              <p className="mt-1 flex items-center justify-between gap-2 border-t border-line pt-1 text-sm">
                <span className="italic text-muted">“{example}”</span>
                <SpeakButton text={example} className="py-0.5" />
              </p>
            ) : null}
          </div>
        );
      })}
    </div>
  );
}
