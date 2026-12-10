import type { Metadata } from "next";
import { Hind_Siliguri } from "next/font/google";
import { GoalWatcher } from "@/components/GoalWatcher";
import { GuestBanner } from "@/components/GuestBanner";
import { LearnerProvider } from "@/components/LearnerProvider";
import Link from "next/link";
import { MobileTabBar } from "@/components/MobileTabBar";
import { Logo, Nav } from "@/components/Nav";
import { SectionBar } from "@/components/SectionBar";
import { Suspense } from "react";
import { SessionBar } from "@/components/Session";
import { PwaSetup } from "@/components/Reminders";
import { TEXT_SIZE_SCRIPT } from "@/components/TextSize";
import { COURSE, LIBRARY, PRACTICE } from "@/lib/siteMap";
import "./globals.css";

const hind = Hind_Siliguri({
  variable: "--font-hind",
  subsets: ["bengali", "latin"],
  weight: ["400", "500", "600", "700"],
});

export const metadata: Metadata = {
  title: {
    default: "English45 — শূন্য থেকে আত্মবিশ্বাসী ইংরেজি, বাংলায়",
    template: "%s · English45",
  },
  description:
    "চাকরিজীবী beginner-দের জন্য ইংরেজি কোর্স: রোজ এক ঘণ্টায় একটা Day — ১০টা শব্দ, ১টা grammar, বলা ও শোনা। ৪৫ দিনে A1 থেকে B1−, তারপর C1 পর্যন্ত।",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="bn" className={`${hind.variable} h-full antialiased`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: TEXT_SIZE_SCRIPT }} />
      </head>
      <body className="flex min-h-full flex-col font-sans">
        <LearnerProvider>
          <Nav />
          <Suspense fallback={null}>
            <SectionBar />
          </Suspense>
          <GuestBanner />
          <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 pb-24 sm:py-10 md:pb-10">{children}</main>
          <MobileTabBar />
          <GoalWatcher />
          <SessionBar />
          <PwaSetup />
          <footer className="mt-12 bg-night pb-16 text-white/75 md:pb-0 print:hidden">
            <div className="mx-auto grid max-w-6xl gap-8 px-4 py-10 text-sm sm:grid-cols-2 lg:grid-cols-4">
              <div>
                <span className="text-white">
                  <Logo inverted />
                </span>
                <p className="bn mt-3">রোজ এক ঘণ্টা, একটা করে Day। একদম শুরু থেকে, বাংলায় বুঝিয়ে।</p>
                <Link href="/guide" className="mt-4 inline-flex rounded-full bg-white/10 px-4 py-2 font-semibold text-white hover:bg-white/20">
                  ❓ সাইট কীভাবে ব্যবহার করবেন
                </Link>
              </div>
              {[
                { href: "/levels", label: "🪜 কোর্স", links: COURSE.filter((l) => l.href !== "/levels") },
                { href: "/practice", label: "🎯 অনুশীলন", links: PRACTICE.flatMap((g) => g.links) },
                { href: "/library", label: "📚 লাইব্রেরি", links: LIBRARY.flatMap((g) => g.links) },
              ].map((col) => (
                <nav key={col.href} aria-label={col.label} className="grid content-start gap-1.5">
                  <Link href={col.href} className="mb-1 font-bold text-white hover:text-sun">
                    {col.label}
                  </Link>
                  {col.links.map((l) => (
                    <Link key={l.href} href={l.href} className="hover:text-white">
                      {l.title}
                    </Link>
                  ))}
                </nav>
              ))}
            </div>
          </footer>
        </LearnerProvider>
      </body>
    </html>
  );
}
