import type { Metadata } from "next";
import { Suspense } from "react";
import { DailyWords } from "@/components/DailyWords";
import { PageSkeleton } from "@/components/PageSkeleton";

export const metadata: Metadata = { title: "দৈনিক শব্দের কাজ — কোন দিন কয়টা শব্দ শিখলেন" };

export default function DailyWordsPage() {
  return (
    <Suspense fallback={<PageSkeleton blocks={3} />}>
      <DailyWords />
    </Suspense>
  );
}
