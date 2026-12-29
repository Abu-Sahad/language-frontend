import type { Metadata } from "next";
import Link from "next/link";
import { bnNum as bn } from "@/lib/bn";
import { getGuide, getLevels } from "@/lib/api";
import type { Level } from "@/lib/types";
import { areaById, DAILY_SESSION, SESSION_MINUTES, SKILLS, TONE } from "@/lib/siteMap";
import { PageHeader } from "@/components/PageHeader";

export const metadata: Metadata = { title: "গাইড — সাইট কীভাবে ব্যবহার করবেন" };

const course = areaById("course");

const toc = [
  { id: "map", label: "সাইট কীভাবে সাজানো" },
  { id: "start", label: "প্রথম দিন" },
  { id: "daily", label: "প্রতিদিন" },
  { id: "time", label: "কত সময় দেবেন" },
  { id: "chapters", label: "অধ্যায় ও টেস্ট" },
  { id: "which", label: "কোন টুল কখন" },
  { id: "habits", label: "অভ্যাস ও নিয়ম" },
];

const firstDay = [
  { title: "হোমে নাম দিয়ে প্রোফাইল খুলুন", body: "পাসওয়ার্ড লাগে না। প্রোফাইল কোড সেভ করে রাখলে অন্য ফোন/কম্পিউটারেও চালিয়ে যেতে পারবেন।", href: "/", cta: "হোম" },
  {
    title: "কোথা থেকে শুরু, ঠিক করুন",
    body: "একদম নতুন হলে অধ্যায় ১ বেছে নিন, টেস্ট লাগবে না। একটু পারলে লেভেল টেস্ট দিন (৫–৮ মিনিট): না জানলে আন্দাজ না করে “জানি না” চাপুন, তাহলে আপনার অধ্যায় ঠিক আসবে।",
    href: "/level-test",
    cta: "লেভেল টেস্ট",
  },
  {
    title: "“আজকের সেশন” চাপুন",
    body: "আপনার অধ্যায় থেকে আজকের পাঠগুলো সাইট নিজেই সাজিয়ে দেয়। অধ্যায় বদলাতে চাইলে সূচিপত্র থেকে যেকোনো অধ্যায় খুলে “এই অধ্যায় থেকে এগোব” চাপুন।",
    href: "/session",
    cta: "আজকের সেশন",
  },
];

const paces = [
  {
    icon: "🌙",
    title: "ব্যস্ত দিন · ৩০ মিনিট",
    items: ["রিভিশন (৫ মিনিট)", "আজকের পাঠ থেকে একটা বা দুটো (১৫ মিনিট)", "পার্টনারের সাথে কথা (৭–১০ মিনিট)"],
    note: "যেটা বাকি থাকল, সেটা পরের দিন সবার আগে আসবে। একদিনও পুরো শূন্য রাখবেন না, অল্প হলেও রোজ করাই আসল।",
  },
  {
    icon: "☀️",
    title: "স্বাভাবিক · ১ ঘণ্টা",
    items: [`পুরো “আজকের সেশন” (প্রায় ${bn(SESSION_MINUTES)} মিনিট)`, "মানে অধ্যায়ের কয়েকটা নতুন পাঠ, একটা ক্লাস আর একটা কল"],
    note: "কতদিনে শেষ হলো সেটা বড় কথা না; অধ্যায়টা আয়ত্তে এলে পরেরটায় যান।",
    main: true,
  },
  {
    icon: "🚀",
    title: "সময় বেশি · ২–৩ ঘণ্টা",
    items: ["পুরো সেশন", "সূচিপত্র থেকে অধ্যায়ের আরও একটা পাঠ, বা শোনা/পড়ার একটা অংশ (৩০ মিনিট)", "Shadowing (২০ মিনিট)", "ডায়েরি + স্মার্ট অনুশীলন (২০ মিনিট)"],
    note: "একসাথে অনেক নতুন পাঠ নেবেন না। বাড়তি সময় শোনা আর বলায় দিন — তাতেই সবচেয়ে বেশি উন্নতি হয়।",
  },
];

