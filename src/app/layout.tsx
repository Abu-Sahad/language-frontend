import type { Metadata, Viewport } from "next";
import { Andika, Anek_Bangla, Atma } from "next/font/google";
import { connection } from "next/server";
import { ChapterRail, ChapterTabs } from "@/components/ChapterRail";
import { CourseProvider } from "@/components/CourseProvider";
import { Footer } from "@/components/Footer";
import { GoalWatcher } from "@/components/GoalWatcher";
import { GuestBanner } from "@/components/GuestBanner";
import { LearnerProvider } from "@/components/LearnerProvider";
import { Main } from "@/components/Main";
import { MobileTabBar } from "@/components/MobileTabBar";
import { Nav } from "@/components/Nav";
import { PwaSetup } from "@/components/Reminders";
import { SectionBar } from "@/components/SectionBar";
import { SessionBar } from "@/components/Session";
import { TEXT_SIZE_SCRIPT } from "@/components/TextSize";
import { LEARNER_SCRIPT } from "@/lib/learnerScript";
import { getOutline } from "@/lib/outline";
import "./globals.css";

// English in a typeface drawn for people learning to read; Bangla in one of the same width and weight,
// and its headings in one that looks painted by hand, like the signs on a street.
const andika = Andika({ variable: "--font-andika", subsets: ["latin"], weight: ["400", "700"] });
const anek = Anek_Bangla({ variable: "--font-anek", subsets: ["bengali"] });
const atma = Atma({ variable: "--font-atma", subsets: ["bengali"], weight: "700" });

export const metadata: Metadata = {
  title: {
    default: "English45: শূন্য থেকে C1 ইংরেজি, বাংলায়",
    template: "%s · English45",
  },
  description: "অধ্যায় ধরে শূন্য থেকে C1 ইংরেজি। প্রতিটা অধ্যায়ে নিয়ম, শব্দ, উচ্চারণ, শোনা, পড়া আর বলা, সব বাংলায় বোঝানো। ফ্রি।",
};

export const viewport: Viewport = {
  themeColor: "#ffffff",
};

export default async function RootLayout({ children }: LayoutProps<"/">) {
  await connection();
  // Without the server the pages still open: they say themselves what is wrong.
  const levels = await getOutline().catch(() => []);
  return (
    <html lang="bn" className={`${andika.variable} ${anek.variable} ${atma.variable} antialiased`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: TEXT_SIZE_SCRIPT }} />
        <script dangerouslySetInnerHTML={{ __html: LEARNER_SCRIPT }} />
      </head>
      <body className="font-sans">
        <LearnerProvider>
          <CourseProvider levels={levels}>
            <Nav />
            <div className="lg:grid lg:grid-cols-[18rem_minmax(0,1fr)]">
              <ChapterRail />
              <div className="flex min-h-[calc(100dvh-4.1rem)] min-w-0 flex-col">
                <GuestBanner />
                <ChapterTabs />
                <SectionBar />
                <Main>{children}</Main>
                <Footer />
              </div>
            </div>
            <MobileTabBar />
            <GoalWatcher />
            <SessionBar />
            <PwaSetup />
          </CourseProvider>
        </LearnerProvider>
      </body>
    </html>
  );
}
