import { redirect } from "next/navigation";

// The old "অনুশীলন" hub: its tools now live on each skill's page.
export default function PracticePage() {
  redirect("/skill");
}
