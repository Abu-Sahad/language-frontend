import Link from "next/link";
import { SkillGrid } from "@/components/Hub";
import { MyChapter } from "@/components/MyChapter";
import { StartCard } from "@/components/StartCard";
import { GuestOnly, HomeTop } from "@/components/TodayPlan";
import { SpeakButton } from "@/components/SpeakButton";
import { getLevels, getOverview, getTips } from "@/lib/api";
import type { Level, Overview, Tips } from "@/lib/types";

const bnDigits = (n: number) => String(n).replace(/\d/g, (d) => "০১২৩৪৫৬৭৮৯"[Number(d)]);

const problems = [
  {
    icon: "🧱",
    title: "“Sentence বানাতে পারি না”",
    why: "শব্দ জানেন, কিন্তু সাজানোর নিয়ম (formula) জানেন না।",
    fix: "প্রতিটা অধ্যায়ে বাক্যের ছাঁচ: একটা শব্দ বদলালেই নতুন বাক্য।",
  },
  {
    icon: "🤐",
    title: "“বলতে পারি না”",
    why: "মুখ কখনো ইংরেজি বলার অনুশীলন পায়নি, আর ভুলের ভয়।",
    fix: "রোজ AI পার্টনারের সাথে ফোনের মতো কথা — কেউ হাসবে না, ভুল বাংলায় বুঝিয়ে দেবে।",
  },
  {
    icon: "👂",
    title: "“কেউ বললে বুঝি না”",
    why: "কান ইংরেজির গতি আর উচ্চারণে অভ্যস্ত না।",
    fix: "প্রতিটা অধ্যায়ে শোনা আর কথোপকথন; সাথে “শুনে লেখো” আর “শুনে বোঝা”।",
  },
];

/** How the course works, in the order a new learner meets it. */
const howItWorks = [
  { icon: "👤", title: "নাম দিয়ে শুরু", body: "পাসওয়ার্ড লাগবে না। প্রোফাইলে আপনার সব অগ্রগতি সেভ থাকে।" },
  { icon: "🎯", title: "লেভেল টেস্ট (৫–৮ মিনিট)", body: "বলে দেবে কোন লেভেল থেকে শুরু।" },
  { icon: "📖", title: "একটার পর একটা অধ্যায়", body: "বাক্যের ছাঁচ, grammar, শব্দ, উচ্চারণ, গল্প, শোনা আর কথোপকথন। রোজ কতটুকু, সেটা আপনার ইচ্ছা।" },
  { icon: "🏁", title: "টেস্ট দিয়ে এগোনো", body: "প্রতিটা অধ্যায় শেষে ছোট টেস্ট, প্রতিটা লেভেল শেষে লেভেল-আপ টেস্ট।" },
];

const journey = [
  {
    code: "Starter",
    learn: "অক্ষর আর ধ্বনি, সংখ্যা-সময়, প্রথম শব্দ, নিজের পরিচয়",
    canSay: "Hello! My name is Rahim. I'm from Khulna.",
  },
  {
    code: "A1",
    learn: "am / is / are, পরিবার, রোজকার কাজ, প্রশ্ন করা, দোকান আর বাসা",
    canSay: "I work in a bank. Do you live in Dhaka?",
  },
  {
    code: "A2",
    learn: "গতকাল আর আগামীকালের কথা, ভদ্র অনুরোধ, তুলনা",
    canSay: "Yesterday I went to the market. I will call you tomorrow.",
  },
  {
    code: "B1−",
    learn: "অভিজ্ঞতা, email, ফোনকল, গল্প বলা",
    canSay: "I have worked here for three years. Could you send me the file?",
  },
  {
    code: "B1",
    learn: "অন্যের কথা জানানো, কল্পনার শর্ত, ফ্রিল্যান্স কাজ",
    canSay: "If I were you, I would take the job. He said he was coming.",
  },
  {
    code: "B2",
    learn: "আফসোস আর আন্দাজ, যুক্তি দিয়ে মত, আনুষ্ঠানিক লেখা",
    canSay: "If I had known about it, I would have come earlier.",
  },
  {
    code: "C1",
    learn: "জোর দিয়ে বলা, সূক্ষ্ম অর্থ, প্রবাদ আর সাহিত্য",
    canSay: "What matters is not how fast you speak, but how clearly.",
  },
];

async function safe<T>(load: () => Promise<T>): Promise<T | null> {
  try {
    return await load();
  } catch {
    return null; // the home page still works if the API is down
  }
}

/** Small proof points under the hero headline. */
const promises = ["অধ্যায় ধরে সাজানো", "সব বাংলায় বোঝানো", "মুখে বলার অনুশীলন", "সম্পূর্ণ ফ্রি"];

