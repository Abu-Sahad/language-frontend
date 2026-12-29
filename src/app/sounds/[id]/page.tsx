import { notFound, redirect } from "next/navigation";
import { lessonPage } from "@/lib/outline";

/** A pronunciation lesson has its page in its chapter: this is its old address. */
export default async function OldAddress({ params }: PageProps<"/sounds/[id]">) {
  const { id } = await params;
  const lesson = await lessonPage("sounds", id);
  if (!lesson) notFound();
  redirect(lesson.href);
}
