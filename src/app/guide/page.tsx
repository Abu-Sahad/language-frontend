import type { Metadata } from "next";
import Link from "next/link";
import { Icon } from "@/components/Icon";
import { PageHeader } from "@/components/PageHeader";
import { getGuide } from "@/lib/api";
import { bnNum as bn } from "@/lib/bn";
import { DAILY_SESSION, SESSION_MINUTES } from "@/lib/siteMap";

export const metadata: Metadata = { title: "সাইটটা কীভাবে ব্যবহার করবেন" };

const firstDay = [
  { title: "নাম দিন", body: "পাসওয়ার্ড লাগে না। আমার খাতা পাতায় একটা কোড পাবেন, সেটা দিয়ে অন্য ফোনেও চালিয়ে যেতে পারবেন।", href: "/#start", cta: "নাম দিই" },
  { title: "শুরুর অধ্যায় ঠিক করুন", body: "একদম নতুন হলে Chapter 1। একটু পারলে ৫–৮ মিনিটের লেভেল টেস্ট দিন। না জানলে আন্দাজ না করে “জানি না” চাপুন।", href: "/level-test", cta: "লেভেল টেস্ট" },
  { title: "প্রথম পাঠটা করুন", body: "অধ্যায়ের ট্যাব খুললে পাঠগুলো পরপর সাজানো পাবেন। একটা শেষ হলে পরেরটা নিজেই আসবে।", href: "/levels", cta: "সব অধ্যায়" },
];

const inside = [
  ["ঝালাই", "আগের অধ্যায় থেকে কয়েকটা প্রশ্ন, যাতে পুরোনো জিনিস ভুলে না যান।"],
  ["Grammar", "নিয়মটা বাংলায়, উদাহরণ, আমরা যে ভুল করি, তারপর অনেকগুলো অনুশীলন।"],
  ["শব্দ আর উচ্চারণ", "মানে চিনবেন, তারপর বাংলা দেখে ইংরেজিটা নিজে বলবেন।"],
  ["পড়া, শোনা, কথোপকথন", "একই জিনিস এবার গল্পে আর মানুষের মুখে।"],
  ["নিজে বলা", "অধ্যায়ের বাক্যগুলো দিয়ে নিজের কথা, দরকারে AI পার্টনারের সাথে।"],
  ["টেস্ট", "পাস করলে অধ্যায় শেষ। না হলে ভুলগুলোর পাঠ দেখে আবার দিন।"],
];

const paces = [
  { title: "ব্যস্ত দিন", time: "৩০ মিনিট", items: ["রিভিশন", "একটা বা দুটো পাঠ", "পার্টনারের সাথে পাঁচ মিনিট"], note: "যেটা বাকি থাকল, কাল সবার আগে আসবে।" },
  { title: "সাধারণ দিন", time: `প্রায় ${bn(SESSION_MINUTES)} মিনিট`, items: ["পুরো “আজকের কাজ”"], note: "কতদিনে শেষ হলো বড় কথা না। অধ্যায়টা আয়ত্তে এলে তবে পরেরটায় যান।" },
  { title: "হাতে সময় আছে", time: "২ ঘণ্টা বা বেশি", items: ["পুরো “আজকের কাজ”", "শোনা বা পড়া, ৩০ মিনিট", "শুনে শুনে বলা, ২০ মিনিট", "ডায়েরি আর স্মার্ট অনুশীলন"], note: "নতুন পাঠ বেশি না নিয়ে বাড়তি সময়টা শোনা আর বলায় দিন।" },
];

