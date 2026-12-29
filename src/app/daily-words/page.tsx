import type { Metadata } from "next";
import { Suspense } from "react";
import { DailyWords } from "@/components/DailyWords";
import { PageSkeleton } from "@/components/PageSkeleton";

export const metadata: Metadata = { title: "পাঠের শব্দ" };

export default function DailyWordsPage() {
  return (
    <Suspense fallback={<PageSkeleton blocks={3} />}>
      <DailyWords />
    </Suspense>
  );
}
