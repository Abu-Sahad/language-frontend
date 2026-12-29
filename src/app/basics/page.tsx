import { redirect } from "next/navigation";

// Letters, sounds, numbers and the first words are the first chapters of the course.
export default function BasicsPage() {
  redirect("/chapter/1");
}
