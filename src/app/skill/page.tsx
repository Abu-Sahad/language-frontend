import type { Metadata } from "next";
import Link from "next/link";
import { SkillGrid } from "@/components/Hub";

export const metadata: Metadata = { title: "দক্ষতা — কথা বলা, শোনা, পড়া, লেখা, শব্দ, Grammar" };

/** All six skills on one page: the menu for everything outside the ordered course. */
export default function SkillsIndexPage() {
  return (
    <div className="space-y-8">
      <header className="border-b border-line pb-6">
        <p className="eyebrow">🧩 দক্ষতা</p>
        <h1 className="page-title mt-2">যে দক্ষতা বাড়াতে চান, সেখানে যান</h1>
        <p className="bn mt-3 max-w-3xl text-lg text-muted">
          প্রতিটা দক্ষতার পাতায় তার সব পাঠ আর অনুশীলন একসাথে। কোন ক্রমে পড়বেন সেটা ঠিক করা আছে{" "}
          <Link href="/levels" className="font-semibold text-brand underline underline-offset-4">
            সূচিপত্রে
          </Link>
          ; এখানে আসুন কোনো একটা দক্ষতা আলাদা করে বাড়াতে।
        </p>
      </header>

      <SkillGrid />

      <Link href="/session" className="card flex flex-wrap items-center justify-between gap-3 border-brand/30 bg-brand-soft transition hover:border-brand">
        <span className="bn">
          <b>▶ কোনটা করবেন বুঝতে পারছেন না?</b> “আজকের সেশন” রোজকার দরকারি কাজগুলো একটার পর একটা ক্রম ধরে চালায় (প্রায় ১ ঘণ্টা)।
        </span>
        <span className="font-semibold text-brand">সেশন শুরু করুন →</span>
      </Link>
    </div>
  );
}
