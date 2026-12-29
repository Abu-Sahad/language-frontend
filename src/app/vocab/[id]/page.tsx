import { notFound, redirect } from "next/navigation";
import { lessonPage } from "@/lib/outline";

/** A pack of words has its page in its chapter: this is its old address. */
export default async function OldAddress({ params }: PageProps<"/vocab/[id]">) {
  const { id } = await params;
  const lesson = await lessonPage("words", id);
  if (!lesson) notFound();
  redirect(lesson.href);
}
