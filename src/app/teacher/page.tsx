import type { Metadata } from "next";
import { Suspense } from "react";
import { PageSkeleton } from "@/components/PageSkeleton";
import { TeacherClass } from "@/components/TeacherClass";

export const metadata: Metadata = { title: "শিক্ষকের ক্লাস: বাংলায় বুঝে মুখে শিখুন" };

export default function TeacherPage() {
  return (
    <Suspense fallback={<PageSkeleton blocks={3} />}>
      <TeacherClass />
    </Suspense>
  );
}
