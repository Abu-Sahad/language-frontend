import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { hubExtra, LinkSection, OtherSkills } from "@/components/Hub";
import { getOverview } from "@/lib/api";
import { SKILLS, TONE, type AreaId } from "@/lib/siteMap";
import type { Overview } from "@/lib/types";

/** Per skill: why it matters, a daily routine, and three habits. */
const GUIDE: Partial<Record<AreaId, { why: string; daily: string; habits: string[] }>> = {
  speaking: {
    why: "Grammar জানলেই বলা আসে না — মুখকে অভ্যাস করাতে হয়। ভুল বললেও বলুন; AI কেউ হাসবে না, শুধু বাংলায় ঠিক করে দেবে।",
    daily: "রোজ ১৫ মিনিট শিক্ষকের ক্লাস + ৭–১০ মিনিট পার্টনারের সাথে কথা।",
    habits: ["পুরো বাক্যে উত্তর দিন, এক শব্দে না", "আটকে গেলে অন্যভাবে বলুন, থামবেন না", "সপ্তাহে একবার নিজের রেকর্ডিং শুনুন"],
  },
  listening: {
    why: "কান ইংরেজির গতি আর সুরে অভ্যস্ত হলে তবেই সামনে কেউ বললে বুঝবেন। শোনা যত বেশি, বলাও তত সহজ।",
    daily: "রোজ ১০ মিনিট শুনে বোঝা, সপ্তাহে ২–৩ দিন শুনে লেখো।",
    habits: ["প্রথমবার লেখা না দেখে শুনুন", "না বুঝলে ধীরে শুনুন, তারপর আবার স্বাভাবিক গতিতে", "একটা লাইন শুনে হুবহু একই সুরে বলুন (shadowing)"],
  },
  reading: {
    why: "পড়লে নতুন শব্দ বাক্যের ভেতরে দেখা যায়, তাই মনে থাকে। নিজের লেভেলের গল্প পড়ুন — খুব কঠিন হলে মজা চলে যায়।",
    daily: "রাতে ১৫ মিনিট একটা ছোট গল্প।",
    habits: ["প্রথমে পুরোটা পড়ুন, প্রতিটা শব্দে থামবেন না", "তারপর শুনুন আর সাথে সাথে জোরে পড়ুন", "৩টা নতুন শব্দ নিজের বাক্যে লিখুন"],
  },
  writing: {
    why: "লিখতে গেলে ধীরে ভাবা যায় — তাই নতুন grammar প্রথমে লিখে পাকা করুন, পরে মুখে আনুন। আপনার সব ভুল নিজে থেকে ভুলের খাতায় জমা হয়।",
    daily: "দিনের শেষে ৩–৫ লাইন ডায়েরি, সপ্তাহে ২–৩ বার ভুলের খাতা।",
    habits: ["ছোট ছোট সহজ বাক্যে লিখুন", "AI যা ঠিক করল, সেটা একবার জোরে পড়ুন", "একই ভুল ৩ বার হলে ভুলের খাতায় অনুশীলন করুন"],
  },
  vocabulary: {
    why: "শব্দ একবার শিখলে ভুলে যাওয়া স্বাভাবিক। রিভিশন ঠিক ভুলে যাওয়ার আগে শব্দ ফিরিয়ে আনে — তাই রোজ ৫ মিনিট রিভিশন সবচেয়ে জরুরি।",
    daily: "রোজ শুরুতে ৫ মিনিট রিভিশন + ১০ মিনিট আজকের ১০টা শব্দ।",
    habits: ["শব্দ একা না, বাক্যসহ শিখুন", "জোরে উচ্চারণ করুন, শুধু চোখে দেখবেন না", "দিনে একবার নতুন শব্দ দিয়ে কথা বলুন"],
  },
  grammar: {
    why: "Grammar মুখস্থ করার জিনিস না — বাক্য বানানোর formula। প্রতিটা নিয়ম বাংলায় বুঝুন, তারপর স্মার্ট অনুশীলন আপনার দুর্বল জায়গা খুঁজে দেবে।",
    daily: "Day-এর ১টা নিয়ম + সপ্তাহে ২ বার ১০ প্রশ্নের স্মার্ট অনুশীলন।",
    habits: ["নিয়মটা দিয়ে নিজের ৩টা বাক্য বানান", "Tense চার্ট এক নজরে দেখে নিন", "দক্ষতার মানচিত্রে লাল টপিকগুলো আগে করুন"],
  },
};

const findSkill = (id: string) => SKILLS.find((s) => s.id === id);


export async function generateMetadata({ params }: PageProps<"/skill/[id]">): Promise<Metadata> {
  const skill = findSkill((await params).id);
  return { title: skill ? `${skill.label} — দক্ষতা` : "দক্ষতা" };
}

export default async function SkillPage({ params }: PageProps<"/skill/[id]">) {
  const skill = findSkill((await params).id);
  if (!skill) notFound();
  const overview = await getOverview().catch((): Overview | null => null);
  const extra = hubExtra(overview);
  const tone = TONE[skill.tone];
  const guide = GUIDE[skill.id];

  return (
    <div className="space-y-10">
      <header className="card overflow-hidden p-0 sm:p-0">
        <div className={`h-2 ${tone.solid}`} aria-hidden />
        <div className="grid gap-6 p-6 sm:p-8 lg:grid-cols-[1.4fr_1fr] lg:items-center">
          <div>
            <Link href="/skill" className="text-sm font-semibold text-muted hover:text-brand">
              🧩 সব দক্ষতা
            </Link>
            <div className="mt-3 flex items-center gap-4">
              <span aria-hidden className={`flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl text-4xl ${tone.soft}`}>
                {skill.icon}
              </span>
              <div>
                <h1 className="page-title">{skill.label}</h1>
                <p className="bn text-muted">{skill.tagline}</p>
              </div>
            </div>
            {guide ? <p className="bn mt-5 max-w-2xl text-lg">{guide.why}</p> : null}
            {skill.start ? (
              <Link href={skill.start.href} className="btn-primary mt-6">
                ▶ {skill.start.label}
              </Link>
            ) : null}
          </div>
          {guide ? (
            <aside className={`rounded-xl p-5 ${tone.soft}`}>
              <p className={`text-sm font-bold ${tone.text}`}>⏱️ রোজ কতটা</p>
              <p className="bn mt-1 font-semibold">{guide.daily}</p>
              <p className={`mt-4 text-sm font-bold ${tone.text}`}>✓ ভালো অভ্যাস</p>
              <ul className="bn mt-1 space-y-1">
                {guide.habits.map((h) => (
                  <li key={h} className="flex gap-2">
                    <span aria-hidden className={tone.text}>
                      •
                    </span>
                    {h}
                  </li>
                ))}
              </ul>
            </aside>
          ) : null}
        </div>
      </header>

      <LinkSection title="অনুশীলন করুন" sub="যা শিখলেন তা ব্যবহারের টুল" links={skill.tools} area={skill} extra={extra} />
      <LinkSection title="পাঠ ও পড়ার জিনিস" sub="যখন খুশি পড়ুন, শুনুন বা খুঁজুন" links={skill.lessons} area={skill} extra={extra} />

      <OtherSkills current={skill.id} />
    </div>
  );
}
