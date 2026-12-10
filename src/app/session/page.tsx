import type { Metadata } from "next";
import { SessionPage } from "@/components/Session";

export const metadata: Metadata = { title: "আজকের সেশন" };

export default function Page() {
  return <SessionPage />;
}
