import Link from "next/link";
import { ContinueCard } from "@/components/ContinueCard";
import { SectionMap } from "@/components/Hub";
import { NextSteps } from "@/components/NextSteps";
import { GuestOnly, HomeTop, UserOnly } from "@/components/TodayPlan";
import { SpeakButton } from "@/components/SpeakButton";
import { getLevels, getOverview, getTips } from "@/lib/api";
import { COURSE, LIBRARY, PRACTICE } from "@/lib/siteMap";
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

const mapGroups = {
  course: COURSE,
  practice: PRACTICE.flatMap((g) => g.links).slice(0, 6),
  library: LIBRARY.flatMap((g) => g.links).slice(0, 8),
};

export default async function Home() {
  const [overview, tips, levels] = await Promise.all([safe<Overview>(getOverview), safe<Tips>(getTips), safe<Level[]>(getLevels)]);

  return (
    <div className="space-y-16">
      <HomeTop
        hero={
          <section className="hero">
            <div aria-hidden className="pointer-events-none absolute -top-24 -right-24 h-72 w-72 rounded-full bg-white/10" />
            <div aria-hidden className="pointer-events-none absolute -bottom-32 left-1/3 h-72 w-72 rounded-full bg-white/5" />
            <div className="relative grid items-center gap-8 lg:grid-cols-[1.25fr_1fr]">
              <div className="animate-rise">
                <p className="chip bg-white/15 text-white">একদম শুরু থেকে · বাংলায় বুঝিয়ে · ফ্রি</p>
                <h1 className="mt-4 text-4xl leading-tight font-bold sm:text-5xl">
                  শূন্য থেকে কাজ চালানোর মতো ইংরেজি — <span className="text-[#ffd66b]">৪৫ দিনে</span>
                </h1>
                <p className="bn mt-4 max-w-xl text-lg text-white/85">
                  রোজ প্রায় ১ ঘণ্টা, একটা করে Day। কী শিখবেন, কোন শব্দ কবে রিভিশন করবেন, কার সাথে কথা বলবেন — সাইট নিজেই ক্রম ধরে
                  বলে দেবে। আপনি শুধু রোজ এসে “আজকের সেশন” চাপবেন।
                </p>
                <div className="mt-6 flex flex-wrap gap-3">
                  <Link href="/day/1" className="btn-primary bg-white text-brand hover:bg-brand-soft">
                    Day 1 দেখুন →
                  </Link>
                  <Link href="/levels" className="btn-ghost border-white/30 bg-white/10 text-white hover:bg-white/20">
                    🪜 পুরো কোর্স
                  </Link>
                  <Link href="/guide" className="btn-ghost border-white/30 bg-white/10 text-white hover:bg-white/20">
                    ❓ কীভাবে চলে
                  </Link>
                </div>
              </div>
              <div className="text-ink">
                <ContinueCard />
              </div>
            </div>
          </section>
        }
      />

      <UserOnly>{levels ? <NextSteps levels={levels} /> : null}</UserOnly>

      <GuestOnly>
        <section aria-labelledby="how">
          <p className="eyebrow">কীভাবে চলে</p>
          <h2 id="how" className="mt-1 text-3xl font-bold">
            ৪টা ধাপ — এর বেশি কিছু মনে রাখতে হবে না
          </h2>
          <ol className="mt-6 grid gap-4 md:grid-cols-2 lg:grid-cols-4">
            {howItWorks.map((s, i) => (
              <li key={s.title} className="card">
                <div className="flex items-center gap-3">
                  <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-brand text-lg font-bold text-white">
                    {bnDigits(i + 1)}
                  </span>
                  <span className="text-2xl" aria-hidden>
                    {s.icon}
                  </span>
                </div>
                <h3 className="mt-3 text-lg font-semibold">{s.title}</h3>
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
              <div key={label} className="card p-4 text-center sm:p-4">
                <p className="text-3xl font-bold text-brand">{bnDigits(Number(n))}</p>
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
                <h3 className="mt-2 text-lg font-semibold">{p.title}</h3>
                <p className="bn mt-1 text-muted">
                  <span className="font-semibold text-bad">কারণ:</span> {p.why}
                </p>
                <p className="bn mt-2">
                  <span className="font-semibold text-good">সমাধান:</span> {p.fix}
                </p>
              </div>
            ))}
          </div>
        </section>
      </GuestOnly>

      <SectionMap groups={mapGroups} />

      <GuestOnly>
        <section>
          <p className="eyebrow">শূন্য থেকে C1-এর যাত্রা</p>
          <h2 className="mt-1 text-3xl font-bold">প্রতিটা ধাপ শেষে আপনি যা বলতে পারবেন</h2>
          <ol className="mt-6 grid gap-4 md:grid-cols-2 lg:grid-cols-4">
            {journey.map((j) => (
              <li key={j.days} className="card flex flex-col">
                <span className="text-sm font-semibold text-muted">{j.days}</span>
                <h3 className="mt-1 text-xl font-semibold">{j.title}</h3>
                <p className="bn mt-1 flex-1 text-muted">{j.learn}</p>
                <div className="mt-4 flex items-start justify-between gap-2 rounded-xl bg-paper p-3">
                  <p className="font-medium italic">“{j.canSay}”</p>
                  <SpeakButton text={j.canSay} />
                </div>
              </li>
            ))}
          </ol>
        </section>

        <section className="card">
          <p className="eyebrow">সৎ হিসাব</p>
          <h2 className="mt-1 text-2xl font-bold">কী আশা করবেন (রোজ ১ ঘণ্টা দিলে)</h2>
          <div className="mt-4 overflow-x-auto">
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
        </section>

        {tips ? (
          <section>
            <p className="eyebrow">প্রশ্ন ও উত্তর</p>
            <h2 className="mt-1 text-3xl font-bold">শুরুর আগে যা সবাই জানতে চায়</h2>
            <div className="mt-6 grid gap-3">
              {tips.faq.slice(0, 5).map((f) => (
                <details key={f.q} className="card group p-0 sm:p-0">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-3 p-5 font-semibold">
                    {f.q}
                    <span className="text-brand transition group-open:rotate-45" aria-hidden>
                      +
                    </span>
                  </summary>
                  <p className="bn px-5 pb-5 text-muted">{f.a}</p>
                </details>
              ))}
            </div>
            <Link href="/learn#faq" className="mt-4 inline-block font-semibold text-brand underline">
              আরও প্রশ্ন ও শেখার টিপস →
            </Link>
          </section>
        ) : null}

        <section className="hero text-center">
          <h2 className="text-3xl font-bold">আজকেই প্রথম বাক্যটা বলুন</h2>
          <div className="mx-auto mt-4 flex max-w-md items-center justify-center gap-2 rounded-2xl bg-white/15 p-4 text-xl font-semibold">
            “I am learning English.”
            <span className="rounded-full bg-white text-brand">
              <SpeakButton text="I am learning English." />
            </span>
          </div>
          <p className="bn mt-3 text-white/85">আমি ইংরেজি শিখছি। — শুনুন, তারপর ৩ বার জোরে বলুন।</p>
          <p className="bn mt-6 text-white/85">শুরু করতে উপরে নাম দিন, তারপর লেভেল টেস্ট।</p>
          <Link href="/level-test" className="btn-primary mt-3 bg-white text-brand hover:bg-brand-soft">
            🎯 লেভেল টেস্ট দিন →
          </Link>
        </section>
      </GuestOnly>
    </div>
  );
}
