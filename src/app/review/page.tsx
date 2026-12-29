"use client";

import Link from "next/link";
import { useLearner } from "@/components/LearnerProvider";
import { NeedProfile } from "@/components/NeedProfile";
import { PageHeader } from "@/components/PageHeader";
import { Review } from "@/components/Review";

export default function ReviewPage() {
  const { user, loading } = useLearner();
  return (
    <>
      <PageHeader
        path="/review"
        title="আজকের রিভিশন"
        intro={
          <>
            যে শব্দগুলো ভোলার সময় হয়ে এসেছে, আজ শুধু সেগুলো। রোজ এটুকু করলেই শব্দ মনে থাকে; যেটা পারবেন না, কাল আবার আসবে। নতুন শব্দ শিখতে{" "}
            <Link href="/daily-words" className="link">
              আজকের শব্দ
            </Link>
            ।
          </>
        }
      />
      {loading ? <div className="h-64 animate-pulse rounded-2xl bg-paper" aria-busy="true" /> : user ? <Review key={user.id} user={user} /> : <NeedProfile why="কোন শব্দ কবে আবার দেখতে হবে, সেটা আপনার নামে জমা থাকে।" />}
    </>
  );
}
