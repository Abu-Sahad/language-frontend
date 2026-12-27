import type { Metadata, Viewport } from "next";
import { Noto_Sans_Bengali } from "next/font/google";
import { GoalWatcher } from "@/components/GoalWatcher";
import { GuestBanner } from "@/components/GuestBanner";
import { LearnerProvider } from "@/components/LearnerProvider";
import Link from "next/link";
import { MobileTabBar } from "@/components/MobileTabBar";
import { Logo, Nav, Sidebar } from "@/components/Nav";
import { SectionBar } from "@/components/SectionBar";
import { SessionBar } from "@/components/Session";
import { PwaSetup } from "@/components/Reminders";
import { TEXT_SIZE_SCRIPT } from "@/components/TextSize";
import { COURSE, SKILLS } from "@/lib/siteMap";
import "./globals.css";

// One typeface for Bangla and English alike.
const noto = Noto_Sans_Bengali({
  variable: "--font-noto",
  subsets: ["bengali", "latin"],
  weight: ["400", "500", "600", "700", "800"],
});

export const metadata: Metadata = {
  title: {
    default: "English45 — শূন্য থেকে আত্মবিশ্বাসী ইংরেজি, বাংলায়",
    template: "%s · English45",
  },
  description:
    "চাকরিজীবী beginner-দের জন্য ইংরেজি কোর্স: রোজ এক ঘণ্টায় একটা Day — ১০টা শব্দ, ১টা grammar, বলা ও শোনা। ৪৫ দিনে A1 থেকে B1−, তারপর C1 পর্যন্ত।",
};

export const viewport: Viewport = {
  themeColor: "#2563eb",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="bn" className={`${noto.variable} h-full antialiased`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: TEXT_SIZE_SCRIPT }} />
      </head>
      <body className="flex min-h-full flex-col font-sans lg:pl-64">
        <LearnerProvider>
          <Sidebar />
          <Nav />
          <SectionBar />
          <GuestBanner />
          <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 pb-24 sm:py-8 md:pb-10 lg:px-8">{children}</main>
          <MobileTabBar />
          <GoalWatcher />
          <SessionBar />
          <PwaSetup />
          <footer className="mt-12 border-t border-line bg-white pb-16 md:pb-0 print:hidden">
            <div className="mx-auto grid max-w-6xl gap-8 px-4 py-10 text-sm sm:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr_1fr] lg:px-8">
              <div>
                <Logo />
                <p className="bn mt-3 max-w-xs text-muted">রোজ এক ঘণ্টা, একটা করে Day। একদম শুরু থেকে, বাংলায় বুঝিয়ে — সম্পূর্ণ ফ্রি।</p>
              </div>
              <nav aria-label="কোর্স পথ" className="grid content-start gap-2">
                <Link href="/levels" className="mb-1 font-bold text-ink hover:text-brand">
                  🗺️ কোর্স পথ
                </Link>
                {COURSE.filter((l) => l.href !== "/levels").map((l) => (
                  <Link key={l.href} href={l.href} className="text-muted hover:text-brand">
                    {l.title}
                  </Link>
                ))}
              </nav>
              <nav aria-label="দক্ষতা" className="grid content-start gap-2">
                <Link href="/skill" className="mb-1 font-bold text-ink hover:text-brand">
                  🧩 দক্ষতা
                </Link>
                {SKILLS.map((s) => (
                  <Link key={s.id} href={s.href} className="text-muted hover:text-brand">
                    {s.icon} {s.label}
                  </Link>
                ))}
              </nav>
              <nav aria-label="সাহায্য" className="grid content-start gap-2">
                <span className="mb-1 font-bold text-ink">🙋 সাহায্য</span>
                <Link href="/guide" className="text-muted hover:text-brand">
                  সাইট কীভাবে ব্যবহার করবেন
                </Link>
                <Link href="/session" className="text-muted hover:text-brand">
                  আজকের সেশন
                </Link>
                <Link href="/dashboard" className="text-muted hover:text-brand">
                  আমার অগ্রগতি
                </Link>
                <Link href="/learn#faq" className="text-muted hover:text-brand">
                  প্রশ্ন ও উত্তর
                </Link>
              </nav>
            </div>
            <div className="border-t border-line">
              <p className="bn mx-auto max-w-6xl px-4 py-4 text-xs text-muted lg:px-8">English45 · ভুল করুন, জোরে বলুন, রোজ ফিরে আসুন।</p>
            </div>
          </footer>
        </LearnerProvider>
      </body>
    </html>
  );
}
