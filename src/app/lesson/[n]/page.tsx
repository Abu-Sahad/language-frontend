import { notFound, redirect } from "next/navigation";
import { lessonPage } from "@/lib/outline";

/** A full lesson (1–45) has its page in its chapter: this is its old address. */
export default async function OldAddress({ params }: PageProps<"/lesson/[n]">) {
  const { n } = await params;
  const lesson = await lessonPage("plan", n);
  if (!lesson) notFound();
  redirect(lesson.href);
}
