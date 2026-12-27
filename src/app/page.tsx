import Link from "next/link";
import { ContinueCard } from "@/components/ContinueCard";
import { SkillGrid } from "@/components/Hub";
import { NextSteps } from "@/components/NextSteps";
import { GuestOnly, HomeTop, UserOnly } from "@/components/TodayPlan";
import { SpeakButton } from "@/components/SpeakButton";
import { getLevels, getOverview, getTips } from "@/lib/api";
import type { Level, Overview, Tips } from "@/lib/types";

const bnDigits = (n: number) => String(n).replace(/\d/g, (d) => "০১২৩৪৫৬৭৮৯"[Number(d)]);

const problems = [
  {
    icon: "🧱",
    title: "“Sentence বানাতে পারি না”",
    why: "শব্দ জানেন, কিন্তু সাজানোর নিয়ম (formula) জানেন না।",
    fix: "প্রতিটা Day-তে ১টা formula, শিক্ষকের ক্লাসে মুখে মুখে বাক্য বানানো।",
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
    fix: "প্রতিটা Day শুরু হয় একটা কথোপকথন শুনে; সাথে “শুনে লেখো” আর “শুনে বোঝা”।",
  },
];

/** How the course works, in the order a new learner meets it. */
const howItWorks = [
  { icon: "👤", title: "নাম দিয়ে শুরু", body: "পাসওয়ার্ড লাগবে না। প্রোফাইলে আপনার সব অগ্রগতি সেভ থাকে।" },
  { icon: "🎯", title: "লেভেল টেস্ট (৫–৮ মিনিট)", body: "বলে দেবে কোথা থেকে শুরু: শুরুর পাঠ, Day 1, নাকি আরও পরে।" },
  { icon: "▶", title: "রোজ “আজকের সেশন”", body: "প্রায় ১ ঘণ্টা: রিভিশন → নতুন শব্দ → শিক্ষকের ক্লাস → Day-এর পাঠ → AI-এর সাথে কথা।" },
  { icon: "🏁", title: "টেস্ট দিয়ে এগোনো", body: "প্রতি ৭ম দিন সাপ্তাহিক টেস্ট, প্রতি লেভেল শেষে লেভেল-আপ টেস্ট, Day 45-এ সার্টিফিকেট।" },
];

