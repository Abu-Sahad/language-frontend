import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { SoundDrill } from "@/components/SoundDrill";
import { SpeakButton } from "@/components/SpeakButton";
import { SpeechCheck } from "@/components/SpeechCheck";
import { ApiError, getSound } from "@/lib/api";
import type { SoundLesson } from "@/lib/types";
import { PageHeader } from "@/components/PageHeader";

async function load(id: string): Promise<SoundLesson> {
  try {
    return await getSound(id);
  } catch (e) {
    if (e instanceof ApiError && e.status === 404) notFound();
    throw e;
  }
}

export async function generateMetadata({ params }: PageProps<"/sounds/[id]">): Promise<Metadata> {
  const s = await load((await params).id);
  return { title: `${s.title} — উচ্চারণ` };
}

export default async function SoundPage({ params }: PageProps<"/sounds/[id]">) {
  const s = await load((await params).id);

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <PageHeader
        path="/sounds"
        parent={{ href: "/sounds", label: "উচ্চারণ" }}
        icon={s.icon}
        title={s.title}
        sub={<>{s.titleBn} · লেভেল {s.level}</>}
      />

      <section className="card">
        <h2 className="text-xl font-semibold">👄 কীভাবে বলবেন</h2>
        <ol className="bn mt-3 list-decimal space-y-2 pl-5">
          {s.howBn.map((h) => (
            <li key={h}>{h}</li>
          ))}
        </ol>
      </section>

      {s.pairs?.length ? (
        <section className="card">
          <h2 className="text-xl font-semibold">👂 জোড়া শব্দ শুনুন</h2>
          <p className="bn mt-1 text-sm text-muted">প্রতিটা জোড়া পরপর শুনুন, তারপর নিজে জোরে বলুন। শুধু একটা ধ্বনির জন্য অর্থ বদলে যায়।</p>
          <ul className="mt-3 divide-y divide-line">
            {s.pairs.map(([a, aBn, b, bBn]) => (
              <li key={a} className="grid grid-cols-2 gap-3 py-2">
                {[
                  [a, aBn],
                  [b, bBn],
                ].map(([en, bn]) => (
                  <span key={en} className="flex items-center gap-1">
                    <SpeakButton text={en} />
                    <span>
                      <span className="block text-lg font-semibold">{en}</span>
                      <span className="bn text-sm text-muted">{bn}</span>
                    </span>
                  </span>
                ))}
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <SoundDrill key={s.id} lesson={s} />

      <section className="space-y-3">
        <h2 className="text-xl font-semibold">🎙️ এবার নিজে বলুন</h2>
        <SpeechCheck sentences={s.practice.map(([en, bn]) => ({ en, bn }))} />
      </section>

      <nav className="flex justify-between gap-3" aria-label="অন্য পাঠ">
        {s.prev ? (
          <Link href={`/sounds/${s.prev.id}`} className="btn-ghost">
            ← {s.prev.title}
          </Link>
        ) : (
          <span />
        )}
        {s.next ? (
          <Link href={`/sounds/${s.next.id}`} className="btn-primary">
            {s.next.title} →
          </Link>
        ) : (
          <Link href="/levels" className="btn-primary">
            লেভেল রোডম্যাপ →
          </Link>
        )}
      </nav>
    </div>
  );
}