const which: { need: string; go: [href: string, label: string][] }[] = [
  { need: "কোনো নিয়ম বুঝতে পারছি না", go: [["/teacher", "শিক্ষকের ক্লাস"], ["/grammar", "সব নিয়ম"]] },
  { need: "বলতে গেলে আটকে যাই, ভয় লাগে", go: [["/partner", "স্পিকিং পার্টনার"]] },
  { need: "মাইক ছাড়া, লিখে অনুশীলন চাই", go: [["/chat", "চ্যাট"], ["/journal", "ডায়েরি"]] },
  { need: "শব্দ শিখি, কিন্তু ভুলে যাই", go: [["/review", "রিভিশন"], ["/words", "শব্দভান্ডার"]] },
  { need: "কেউ ইংরেজি বললে বুঝি না", go: [["/listening", "শুনে বোঝা"], ["/practice/listen", "শুনে লেখো"]] },
  { need: "উচ্চারণ ঠিক হয় না", go: [["/sounds", "উচ্চারণ"]] },
  { need: "বাক্য সাজাতে পারি না", go: [["/practice/sentence", "বাক্য সাজাও"], ["/smart-practice", "স্মার্ট অনুশীলন"]] },
  { need: "একই ভুল বারবার করি", go: [["/mistakes", "ভুলের খাতা"], ["/learn", "সাধারণ ভুল"]] },
  { need: "দোকান, অফিস, ডাক্তারের জন্য তৈরি বাক্য চাই", go: [["/phrases", "দরকারি বাক্য"], ["/conversations", "কথোপকথন"]] },
  { need: "Essential Grammar in Use-এর মতো বই পড়ছি", go: [["/books", "বই ধরে পড়ুন"]] },
];

const shadowing = [
  "শোনা বা কথোপকথনের পাঠ থেকে এক-দুই মিনিটের একটা অংশ নিন।",
  "প্রথমে শুধু শুনুন, তারপর লেখাটা পড়ে অচেনা শব্দের মানে জেনে নিন।",
  "একটা লাইন শুনে থামান, তারপর একই সুরে আর একই গতিতে জোরে বলুন।",
  "শেষে না থামিয়ে, স্পিকারের আধা সেকেন্ড পেছনে থেকে সাথে সাথে বলুন।",
  "একই অংশ তিন দিন করুন, তারপর নতুন অংশ।",
];

const rules = [
  ["রোজ অল্প", "একদিনে ছয় ঘণ্টার চেয়ে রোজ এক ঘণ্টা অনেক ভালো। একদিন বাদ গেলে পরদিন দ্বিগুণ করবেন না, যেখানে থেমেছিলেন সেখান থেকে ধরুন।"],
  ["মুখে বলুন", "নিয়ম মুখস্থ করা লক্ষ্য না, বলতে পারা লক্ষ্য। প্রতিটা উদাহরণ জোরে পড়ুন।"],
  ["ভুল করুন", "প্রথম অধ্যায় থেকেই ভাঙা ইংরেজিতে বলা শুরু করুন। ভুলগুলো নিজে থেকেই ভুলের খাতায় জমা হবে।"],
  ["নিজের সাথে কথা", "যা করছেন মনে মনে ইংরেজিতে বলুন: Now I am drinking tea. শব্দ না জানলে অন্যভাবে বলুন, পরে খুঁজে নিন।"],
];

