import type { Metadata } from "next";

export const metadata: Metadata = { title: "ভুলের খাতা" };

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