const journey = [
  {
    days: "Day 1–15",
    title: "লেভেল ১ · A1",
    learn: "am/is/are, have, present tense, প্রশ্ন করা, ১০০টা জরুরি verb",
    canSay: "My name is Rahim. I work in a bank. Do you live in Dhaka?",
  },
  {
    days: "Day 16–30",
    title: "লেভেল ২ · A2",
    learn: "গতকাল/আগামীকালের কথা, মতামত, ভদ্র অনুরোধ",
    canSay: "Yesterday I went to the market. I will call you tomorrow.",
  },
  {
    days: "Day 31–45",
    title: "লেভেল ৩ · B1−",
    learn: "অভিজ্ঞতা, email, ফোনকল, interview, গল্প বলা",
    canSay: "I have worked here for three years. Could you send me the file?",
  },
  {
    days: "Day 45-এর পরে",
    title: "লেভেল ৪–৬ · B1 → C1",
    learn: "অন্যের কথা জানানো, কল্পনার শর্ত, যুক্তি দিয়ে মত, আনুষ্ঠানিক ইংরেজি",
    canSay: "If I were you, I would take the job. He said he was coming.",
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
const promises = ["রোজ ~১ ঘণ্টা", "সব বাংলায় বোঝানো", "মুখে বলার অনুশীলন", "সম্পূর্ণ ফ্রি"];

export default async function Home() {
  const [overview, tips, levels] = await Promise.all([safe<Overview>(getOverview), safe<Tips>(getTips), safe<Level[]>(getLevels)]);

  return (
    <div className="space-y-16">
      <HomeTop
        hero={
          <section className="hero sm:p-12">
            <div className="relative grid items-center gap-10 lg:grid-cols-[1.25fr_1fr]">
              <div className="animate-rise">
                <p className="eyebrow">একদম শুরু থেকে · বাংলায় বুঝিয়ে</p>
                <h1 className="mt-3 text-4xl leading-tight font-extrabold sm:text-5xl">
                  শূন্য থেকে কাজ চালানোর মতো ইংরেজি — <span className="mark">৪৫ দিনে</span>
                </h1>
                <p className="bn mt-4 max-w-xl text-lg text-white/85">
                  রোজ প্রায় ১ ঘণ্টা, একটা করে Day। কী শিখবেন, কোন শব্দ কবে রিভিশন করবেন, কার সাথে কথা বলবেন — সাইট নিজেই ক্রম ধরে
                  বলে দেবে।
                </p>
                <div className="mt-6 flex flex-wrap gap-3">
                  <Link href="/level-test" className="btn-primary bg-white text-brand shadow-lg hover:bg-brand-soft">
                    🎯 লেভেল টেস্ট দিন
                  </Link>
                  <Link href="/day/1" className="btn-ghost border-white/30 bg-white/10 text-white hover:border-white/50 hover:bg-white/20 hover:text-white">
                    Day 1 দেখুন →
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
                <ContinueCard />
              </div>
            </div>
          </section>
        }
      />

      <UserOnly>{levels ? <NextSteps levels={levels} /> : null}</UserOnly>

      <section aria-labelledby="skills">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="eyebrow">৬টা দক্ষতা</p>
            <h2 id="skills" className="mt-1 text-3xl font-bold">
              যা বাড়াতে চান, সরাসরি সেখানে যান
            </h2>
            <p className="bn mt-1 max-w-2xl text-muted">প্রতিটা দক্ষতার পাতায় তার পাঠ আর অনুশীলন একসাথে। ক্রম ধরে পড়তে চাইলে কোর্স পথ।</p>
          </div>
          <Link href="/levels" className="btn-ghost">
            🗺️ কোর্স পথ দেখুন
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
          <p className="eyebrow">কোর্স পথ: শূন্য থেকে C1</p>
          <h2 className="mt-1 text-3xl font-bold">প্রতিটা ধাপ শেষে আপনি যা বলতে পারবেন</h2>
          <ol className="mt-6 space-y-3">
            {journey.map((j, i) => (
              <li key={j.days} className="card grid gap-4 p-5 sm:grid-cols-[auto_1fr_1.2fr] sm:items-center sm:p-5">
                <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-brand-soft text-lg font-extrabold text-brand">{bnDigits(i + 1)}</span>
                <div>
                  <p className="text-sm font-semibold text-muted">{j.days}</p>
                  <h3 className="text-lg font-bold">{j.title}</h3>
                  <p className="bn text-sm text-muted">{j.learn}</p>
                </div>
                <div className="flex items-start justify-between gap-2 rounded-xl bg-paper p-3">
                  <p className="font-medium italic">“{j.canSay}”</p>
                  <SpeakButton text={j.canSay} />
                </div>
              </li>
            ))}
          </ol>
          <div className="card mt-4">
            <h3 className="text-lg font-bold">সৎ হিসাব: কী আশা করবেন (রোজ ১ ঘণ্টা দিলে)</h3>
            <div className="mt-3 overflow-x-auto">
              <table className="table-plain">
                <thead>
                  <tr>
                    <th>কখন</th>
                    <th>লেভেল</th>
                    <th>আপনি যা পারবেন</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td className="font-semibold">Day 45</td>
                    <td>লেভেল ৩ · B1− (A2+)</td>
                    <td className="bn">নিজের পরিচয়, অফিস, পরিবার নিয়ে সহজ ইংরেজিতে বলা; ধীরে বললে বোঝা; সহজ email লেখা</td>
                  </tr>
                  <tr>
                    <td className="font-semibold">প্রায় ৩ মাস</td>
                    <td>লেভেল ৪ · B1</td>
                    <td className="bn">আত্মবিশ্বাস নিয়ে কথা চালিয়ে যাওয়া; meeting ও interview-এ মূল কথা বলা</td>
                  </tr>
                  <tr>
                    <td className="font-semibold">৮–১০ মাস</td>
                    <td>লেভেল ৫–৬ · B2 → C1</td>
                    <td className="bn">জটিল বিষয়েও সাবলীল কথা আর আনুষ্ঠানিক লেখা — একই রুটিন চালিয়ে গেলে</td>
                  </tr>
                </tbody>
              </table>
            </div>
            <p className="bn mt-4 rounded-xl bg-warn-soft p-3">
              💡 Day 10–20-এ মনে হতে পারে “উন্নতি হচ্ছে না” — এটা প্রায় সবার হয়। তখন থামবেন না; Day 1-এর রেকর্ডিং শুনে দেখুন কতটা
              এগিয়েছেন।
            </p>
          </div>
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
