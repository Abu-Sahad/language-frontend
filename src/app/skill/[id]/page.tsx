import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { hubExtra, LinkRows, OtherSkills } from "@/components/Hub";
import { Icon } from "@/components/Icon";
import { PageHeader } from "@/components/PageHeader";
import { getOverview } from "@/lib/api";
import { SKILLS, type AreaId } from "@/lib/siteMap";

/** Per skill: why it matters, a daily routine, and three habits. */
const GUIDE: Partial<Record<AreaId, { why: string; daily: string; habits: string[] }>> = {
  speaking: {
    why: "নিয়ম জানলেই মুখে আসে না, মুখকে অভ্যাস করাতে হয়। ভুল হলেও বলুন। AI হাসবে না, শুধু বাংলায় বলে দেবে কোথায় কী হবে।",
    daily: "১৫ মিনিট শিক্ষকের ক্লাস, তারপর ৭ থেকে ১০ মিনিট পার্টনারের সাথে কথা।",
    habits: ["এক শব্দে না, পুরো বাক্যে উত্তর দিন।", "আটকে গেলে থামবেন না, একই কথা অন্যভাবে বলুন।", "সপ্তাহে একবার নিজের রেকর্ডিং শুনুন।"],
  },
  listening: {
    why: "কান ইংরেজির গতি আর সুরে অভ্যস্ত হলে তবেই সামনে কেউ বললে ধরতে পারবেন। যত শুনবেন, বলাও তত সহজ হবে।",
    daily: "১০ মিনিট শুনে বোঝা। সপ্তাহে দুই-তিন দিন শুনে লেখা।",
    habits: ["প্রথমবার লেখা না দেখে শুনুন।", "না বুঝলে ধীরে শুনুন, তারপর আবার স্বাভাবিক গতিতে।", "একটা লাইন শুনে হুবহু সেই সুরে বলুন।"],
  },
  reading: {
    why: "পড়লে শব্দকে বাক্যের ভেতরে দেখা যায়, তাই মনে থাকে। নিজের লেভেলের গল্প বাছুন, খুব কঠিন হলে মজা থাকে না।",
    daily: "রাতে ১৫ মিনিট, একটা ছোট গল্প।",
    habits: ["আগে পুরোটা পড়ুন, প্রতিটা অচেনা শব্দে থামবেন না।", "তারপর শুনতে শুনতে সাথে জোরে পড়ুন।", "তিনটা নতুন শব্দ দিয়ে নিজের বাক্য লিখুন।"],
  },
  writing: {
    why: "লেখার সময় ভাবার সুযোগ থাকে। তাই নতুন নিয়ম আগে লিখে পাকা করুন, পরে মুখে আনুন। আপনার ভুলগুলো নিজে থেকেই ভুলের খাতায় জমা হয়।",
    daily: "দিনের শেষে তিন থেকে পাঁচ লাইন ডায়েরি। সপ্তাহে দুই-তিন বার ভুলের খাতা।",
    habits: ["ছোট, সহজ বাক্যে লিখুন।", "AI যা ঠিক করে দিল, সেটা একবার জোরে পড়ুন।", "একই ভুল তিনবার হলে ভুলের খাতায় অনুশীলন করুন।"],
  },
  vocabulary: {
    why: "একবার শিখলে ভুলে যাওয়াই স্বাভাবিক। রিভিশন শব্দটা ঠিক ভুলে যাওয়ার আগে ফিরিয়ে আনে, তাই রোজের পাঁচ মিনিটই আসল।",
    daily: "শুরুতে ৫ মিনিট রিভিশন, তারপর ১০ মিনিট নতুন শব্দ।",
    habits: ["শব্দ একা না, বাক্যসহ শিখুন।", "শুধু চোখে না দেখে জোরে বলুন।", "দিনে অন্তত একবার নতুন শব্দ দিয়ে কথা বলুন।"],
  },
  grammar: {
    why: "Grammar মুখস্থ করার জিনিস না, বাক্য বানানোর নিয়ম। আগে বাংলায় বুঝুন, তারপর স্মার্ট অনুশীলন আপনার কাঁচা জায়গা খুঁজে দেবে।",
    daily: "একটা নিয়ম। সপ্তাহে দুইবার ১০ প্রশ্নের স্মার্ট অনুশীলন।",
    habits: ["নিয়মটা দিয়ে নিজের জীবনের তিনটা বাক্য বানান।", "Tense গুলিয়ে গেলে এক পাতার চার্টটা দেখুন।", "মানচিত্রে যে টপিক কাঁচা, সেটা আগে ধরুন।"],
  },
};

const findSkill = (id: string) => SKILLS.find((s) => s.id === id);

export async function generateMetadata({ params }: PageProps<"/skill/[id]">): Promise<Metadata> {
  return { title: findSkill((await params).id)?.label ?? "অনুশীলন" };
}

export default async function SkillPage({ params }: PageProps<"/skill/[id]">) {
  const skill = findSkill((await params).id);
  if (!skill) notFound();
  const extra = hubExtra(await getOverview().catch(() => null));
  const guide = GUIDE[skill.id];

  return (
    <>
      <PageHeader path={skill.href} parent={{ href: "/skill", label: "সব অনুশীলন" }} title={skill.label} sub={skill.tagline} intro={guide?.why}>
        {skill.start ? (
          <Link href={skill.start.href} className="btn-primary mt-5 px-6 text-lg">
            {skill.start.label}
            <Icon name="arrow-right" />
          </Link>
        ) : null}
      </PageHeader>
      <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="-mt-3.5 space-y-8">
          {skill.tools.length ? (
            <section aria-label="অনুশীলন">
              <LinkRows links={skill.tools} extra={extra} />
            </section>
          ) : null}
          {skill.lessons.length ? (
            <section aria-label="পাঠ">
              {skill.tools.length ? <h2 className="border-b-[1.5px] border-ink pb-2 text-xl">সব পাঠ এক তালিকায়</h2> : null}
              <LinkRows links={skill.lessons} extra={extra} />
            </section>
          ) : null}
        </div>
        {guide ? (
          <aside className="self-start rounded-2xl bg-soft p-5">
            <h2 className="flex items-center gap-2 text-lg">
              <Icon name="clock" />
              রোজ কতটা
            </h2>
            <p className="mt-1">{guide.daily}</p>
            <h2 className="mt-5 flex items-center gap-2 text-lg">
              <Icon name="check" />
              যেভাবে করলে কাজ হয়
            </h2>
            <ul className="mt-1 space-y-1.5">
              {guide.habits.map((h) => (
                <li key={h}>{h}</li>
              ))}
            </ul>
          </aside>
        ) : null}
      </div>
      <OtherSkills current={skill.id} />
    </>
  );
}
