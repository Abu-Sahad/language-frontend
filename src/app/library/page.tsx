import { redirect } from "next/navigation";

// The old "লাইব্রেরি" hub: its lessons now live on each skill's page.
export default function LibraryPage() {
  redirect("/skill");
}