export default async function GuidePage() {
  const g = await getGuide();
  return (
    <>
      <PageHeader path="/guide" title="সাইটটা কীভাবে ব্যবহার করবেন" intro="একটা অধ্যায় ধরুন, ভেতরের পাঠগুলো পরপর শেষ করুন, শেষে টেস্ট দিন, তারপর পরের অধ্যায়। এটুকুই। বাকিটা দরকার হলে পড়ুন।" />
      <div className="space-y-14">
        <section aria-labelledby="g-first">
          <h2 id="g-first" className="text-2xl">
            প্রথম দিন
          </h2>
          <ol className="mt-3 border-t-[1.5px] border-line">
            {firstDay.map((s, i) => (
              <li key={s.title} className="flex flex-wrap items-center gap-x-4 gap-y-2 border-b-[1.5px] border-line py-3.5 last:border-transparent">
                <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-flag text-lg font-bold">{bn(i + 1)}</span>
                <span className="min-w-60 flex-1">
                  <b className="block text-lg leading-snug">{s.title}</b>
                  {s.body}
                </span>
                <Link href={s.href} className="btn-ghost">
                  {s.cta}
                  <Icon name="arrow-right" />
                </Link>
              </li>
            ))}
          </ol>
        </section>

        <section aria-labelledby="g-chapter">
          <h2 id="g-chapter" className="text-2xl">
            একটা অধ্যায়ের ভেতরে
          </h2>
          <dl className="mt-3 grid gap-x-10 border-t-[1.5px] border-line md:grid-cols-2">
            {inside.map(([t, d]) => (
              <div key={t} className="border-b-[1.5px] border-line py-3">
                <dt className="font-bold">{t}</dt>
                <dd>{d}</dd>
              </div>
            ))}
          </dl>
        </section>

        <section aria-labelledby="g-daily">
          <h2 id="g-daily" className="text-2xl">
            প্রতিদিন
          </h2>
          <p className="mt-1">
            প্রথম পাতায় “আজকের কাজ” তৈরি থাকে। ক্রম ধরে করলে মোট প্রায় {bn(SESSION_MINUTES)} মিনিট।
          </p>
          <ol className="mt-3 border-t-[1.5px] border-line">
            {DAILY_SESSION.map((s) => (
              <li key={s.title} className="flex items-start gap-3.5 border-b-[1.5px] border-line py-3 last:border-transparent">
                <Icon name={s.icon} className="mt-0.5 size-6 text-deep" />
                <span className="min-w-0 flex-1">
                  <Link href={s.href} className="font-bold hover:underline">
                    {s.title}
                  </Link>
                  <span className="block text-muted">{s.body}</span>
                </span>
                <span className="shrink-0 text-sm text-muted">{bn(s.minutes)} মিনিট</span>
              </li>
            ))}
          </ol>
          <Link href="/session" className="btn-primary mt-5">
            আজকের সেশন
            <Icon name="arrow-right" />
          </Link>
        </section>

        <section aria-labelledby="g-time">
          <h2 id="g-time" className="text-2xl">
            হাতে কত সময়
          </h2>
          <div className="mt-3 grid border-y-[1.5px] border-line md:grid-cols-3 md:divide-x-[1.5px] md:divide-line">
            {paces.map((p) => (
              <div key={p.title} className="py-4 max-md:border-b-[1.5px] max-md:border-line max-md:last:border-0 md:px-5 md:first:pl-0 md:last:pr-0">
                <h3 className="text-lg">{p.title}</h3>
                <p className="font-bold text-deep">{p.time}</p>
                <ul className="mt-2 list-disc space-y-0.5 pl-5">
                  {p.items.map((it) => (
                    <li key={it}>{it}</li>
                  ))}
                </ul>
                <p className="mt-2 text-sm text-muted">{p.note}</p>
              </div>
            ))}
          </div>
        </section>

        <section aria-labelledby="g-which">
          <h2 id="g-which" className="text-2xl">
            কোন সমস্যায় কোথায় যাবেন
          </h2>
          <ul className="mt-3 border-t-[1.5px] border-line">
            {which.map((w) => (
              <li key={w.need} className="grid gap-x-6 gap-y-0.5 border-b-[1.5px] border-line py-2.5 last:border-transparent sm:grid-cols-[1.2fr_1fr]">
                <span>{w.need}</span>
                <span className="flex flex-wrap gap-x-5">
                  {w.go.map(([href, label]) => (
                    <Link key={href} href={href} className="link">
                      {label}
                    </Link>
                  ))}
                </span>
              </li>
            ))}
          </ul>
        </section>

        <section aria-labelledby="g-habits">
          <h2 id="g-habits" className="text-2xl">
            চারটা অভ্যাস
          </h2>
          <dl className="mt-3 grid gap-x-10 border-t-[1.5px] border-line md:grid-cols-2">
            {rules.map(([t, d]) => (
              <div key={t} className="border-b-[1.5px] border-line py-3">
                <dt className="text-lg font-bold">{t}</dt>
                <dd>{d}</dd>
              </div>
            ))}
          </dl>
        </section>

        <section aria-labelledby="g-shadow">
          <h2 id="g-shadow" className="text-2xl">
            শুনে শুনে বলা (shadowing)
          </h2>
          <p className="mt-1">উচ্চারণ আর গতি একসাথে ঠিক করার সবচেয়ে সহজ উপায়।</p>
          <ol className="mt-3 max-w-3xl list-decimal space-y-1 pl-6">
            {shadowing.map((s) => (
              <li key={s}>{s}</li>
            ))}
          </ol>
        </section>

        <details className="group border-y-[1.5px] border-line">
          <summary className="flex list-none items-center justify-between gap-3 py-3.5 text-lg font-bold">
            সাইটের বাইরে বাড়তি যা শুনতে বা দেখতে পারেন
            <Icon name="down" className="transition group-open:rotate-180" />
          </summary>
          <dl className="pb-3">
            {g.resources.map((r) => (
              <div key={r.name} className="border-t-[1.5px] border-line py-2.5">
                <dt className="font-bold">{r.name}</dt>
                <dd className="text-muted">{r.useBn}</dd>
              </div>
            ))}
          </dl>
        </details>
      </div>
    </>
  );
}
