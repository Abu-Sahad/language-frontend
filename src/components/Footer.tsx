import Link from "next/link";
import { COURSE, SKILLS } from "@/lib/siteMap";
import { Logo } from "./Logo";

export function Footer() {
  const link = "text-muted underline-offset-4 hover:text-ink hover:underline";
  return (
    <footer className="border-t-[1.5px] border-line bg-white pb-20 text-sm lg:pb-0 print:hidden">
      <div className="mx-auto grid max-w-6xl gap-8 px-4 py-9 sm:grid-cols-2 sm:px-6 lg:grid-cols-[1.5fr_1fr_1fr_1fr] lg:px-10">
        <div>
          <Logo />
          <p className="mt-3 max-w-xs text-muted">একটার পর একটা অধ্যায়, একদম শুরু থেকে C1 পর্যন্ত, বাংলায় বুঝিয়ে। পুরোটাই ফ্রি।</p>
        </div>
        <nav aria-label="কোর্স" className="grid content-start gap-1.5">
          <b className="mb-1 text-base">কোর্স</b>
          {COURSE.map((l) => (
            <Link key={l.href} href={l.href} className={link}>
              {l.title}
            </Link>
          ))}
        </nav>
        <nav aria-label="অনুশীলন" className="grid content-start gap-1.5">
          <b className="mb-1 text-base">অনুশীলন</b>
          {SKILLS.map((s) => (
            <Link key={s.id} href={s.href} className={link}>
              {s.label}
            </Link>
          ))}
        </nav>
        <nav aria-label="সাহায্য" className="grid content-start gap-1.5">
          <b className="mb-1 text-base">সাহায্য</b>
          <Link href="/guide" className={link}>
            সাইটটা কীভাবে ব্যবহার করবেন
          </Link>
          <Link href="/learn#faq" className={link}>
            প্রশ্ন ও উত্তর
          </Link>
          <Link href="/session" className={link}>
            আজকের সেশন
          </Link>
          <Link href="/dashboard" className={link}>
            আমার খাতা
          </Link>
        </nav>
      </div>
    </footer>
  );
}