const which: { need: string; go: { href: string; label: string }[] }[] = [
  { need: "নতুন grammar বুঝতে পারছি না", go: [{ href: "/teacher", label: "👩‍🏫 শিক্ষকের ক্লাস" }, { href: "/grammar", label: "🧠 Grammar লাইব্রেরি" }] },
  { need: "বলতে গেলে আটকে যাই, ভয় লাগে", go: [{ href: "/partner", label: "📞 স্পিকিং পার্টনার" }] },
  { need: "মাইক ছাড়া, লিখে অনুশীলন করতে চাই", go: [{ href: "/chat", label: "💬 চ্যাটবট" }, { href: "/journal", label: "✍️ ডায়েরি" }] },
  { need: "শব্দ শিখি কিন্তু ভুলে যাই", go: [{ href: "/review", label: "🔁 রিভিশন" }, { href: "/practice/words", label: "🃏 শব্দ কার্ড" }] },
  { need: "কেউ ইংরেজি বললে বুঝি না", go: [{ href: "/listening", label: "🎧 শুনে বোঝা" }, { href: "/practice/listen", label: "🎧 শুনে লেখো" }] },
  { need: "উচ্চারণ ঠিক হয় না", go: [{ href: "/sounds", label: "🎙️ উচ্চারণ" }] },
  { need: "বাক্য সাজাতে পারি না", go: [{ href: "/practice/sentence", label: "🧱 বাক্য সাজাও" }, { href: "/smart-practice", label: "🎯 স্মার্ট অনুশীলন" }] },
  { need: "একই ভুল বারবার করি", go: [{ href: "/mistakes", label: "📕 ভুলের খাতা" }, { href: "/learn", label: "⚠️ সাধারণ ভুল" }] },
  { need: "দোকান/অফিস/ডাক্তারের জন্য তৈরি বাক্য চাই", go: [{ href: "/phrases", label: "🗣️ দরকারি বাক্য" }, { href: "/conversations", label: "🎭 কথোপকথন" }] },
  { need: "Essential Grammar in Use-এর মতো বই ধরে পড়ছি", go: [{ href: "/books", label: "📗 বই ধরে পড়ুন" }] },
  { need: "কোন শব্দের মানে খুঁজছি", go: [{ href: "/words", label: "📖 শব্দভান্ডার" }] },
];

const shadowing = [
  "পাঠের কথোপকথন বা “শুনে বোঝা” থেকে ১–২ মিনিটের একটা অংশ নিন।",
  "প্রথমে শুধু শুনুন, তারপর লেখা পড়ে অচেনা শব্দের অর্থ জেনে নিন।",
  "একটা লাইন শুনুন → থামান → ঠিক একই সুরে, একই গতিতে জোরে বলুন।",
  "শেষে না থামিয়ে স্পিকারের সাথে সাথে বলুন — আধা সেকেন্ড পেছনে থেকে।",
  "একই অংশ ৩ দিন ব্যবহার করুন, তারপর নতুন।",
];

const rules = [
  { title: "রোজ অল্প > মাঝে মাঝে বেশি", body: "একদিনে ৬ ঘণ্টার চেয়ে রোজ ১ ঘণ্টা অনেক ভালো। মিস হলে পরের দিন ডাবল না — যেখানে থেমেছিলেন সেখান থেকে।" },
  { title: "৭০% বলা-শোনা, ৩০% পড়া-লেখা", body: "Grammar মুখস্থ করা লক্ষ্য না; মুখে বলতে পারা লক্ষ্য। তাই প্রতিটা সেশন শেষ হয় কথা বলে।" },
  { title: "ভুল করা স্বাভাবিক", body: "ভুল বলেই শিখবেন। প্রথম অধ্যায় থেকেই ভাঙা ইংরেজিতে বলা শুরু করুন; ভুলগুলো নিজে থেকেই ভুলের খাতায় জমা হবে।" },
  { title: "সারাদিন self-talk", body: "যা করছেন মনে মনে ইংরেজিতে বলুন: “Now I am drinking tea.” শব্দ না জানলে থামবেন না — অন্যভাবে বলুন, পরে খুঁজে নিন।" },
];

