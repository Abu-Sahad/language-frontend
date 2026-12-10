import type { Metadata } from "next";
import { Suspense } from "react";
import { PageSkeleton } from "@/components/PageSkeleton";
import { SpeakingPartner } from "@/components/SpeakingPartner";

export const metadata: Metadata = { title: "AI স্পিকিং পার্টনার — রোজ ইংরেজিতে কথা বলুন" };

export default function PartnerPage() {
  return (
    <Suspense fallback={<PageSkeleton blocks={3} />}>
      <SpeakingPartner />
    </Suspense>
  );
}
