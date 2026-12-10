import type { Metadata } from "next";
import Link from "next/link";
import { HubGroups, HubHeader, type HubExtra } from "@/components/Hub";
import { getOverview } from "@/lib/api";
import { LIBRARY } from "@/lib/siteMap";

export const metadata: Metadata = { title: "লাইব্রেরি — সব পাঠ বিষয় অনুযায়ী" };

export default async function LibraryPage() {
  const o = await getOverview();

  const extra: HubExtra = {
    "/grammar": { count: `${o.grammar}টা টপিক`, done: { kind: "grammar", total: o.grammar } },
    "/learn": { count: `${o.mistakes}টা সাধারণ ভুল` },
    "/starter": { count: `${o.verbs}টা verb` },
    "/vocab": { count: `${o.wordPacks}টা প্যাক · ${o.packWords} শব্দ`, done: { kind: "words", total: o.wordPacks } },
    "/phrases": { count: `${o.phrasebook}টা বাক্য` },
    "/words": { count: `${o.words + o.packWords}+ শব্দ` },
    "/listening": { count: `${o.listening ?? 15}টা` },
    "/conversations": { count: `${o.conversations}টা`, done: { kind: "conversation", total: o.conversations } },
    "/reading": { count: `${o.reading}টা গল্প`, done: { kind: "reading", total: o.reading } },
    "/sounds": { count: `${o.sounds}টা পাঠ`, done: { kind: "sounds", total: o.sounds } },
  };

  return (
    <div className="space-y-10">
      <HubHeader
        section="library"
        title="লাইব্রেরি: সব পাঠ, বিষয় অনুযায়ী"
        intro="কোনো একটা বিষয় আবার দেখতে, খুঁজতে বা নিজের মতো বাড়তি পড়তে এখানে আসুন। এখানে কোনো ক্রম নেই।"
      />

      <p className="card bn border-brand/40 bg-brand-soft">
        👉 <b>কোন ক্রমে পড়বেন</b> সেটা ঠিক করা আছে{" "}
        <Link href="/levels" className="font-semibold text-brand underline">
          কোর্সে
        </Link>
        । কোর্সের প্রতিটা Day আর লেভেল নিজেই এই লাইব্রেরির ঠিক পাঠগুলোতে নিয়ে আসবে — আলাদা করে খুঁজতে হবে না।
      </p>

      <HubGroups groups={LIBRARY} extra={extra} />
    </div>
  );
}