export default async function GuidePage() {
  const [g, levels] = await Promise.all([getGuide(), getLevels().catch((): Level[] => [])]);

  return (
    <div className="space-y-12">
      <PageHeader
        path="/guide"
        icon="❓"
        title="সাইটটা কীভাবে ব্যবহার করবেন"
        intro={
          <>
            সংক্ষেপে: <b className="text-ink">প্রথমে আপনার শুরুর অধ্যায় ঠিক করুন, তারপর রোজ হোম থেকে “আজকের সেশন” চাপুন।</b> বাকি সব (কোন পাঠ, কোন
            শব্দ রিভিশন, কার সাথে কথা) সাইট নিজেই অধ্যায়ের ক্রম ধরে দেখাবে। নিচে বিস্তারিত।
          </>
        }
      >
        <nav className="mt-5 flex flex-wrap gap-2" aria-label="এই পাতায়">
          {toc.map((s, i) => (
            <a key={s.id} href={`#${s.id}`} className="chip border border-line bg-white text-ink hover:border-brand hover:text-brand">
              {bn(i + 1)}. {s.label}
            </a>
          ))}
        </nav>
      </PageHeader>

      <section id="map" className="scroll-mt-20">
        <h2 className="text-2xl font-bold">১. সাইট কীভাবে সাজানো</h2>
        <p className="bn mt-1 text-muted">
          বাঁ দিকের মেনু (ফোনে ☰ আর নিচের মেনু) সব পাতায় একই। প্রতিটা পাতা নিচের কোনো একটা জায়গার ভেতরে।
        </p>
        <div className="mt-4 grid gap-4 md:grid-cols-3">
          {[
            { href: "/", icon: "🏠", label: "আজ", tagline: "হোম: আজকের সেশন, আপনার অধ্যায় আর streak।" },
            { href: course.href, icon: course.icon, label: course.label, tagline: course.tagline },
            { href: "/dashboard", icon: "👤", label: "আমার অগ্রগতি", tagline: "Streak, XP, টেস্টের ফল আর অগ্রগতি।" },
          ].map((s) => (
            <Link key={s.href} href={s.href} className="card reveal group flex gap-4 transition hover:border-brand">
              <span className="text-3xl" aria-hidden>
                {s.icon}
              </span>
              <span>
                <span className="block text-lg font-bold group-hover:text-brand">{s.label}</span>
                <span className="bn block text-muted">{s.tagline}</span>
              </span>
            </Link>
          ))}
        </div>
        <h3 className="mt-6 text-lg font-bold">আর ৬টা দক্ষতা — প্রতিটার পাঠ আর অনুশীলন এক পাতায়</h3>
        <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {SKILLS.map((s) => (
            <Link key={s.id} href={s.href} className={`group flex gap-3 rounded-xl border border-line bg-white p-4 transition hover:border-brand`}>
              <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-xl ${TONE[s.tone].soft}`} aria-hidden>
                {s.icon}
              </span>
              <span>
                <span className="block font-bold group-hover:text-brand">{s.label}</span>
                <span className="bn block text-sm text-muted">{s.tagline}</span>
              </span>
            </Link>
          ))}
        </div>
        <p className="bn mt-3 text-sm text-muted">
          মনে রাখার সহজ নিয়ম: <b>কোর্স</b> = কী পড়বেন, কোন ক্রমে; <b>দক্ষতা</b> = কোনো একটা দিক (কথা বলা, শোনা…) আলাদা করে বাড়ানো। যেকোনো
          জায়গা থেকে 🔍 (বা Ctrl+K) চাপলে পুরো সাইটে খোঁজা যায়, আর 🙋 দিয়ে শিক্ষককে প্রশ্ন করা যায়।
        </p>
      </section>

      <section id="start" className="scroll-mt-20">
        <h2 className="text-2xl font-bold">২. প্রথম দিন: ৩টা ধাপ</h2>
        <ol className="mt-4 grid gap-4 md:grid-cols-3">
          {firstDay.map((s, i) => (
            <li key={s.title} className="card flex flex-col">
              <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-brand text-lg font-bold text-white">{bn(i + 1)}</span>
              <h3 className="mt-3 text-lg font-semibold">{s.title}</h3>
              <p className="bn mt-1 flex-1 text-muted">{s.body}</p>
              <Link href={s.href} className="btn-ghost mt-4">
                {s.cta} →
              </Link>
            </li>
          ))}
        </ol>
      </section>

      <section id="daily" className="scroll-mt-20">
        <h2 className="text-2xl font-bold">৩. প্রতিদিন: “আজকের সেশন”</h2>
        <p className="bn mt-1 text-muted">
          হোমের বড় বোতামটা। এটা নিচের কাজগুলো এই ক্রমে একটার পর একটা খোলে, আর যা হয়ে গেছে তাতে ✓ দেয়। মোট প্রায় {bn(SESSION_MINUTES)} মিনিট।
        </p>
        <div className="card mt-4 p-0 sm:p-0">
          <ol className="divide-y divide-line">
            {DAILY_SESSION.map((s, i) => (
              <li key={s.title} className="flex items-center gap-3 p-4">
                <span className="w-6 shrink-0 text-center font-bold text-muted">{bn(i + 1)}</span>
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-paper text-lg max-sm:hidden" aria-hidden>
                  {s.icon}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block font-semibold">{s.title}</span>
                  <span className="bn block text-sm text-muted">{s.body}</span>
                </span>
                <span className="chip shrink-0 bg-paper text-muted">{bn(s.minutes)} মিনিট</span>
              </li>
            ))}
            <li className="bn p-4 text-sm text-muted">
              ➕ ভুলের খাতায় কিছু জমলে সেটাও আসবে (৫ মিনিট)। বোনাস: ডায়েরিতে ৩–৫ লাইন, আর লেভেল চেক দিলে “সপ্তাহের প্ল্যান”।
            </li>
          </ol>
        </div>
        <div className="mt-4 grid gap-4 md:grid-cols-[1fr_auto] md:items-start">
          <div className="card">
            <h3 className="font-semibold">পুরো পাঠের চেকলিস্ট</h3>
            <p className="bn mt-1 text-sm text-muted">নম্বর দেওয়া বড় পাঠগুলোর (পাঠ ১–৪৫) পাতার নিচে এই {bn(g.dailyChecklist.length)}টা টিক। সবগুলো দিলে পাঠ “সম্পূর্ণ”, কিছু দিলে “অর্ধেক”।</p>
            <ol className="bn mt-3 list-decimal space-y-1 pl-5">
              {g.dailyChecklist.map((c) => (
                <li key={c}>{c}</li>
              ))}
            </ol>
          </div>
          <Link href="/session" className="btn-primary text-lg">
            ▶ আজকের সেশন শুরু করুন
          </Link>
        </div>
      </section>

      <section id="time" className="scroll-mt-20">
        <h2 className="text-2xl font-bold">৪. আপনার হাতে কত সময়?</h2>
        <p className="bn mt-1 text-muted">চাকরির পাশাপাশি পড়লে সব দিন সমান যায় না। দিনের অবস্থা বুঝে একটা বেছে নিন।</p>
        <div className="mt-4 grid gap-4 md:grid-cols-3">
          {paces.map((p) => (
            <div key={p.title} className={`card flex flex-col ${p.main ? "border-brand bg-brand-soft/40" : ""}`}>
              <h3 className="text-lg font-bold">
                <span aria-hidden>{p.icon}</span> {p.title}
                {p.main ? <span className="chip ml-2 bg-brand text-xs text-white">সাধারণ দিন</span> : null}
              </h3>
              <ul className="bn mt-3 flex-1 list-disc space-y-1 pl-5">
                {p.items.map((it) => (
                  <li key={it}>{it}</li>
                ))}
              </ul>
              <p className="bn mt-3 rounded-xl bg-white/70 p-3 text-sm text-muted">{p.note}</p>
            </div>
          ))}
        </div>
      </section>

      <section id="chapters" className="scroll-mt-20">
        <h2 className="text-2xl font-bold">৫. অধ্যায়, লেভেল ও টেস্ট</h2>
        <div className="mt-4 grid gap-4 md:grid-cols-2">
          <div className="card">
            <h3 className="font-semibold">📖 অধ্যায়ের ভেতরে</h3>
            <ul className="bn mt-2 list-disc space-y-1 pl-5">
              <li>শুরুতে আগের অধ্যায়ের ২–৩ মিনিটের ঝালাই আর বাক্যের ছাঁচ, তারপর grammar, শব্দ, উচ্চারণ, গল্প, শোনা আর কথোপকথন; শেষে অধ্যায়ের টেস্ট।</li>
              <li>টেস্টে পাস করলে অধ্যায় শেষ; না হলে ভুলগুলোর পাঠ দেখে আবার দিন।</li>
              <li>কয়েকটা পাঠ পরপর একটা রিভিশন টেস্ট, আর পাঠ ৪৫-এ Final Test; ৮০% হলে আপনার নামে সার্টিফিকেট।</li>
            </ul>
            <h4 className="mt-4 text-sm font-semibold">রিভিশন পাঠের চেকলিস্ট</h4>
            <ol className="bn mt-1 list-decimal space-y-1 pl-5 text-sm">
              {g.reviewChecklist.map((c) => (
                <li key={c}>{c}</li>
              ))}
            </ol>
          </div>
          <div className="card">
            <h3 className="font-semibold">🪜 লেভেল</h3>
            <ul className="bn mt-2 list-disc space-y-1 pl-5">
              {levels.map((l) => (
                <li key={l.id}>
                  {l.code} = অধ্যায় {bn(l.chapters[0].n)}–{bn(l.chapters.at(-1)!.n)}
                </li>
              ))}
              <li>প্রতিটা লেভেল শেষে একটা ছোট লেভেল-আপ টেস্ট। আগে থেকেই জানলে পাঠ বাদ দিয়ে সরাসরি টেস্ট দিতে পারেন।</li>
            </ul>
            <Link href="/levels" className="mt-4 inline-block font-semibold text-brand underline">
              সূচিপত্র দেখুন →
            </Link>
          </div>
        </div>
      </section>

      <section id="which" className="scroll-mt-20">
        <h2 className="text-2xl font-bold">৬. কোন টুল কখন?</h2>
        <p className="bn mt-1 text-muted">সেশনের বাইরে কোনো নির্দিষ্ট সমস্যা থাকলে এখান থেকে ঠিক জায়গাটা খুঁজে নিন।</p>
        <div className="card mt-4 overflow-x-auto p-0 sm:p-0">
          <table className="table-plain">
            <thead>
              <tr>
                <th>আমার সমস্যা / ইচ্ছা</th>
                <th>কোথায় যাবেন</th>
              </tr>
            </thead>
            <tbody>
              {which.map((w) => (
                <tr key={w.need}>
                  <td className="bn">{w.need}</td>
                  <td>
                    <span className="flex flex-wrap gap-2">
                      {w.go.map((l) => (
                        <Link key={l.href} href={l.href} className="chip border border-line bg-white whitespace-nowrap text-ink hover:border-brand hover:text-brand">
                          {l.label}
                        </Link>
                      ))}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section id="habits" className="scroll-mt-20 space-y-6">
        <h2 className="text-2xl font-bold">৭. অভ্যাস ও নিয়ম</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          {rules.map((r) => (
            <div key={r.title} className="card">
              <h3 className="font-semibold">{r.title}</h3>
              <p className="bn mt-1 text-muted">{r.body}</p>
            </div>
          ))}
        </div>

        <div className="card">
          <h3 className="text-lg font-semibold">Shadowing — শোনা ও বলা একসাথে</h3>
          <p className="bn mt-1 text-sm text-muted">সময় বেশি থাকলে দিনে ২০ মিনিট। উচ্চারণ আর গতি দুটোই দ্রুত ঠিক হয়।</p>
          <ol className="bn mt-3 list-decimal space-y-1 pl-5">
            {shadowing.map((s) => (
              <li key={s}>{s}</li>
            ))}
          </ol>
        </div>

        <details className="card reveal group">
          <summary className="flex cursor-pointer list-none items-center justify-between gap-3 font-semibold">
            সাইটের বাইরে বাড়তি resource (ঐচ্ছিক)
            <span className="text-xl text-brand transition group-open:rotate-45" aria-hidden>
              +
            </span>
          </summary>
          <p className="bn mt-2 text-sm text-muted">সাইটেই সব আছে; এগুলো শুধু বাড়তি শোনা আর আসল মানুষের সাথে কথার জন্য।</p>
          <div className="mt-3 overflow-x-auto">
            <table className="table-plain">
              <thead>
                <tr>
                  <th>Resource</th>
                  <th>কী জন্য</th>
                  <th>কোন পাঠ থেকে</th>
                </tr>
              </thead>
              <tbody>
                {g.resources.map((r) => (
                  <tr key={r.name}>
                    <td>{r.name}</td>
                    <td className="bn">{r.useBn}</td>
                    <td className="whitespace-nowrap">পাঠ {bn(r.startDay)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </details>
      </section>
    </div>
  );
}