export default async function Home() {
  const [overview, tips, levels] = await Promise.all([safe<Overview>(getOverview), safe<Tips>(getTips), safe<Level[]>(getLevels)]);

  const chapterCount = levels?.reduce((n, l) => n + l.chapters.length, 0) ?? 0;

  return (
    <div className="space-y-16">
      <HomeTop
        hero={
          <section className="hero sm:p-12">
            <div className="relative grid items-center gap-10 lg:grid-cols-[1.25fr_1fr]">
              <div className="animate-rise">
                <p className="eyebrow">একদম শুরু থেকে · বাংলায় বুঝিয়ে</p>
                <h1 className="mt-3 text-4xl leading-tight font-extrabold sm:text-5xl">
                  ইংরেজি শিখুন <span className="mark">অধ্যায় ধরে</span>, শূন্য থেকে C1
                </h1>
                <p className="bn mt-4 max-w-xl text-lg text-white/85">
                  {chapterCount ? `${bnDigits(chapterCount)}টা অধ্যায়, ` : ""}অক্ষর চেনা থেকে শুরু করে debate পর্যন্ত। বইয়ের মতো একটার পর একটা পড়ুন: নিয়ম বুঝুন, বাক্য
                  বানান, শুনুন, বলুন, শেষে ছোট টেস্ট দিন।
                </p>
                <div className="mt-6 flex flex-wrap gap-3">
                  <Link href="/chapter/1" className="btn-primary bg-white text-brand shadow-lg hover:bg-brand-soft">
                    অধ্যায় ১ পড়ুন →
                  </Link>
                  <Link href="/level-test" className="btn-ghost border-white/30 bg-white/10 text-white hover:border-white/50 hover:bg-white/20 hover:text-white">
                    🎯 লেভেল টেস্ট দিন
                  </Link>
                </div>
                <ul className="mt-7 flex flex-wrap gap-2 text-sm">
                  {promises.map((p) => (
                    <li key={p} className="rounded-lg bg-white/10 px-2.5 py-1 text-white/90 ring-1 ring-white/15">
                      ✓ {p}
                    </li>
                  ))}
                </ul>
              </div>
              <div className="text-ink">
                <StartCard />
              </div>
            </div>
          </section>
        }
      />

      {levels ? <MyChapter levels={levels} /> : null}

      <section aria-labelledby="skills">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="eyebrow">৬টা দক্ষতা</p>
            <h2 id="skills" className="mt-1 text-3xl font-bold">
              যা বাড়াতে চান, সরাসরি সেখানে যান
            </h2>
            <p className="bn mt-1 max-w-2xl text-muted">প্রতিটা দক্ষতার পাতায় তার পাঠ আর অনুশীলন একসাথে। ক্রম ধরে পড়তে চাইলে সূচিপত্র।</p>
          </div>
          <Link href="/levels" className="btn-ghost">
            📖 সূচিপত্র
          </Link>
        </div>
        <div className="mt-6">
          <SkillGrid />
        </div>
      </section>

      <GuestOnly>
        <section aria-labelledby="how" className="card p-6 sm:p-8">
          <p className="eyebrow">কীভাবে চলে</p>
          <h2 id="how" className="mt-1 text-3xl font-bold">
            ৪টা ধাপ — এর বেশি কিছু মনে রাখতে হবে না
          </h2>
          <ol className="mt-6 grid gap-6 md:grid-cols-2 lg:grid-cols-4">
            {howItWorks.map((s, i) => (
              <li key={s.title} className="relative">
                <span className="flex h-10 w-10 items-center justify-center rounded-full bg-brand text-lg font-bold text-white">{bnDigits(i + 1)}</span>
                <h3 className="mt-3 text-lg font-bold">
                  <span aria-hidden className="mr-1">
                    {s.icon}
                  </span>
                  {s.title}
                </h3>
                <p className="bn mt-1 text-muted">{s.body}</p>
              </li>
            ))}
          </ol>
        </section>

        {overview ? (
          <section aria-label="সাইটে যা আছে" className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {[
              [overview.levels, "লেভেল (শূন্য → C1)"],
              [overview.words + overview.packWords + overview.verbs, "জরুরি শব্দ ও verb"],
              [overview.sentences + overview.phrasebook, "তৈরি বাক্য"],
              [overview.grammar, "grammar টপিক"],
              [overview.reading, "লেভেল অনুযায়ী গল্প"],
              [overview.conversations, "বাস্তব কথোপকথন"],
              [overview.listening ?? 0, "শুনে বোঝার অংশ"],
              [overview.chatTopics, "চ্যাটে কথার বিষয়"],
            ].map(([n, label]) => (
              <div key={label} className="rounded-2xl border border-line bg-white p-4">
                <p className="text-3xl font-extrabold text-brand">{bnDigits(Number(n))}</p>
                <p className="text-sm text-muted">{label}</p>
              </div>
            ))}
          </section>
        ) : null}

        <section>
          <p className="eyebrow">সমস্যা কোথায়</p>
          <h2 className="mt-1 text-3xl font-bold">কেন ইংরেজি বলতে পারেন না — আর সমাধান</h2>
          <div className="mt-6 grid gap-4 md:grid-cols-3">
            {problems.map((p) => (
              <div key={p.title} className="card">
                <p className="text-3xl" aria-hidden>
                  {p.icon}
                </p>
                <h3 className="mt-2 text-lg font-bold">{p.title}</h3>
                <dl className="bn mt-3 space-y-2 text-sm">
                  <div className="rounded-lg bg-bad-soft px-3 py-2">
                    <dt className="font-bold text-bad">কারণ</dt>
                    <dd>{p.why}</dd>
                  </div>
                  <div className="rounded-lg bg-good-soft px-3 py-2">
                    <dt className="font-bold text-good">সমাধান</dt>
                    <dd>{p.fix}</dd>
                  </div>
                </dl>
              </div>
            ))}
          </div>
        </section>

        <section>
          <p className="eyebrow">সূচিপত্র: শূন্য থেকে C1</p>
          <h2 className="mt-1 text-3xl font-bold">প্রতিটা লেভেল শেষে আপনি যা বলতে পারবেন</h2>
          <ol className="mt-6 space-y-3">
            {journey.map((j, i) => {
              const level = levels?.[i];
              return (
              <li key={j.code} className="card grid gap-4 p-5 sm:grid-cols-[5rem_1fr_1.2fr] sm:items-center sm:p-5">
                <span className="text-2xl font-extrabold text-brand">{j.code}</span>
                <div>
                  {level ? (
                    <Link href={`/levels#level-${level.id}`} className="font-bold hover:text-brand hover:underline">
                      অধ্যায় {bnDigits(level.chapters[0].n)}–{bnDigits(level.chapters.at(-1)!.n)}
                    </Link>
                  ) : null}
                  <p className="bn text-muted">{j.learn}</p>
                </div>
                <div className="flex items-start justify-between gap-2 rounded-xl bg-paper p-3">
                  <p className="font-medium italic">“{j.canSay}”</p>
                  <SpeakButton text={j.canSay} />
                </div>
              </li>
              );
            })}
          </ol>
          <p className="bn mt-4 rounded-xl bg-warn-soft p-4">
            💡 কয়েকটা অধ্যায় পরে মনে হতে পারে “উন্নতি হচ্ছে না”। এটা প্রায় সবার হয়। তখন থামবেন না; প্রথম অধ্যায়ের রেকর্ডিং শুনে দেখুন কতটা এগিয়েছেন।
          </p>
        </section>

        {tips ? (
          <section className="grid gap-6 lg:grid-cols-[1fr_1.7fr]">
            <div>
              <p className="eyebrow">প্রশ্ন ও উত্তর</p>
              <h2 className="mt-1 text-3xl font-bold">শুরুর আগে যা সবাই জানতে চায়</h2>
              <Link href="/learn#faq" className="mt-3 inline-block font-semibold text-brand hover:underline">
                আরও প্রশ্ন ও শেখার টিপস →
              </Link>
            </div>
            <div className="grid content-start gap-2">
              {tips.faq.slice(0, 5).map((f) => (
                <details key={f.q} className="group rounded-xl border border-line bg-white">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-3 p-4 font-semibold">
                    {f.q}
                    <span className="text-xl text-brand transition group-open:rotate-45" aria-hidden>
                      +
                    </span>
                  </summary>
                  <p className="bn px-4 pb-4 text-muted">{f.a}</p>
                </details>
              ))}
            </div>
          </section>
        ) : null}

        <section className="hero text-center">
          <h2 className="text-3xl font-bold">আজকেই প্রথম বাক্যটা বলুন</h2>
          <div className="mx-auto mt-5 flex max-w-md items-center justify-center gap-2 rounded-xl bg-white p-4 text-xl font-semibold text-ink shadow-lg">
            “I am learning English.”
            <SpeakButton text="I am learning English." />
          </div>
          <p className="bn mt-3 text-white/85">আমি ইংরেজি শিখছি। — শুনুন, তারপর ৩ বার জোরে বলুন।</p>
          <Link href="/level-test" className="btn-primary mt-6 bg-white text-brand shadow-lg hover:bg-brand-soft">
            🎯 লেভেল টেস্ট দিন →
          </Link>
        </section>
      </GuestOnly>
    </div>
  );
}
