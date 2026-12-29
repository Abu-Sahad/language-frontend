import { notFound, redirect } from "next/navigation";
import { lessonPage } from "@/lib/outline";

/** A listening piece has its page in its chapter: this is its old address. */
export default async function OldAddress({ params }: PageProps<"/listening/[id]">) {
  const { id } = await params;
  const lesson = await lessonPage("listening", id);
  if (!lesson) notFound();
  redirect(lesson.href);
}
