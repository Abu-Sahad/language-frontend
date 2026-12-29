"use client";

import Link from "next/link";
import { useLearner } from "@/components/LearnerProvider";
import { PageHeader } from "@/components/PageHeader";
import { Review } from "@/components/Review";

export default function ReviewPage() {
  const { user, loading } = useLearner();

  return (
    <div className="space-y-6">
      <PageHeader
        path="/review"
        icon="🔁"
        title="আজকের রিভিশন"
        intro="যে শব্দগুলো ভোলার সময় হয়ে এসেছে, আজ শুধু সেগুলো। রোজ এটুকু করলেই শব্দ মনে থাকবে; যেটা পারবেন না, সেটা কাল আবার আসবে।"
      >
        <Link href="/daily-words" className="btn-ghost mt-4 text-sm">
          📚 নতুন শব্দ শিখুন: আজকের শব্দ →
        </Link>
      </PageHeader>
      {loading ? (
        <div className="card h-64 animate-pulse" aria-busy="true" />
      ) : user ? (
        <Review key={user.id} user={user} />
      ) : (
        <div className="card">
          <p className="text-lg font-semibold">রিভিশনের জন্য আগে প্রোফাইল খুলুন</p>
          <p className="mt-1 text-muted">আপনার কোন শব্দ কবে আবার দেখতে হবে, সেটা প্রোফাইলে সেভ থাকে।</p>
          <Link href="/" className="btn-primary mt-4">
            হোম পাতায় নাম দিয়ে শুরু করুন
          </Link>
        </div>
      )}
    </div>
  );
}
