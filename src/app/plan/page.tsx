import type { Metadata } from "next";
import Link from "next/link";
import { PlanGrid } from "@/components/PlanGrid";
import { getPlan } from "@/lib/api";
import { PageHeader } from "@/components/PageHeader";

export const metadata: Metadata = { title: "৪৫ দিনের পাঠ" };

export default async function PlanPage() {
  const plan = await getPlan();
  return (
    <div className="space-y-6">
      <PageHeader
        path="/plan"
        title="৪৫ দিনের পাঠ (লেভেল ১–৩)"
        intro="কোর্সের মূল অংশ: A1, A2 আর B1− লেভেল। রোজ একটা Day, প্রায় ১ ঘণ্টা। প্রতিটা Day-তে একই ক্রম: কথোপকথন শোনা → grammar → ১০টা শব্দ → অনুশীলন → বলা ও লেখা → AI-এর সাথে কথা। প্রতি ৭ম দিন নতুন পাঠ নেই: রিভিশন আর সাপ্তাহিক টেস্ট।"
      />
      <div className="card bn grid gap-3 text-sm sm:grid-cols-3">
        <p>
          <b>📖 রোজ:</b> পরের অসম্পূর্ণ Day খুলুন। চেকলিস্টের সব টিক দিলে Day “Done” হয়।
        </p>
        <p>
          <b>🔁 পিছিয়ে গেলে:</b> দুই Day একসাথে করবেন না; যেখানে থেমেছিলেন সেখান থেকে চালিয়ে যান।
        </p>
        <p>
          <b>📝 টেস্ট:</b> Day 7, 14, 21… সাপ্তাহিক টেস্ট; Day 45-এ Final Test, ৮০% হলে{" "}
          <Link href="/certificate" className="font-semibold text-brand underline">
            সার্টিফিকেট
          </Link>
          ।
        </p>
      </div>
      <PlanGrid plan={plan} />
    </div>
  );
}
