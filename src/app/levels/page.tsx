import type { Metadata } from "next";
import Link from "next/link";
import { HubHeader } from "@/components/Hub";
import { LevelRoadmap } from "@/components/LevelRoadmap";
import { getLevels } from "@/lib/api";
import type { Level } from "@/lib/types";

export const metadata: Metadata = { title: "কোর্স — শূন্য থেকে C1" };

/** The plan days a level covers, if any (levels 1–3 are the 45-day course). */
const daysOf = (l: Level) => l.steps.find((s) => s.kind === "plan" && s.days)?.days ?? null;

export default async function LevelsPage() {
  const levels = await getLevels();
  const starter = levels.filter((l) => l.id === 0);
  const planned = levels.filter((l) => daysOf(l));
  const beyond = levels.filter((l) => l.id > 0 && !daysOf(l));
  const codes = (ls: Level[]) => ls.map((l) => l.code).join(" → ");

  const stages = [
    {
      icon: "🌱",
      title: `লেভেল ০ · ${codes(starter)}`,
      time: starter[0]?.weeksBn ?? "১ সপ্তাহ",
      body: "বর্ণমালা, উচ্চারণের নিয়ম, সংখ্যা, দিন-মাস। একটু-আধটু ইংরেজি জানলে এটা বাদ দিন।",
      href: "/basics",
      cta: "শুরুর পাঠ",
    },
    {
      icon: "🗓️",
      title: `লেভেল ১–৩ · ${codes(planned)}`,
      time: "৪৫ দিন (রোজ একটা Day)",
      body: `এটাই মূল কোর্স: ${planned.map((l) => `${l.code} = Day ${daysOf(l)![0]}–${daysOf(l)![1]}`).join(", ")}। প্রতি ৭ম দিন রিভিশন + সাপ্তাহিক টেস্ট, Day 45-এ Final Test আর সার্টিফিকেট।`,
      href: "/plan",
      cta: "৪৫ দিনের সব Day",
      main: true,
    },
    {
      icon: "🚀",
      title: `লেভেল ৪–৬ · ${codes(beyond)}`,
      time: "Day 45-এর পরে",
      body: "লেভেলের তালিকা ধরে grammar, গল্প, কথোপকথন আর AI-এর সাথে কথা। প্রতিটা লেভেল শেষে লেভেল-আপ টেস্ট।",
      href: beyond[0] ? `#level-${beyond[0].id}` : "#",
      cta: "তালিকা দেখুন",
    },
  ];

  return (
    <div className="space-y-8">
      <HubHeader
        section="course"
        title="কোর্স: শূন্য থেকে C1, ধাপে ধাপে"
        intro="কী পড়বেন আর কোন ক্রমে, সব এখানে। পুরো কোর্স ৭টা লেভেলে ভাগ করা; প্রথম তিনটা লেভেলই হলো ৪৫ দিনের পাঠ। প্রতিটা লেভেল শেষে একটা ছোট লেভেল-আপ টেস্ট।"
      />

      <section aria-labelledby="how-course" className="space-y-4">
        <h2 id="how-course" className="text-2xl font-bold">
          কোর্সটা যেভাবে সাজানো
        </h2>
        <ol className="grid gap-3 md:grid-cols-3">
          {stages.map((s, i) => (
            <li key={s.title} className={`card flex flex-col ${s.main ? "border-brand bg-brand-soft/40" : ""}`}>
              <p className="flex items-center gap-2 text-sm font-semibold text-muted">
                <span className="flex h-7 w-7 items-center justify-center rounded-full bg-brand text-white">{i + 1}</span>
                {s.time}
              </p>
              <h3 className="mt-2 text-lg font-bold">
                <span aria-hidden>{s.icon}</span> {s.title}
              </h3>
              <p className="bn mt-1 flex-1 text-muted">{s.body}</p>
              <Link href={s.href} className={`mt-4 ${s.main ? "btn-primary" : "btn-ghost"}`}>
                {s.cta} →
              </Link>
            </li>
          ))}
        </ol>
        <div className="card bn flex flex-wrap items-center justify-between gap-3">
          <p>
            <b>🎯 কোথা থেকে শুরু করবেন, নিশ্চিত না?</b> লেভেল টেস্ট ৫–৮ মিনিটে বলে দেবে কোন লেভেল আর কোন Day থেকে শুরু করবেন।
          </p>
          <Link href="/level-test" className="btn-primary">
            লেভেল টেস্ট দিন
          </Link>
        </div>
      </section>

      <section aria-labelledby="ladder" className="space-y-4">
        <div>
          <h2 id="ladder" className="text-2xl font-bold">
            লেভেলের তালিকা
          </h2>
          <p className="bn text-muted">যেকোনো লেভেলে চাপ দিলে খুলবে: লক্ষ্য, শেষে কী পারবেন, ক্রম ধরে পাঠ আর লেভেল-আপ টেস্ট।</p>
        </div>
        <LevelRoadmap levels={levels} />
      </section>

      <section className="card bn bg-paper">
        <h2 className="text-lg font-semibold">💡 দ্রুত এগোনোর ৩টা নিয়ম</h2>
        <ul className="mt-2 list-disc space-y-1 pl-5">
          <li>রোজ অল্প হলেও পড়ুন। সপ্তাহে একদিন ৫ ঘণ্টার চেয়ে রোজ ১ ঘণ্টা অনেক বেশি কাজের।</li>
          <li>যা শিখলেন সেটা মুখে বলুন: AI পার্টনার, শিক্ষক, আয়না বা বন্ধু, যার সাথেই হোক। শুধু পড়ে কেউ কথা বলা শেখে না।</li>
          <li>ভুলকে ভয় পাবেন না। প্রতিটা ভুল ধরিয়ে দেওয়া মানে আপনি এক ধাপ এগোলেন।</li>
        </ul>
        <Link href="/guide" className="mt-3 inline-block font-semibold text-brand underline">
          রোজ কীভাবে পড়বেন — পুরো গাইড →
        </Link>
      </section>
    </div>
  );
}
