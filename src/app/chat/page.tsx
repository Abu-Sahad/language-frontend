import type { Metadata } from "next";
import { Suspense } from "react";
import { ChatBot } from "@/components/ChatBot";
import { PageSkeleton } from "@/components/PageSkeleton";

export const metadata: Metadata = { title: "চ্যাট: লিখে ইংরেজিতে কথা বলুন" };

export default function ChatPage() {
  return (
    <Suspense fallback={<PageSkeleton blocks={2} />}>
      <ChatBot />
    </Suspense>
  );
}
