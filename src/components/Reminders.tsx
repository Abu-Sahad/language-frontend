"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { bnNum } from "@/lib/bn";
import { deletePush, getEngagement, getPushKey, getPushSubs, savePush, testPush } from "@/lib/api";
import type { StudyTime } from "@/lib/types";
import { useLearner } from "./LearnerProvider";

// The site as an app: a service worker for daily reminders (web push from our
// own server) and an "install" button where the browser offers one.

type InstallPrompt = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> };

let installEvent: InstallPrompt | null = null;
const listeners = new Set<() => void>();
const notify = () => listeners.forEach((l) => l());
const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};

/** In the layout: registers the service worker and keeps the browser's install offer. */
export function PwaSetup() {
  useEffect(() => {
    if ("serviceWorker" in navigator) void navigator.serviceWorker.register("/sw.js").catch(() => {});
    const onPrompt = (e: Event) => {
      e.preventDefault();
      installEvent = e as InstallPrompt;
      notify();
    };
    const onInstalled = () => {
      installEvent = null;
      notify();
    };
    window.addEventListener("beforeinstallprompt", onPrompt);
    window.addEventListener("appinstalled", onInstalled);
    return () => {
      window.removeEventListener("beforeinstallprompt", onPrompt);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);
  return null;
}

export function useInstall() {
  const canInstall = useSyncExternalStore(subscribe, () => installEvent !== null, () => false);
  const installed = useSyncExternalStore(
    subscribe,
    () => window.matchMedia?.("(display-mode: standalone)").matches ?? false,
    () => false
  );
  async function install() {
    if (!installEvent) return;
    await installEvent.prompt();
    await installEvent.userChoice.catch(() => null);
    installEvent = null;
    notify();
  }
  return { canInstall, installed, install };
}

const pushSupported = () => typeof window !== "undefined" && "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;
const noop = () => () => {};

function keyBytes(base64: string) {
  const s = (base64 + "=".repeat((4 - (base64.length % 4)) % 4)).replace(/-/g, "+").replace(/_/g, "/");
  const raw = atob(s);
  return Uint8Array.from(raw, (c) => c.charCodeAt(0));
}

const bnTime = (t: string) => {
  const [h, m] = t.split(":").map(Number);
  return new Date(2000, 0, 1, h, m).toLocaleTimeString("bn-BD", { hour: "numeric", minute: "2-digit" });
};

export function ReminderCard() {
  const { user } = useLearner();
  const supported = useSyncExternalStore(noop, pushSupported, () => false);
  const { canInstall, installed, install } = useInstall();
  const [time, setTime] = useState("20:00");
  const [current, setCurrent] = useState<{ endpoint: string; remindAt: string } | null>(null);
  const [checked, setChecked] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const [learned, setLearned] = useState<StudyTime | null>(null);

  // When this learner usually studies (learned from their activity), to suggest a reminder time.
  useEffect(() => {
    if (!user) return;
    let alive = true;
    getEngagement(user.id).then(
      (e) => alive && setLearned(e.studyTime),
      () => {}
    );
    return () => {
      alive = false;
    };
  }, [user]);

  // Is this browser already subscribed, and at what time?
  useEffect(() => {
    if (!user || !pushSupported()) return;
    let alive = true;
    (async () => {
      const reg = await navigator.serviceWorker.getRegistration();
      const sub = await reg?.pushManager.getSubscription();
      const { subs } = await getPushSubs(user.id);
      const mine = sub ? subs.find((s) => s.endpoint === sub.endpoint) : undefined;
      if (!alive) return;
      if (mine) {
        setCurrent(mine);
        setTime(mine.remindAt);
      }
      setChecked(true);
    })().catch(() => alive && setChecked(true));
    return () => {
      alive = false;
    };
  }, [user]);

  if (!user) return null;

  async function turnOn() {
    if (!user) return;
    setBusy(true);
    setMessage(null);
    try {
      const permission = await Notification.requestPermission();
      if (permission !== "granted") {
        setMessage({ ok: false, text: "নোটিফিকেশনের অনুমতি দেওয়া হয়নি। ব্রাউজারের ঠিকানা-বারের 🔒 থেকে Notifications → Allow করুন।" });
        return;
      }
      const reg = (await navigator.serviceWorker.getRegistration()) ?? (await navigator.serviceWorker.register("/sw.js"));
      await navigator.serviceWorker.ready;
      const { publicKey } = await getPushKey();
      const sub = (await reg.pushManager.getSubscription()) ?? (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: keyBytes(publicKey) }));
      await savePush(user.id, sub.toJSON(), time);
      setCurrent({ endpoint: sub.endpoint, remindAt: time });
      setMessage({ ok: true, text: `চালু হয়েছে! প্রতিদিন ${bnTime(time)}-এ, সেদিন পড়া না হলে, মনে করিয়ে দেব।` });
    } catch (e) {
      setMessage({ ok: false, text: `চালু করা গেল না: ${(e as Error).message}` });
    } finally {
      setBusy(false);
    }
  }

  async function turnOff() {
    if (!user || !current) return;
    setBusy(true);
    try {
      const reg = await navigator.serviceWorker.getRegistration();
      const sub = await reg?.pushManager.getSubscription();
      await sub?.unsubscribe();
      await deletePush(user.id, current.endpoint);
      setCurrent(null);
      setMessage({ ok: true, text: "রিমাইন্ডার বন্ধ করা হয়েছে।" });
    } catch (e) {
      setMessage({ ok: false, text: (e as Error).message });
    } finally {
      setBusy(false);
    }
  }

  async function test() {
    if (!user || !current) return;
    setBusy(true);
    try {
      await testPush(user.id, current.endpoint);
      setMessage({ ok: true, text: "পরীক্ষার নোটিফিকেশন পাঠানো হয়েছে, কয়েক সেকেন্ডে আসবে।" });
    } catch (e) {
      setMessage({ ok: false, text: (e as Error).message });
    } finally {
      setBusy(false);
    }
  }

  return (
    <section id="reminders" className="card scroll-mt-24 space-y-3">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="text-lg font-semibold">🔔 রোজ পড়ার রিমাইন্ডার</h2>
        {current ? <span className="chip bg-good-soft text-good">চালু · প্রতিদিন {bnTime(current.remindAt)}</span> : null}
      </div>
      <p className="bn text-sm text-muted">
        যে সময় বেছে নেবেন, সেদিন তখনো না পড়ে থাকলে একটা নোটিফিকেশন আসবে: streak, বাকি রিভিশন আর ভুলের খাতার কথা মনে করিয়ে। সাইট বন্ধ থাকলেও আসবে, শুধু ব্রাউজার আর এই কম্পিউটারের সার্ভার চালু থাকতে হবে।
      </p>

      {!supported ? (
        <p className="bn rounded-xl bg-warn-soft p-3 text-sm text-warn">
          এই ব্রাউজারে নোটিফিকেশন চলে না। Chrome, Edge বা Firefox ব্যবহার করুন (iPhone-এ আগে Safari থেকে &quot;Add to Home Screen&quot; করতে হয়)।
        </p>
      ) : (
        <div className="flex flex-wrap items-end gap-2">
          <label className="text-sm">
            কখন মনে করাব?
            <input
              type="time"
              value={time}
              onChange={(e) => setTime(e.target.value)}
              className="mt-1 block rounded-xl border border-line bg-white px-3 py-2"
              disabled={busy}
            />
          </label>
          <button type="button" className="btn-primary" onClick={() => void turnOn()} disabled={busy || !checked}>
            {current ? (current.remindAt === time ? "✓ চালু আছে" : "সময় বদলান") : "🔔 রিমাইন্ডার চালু করুন"}
          </button>
          {current ? (
            <>
              <button type="button" className="btn-ghost" onClick={() => void test()} disabled={busy}>
                পরীক্ষা করে দেখুন
              </button>
              <button type="button" className="btn-ghost text-muted" onClick={() => void turnOff()} disabled={busy}>
                বন্ধ করুন
              </button>
            </>
          ) : null}
        </div>
      )}
      {supported && learned?.suggested && learned.typical && learned.sure !== "low" && time !== learned.suggested ? (
        <div className="flex flex-wrap items-center gap-3 rounded-xl bg-violet-soft p-3">
          <p className="bn min-w-0 flex-1 text-sm">
            🧠 গত কয়েক সপ্তাহে আপনি সাধারণত {bnTime(learned.typical)}-এর দিকে পড়া শুরু করেন ({bnNum(learned.share ?? 0)}% দিন)। তার একটু আগে, {bnTime(learned.suggested)}-এ মনে করালে সবচেয়ে কাজে দেবে।
          </p>
          <button type="button" className="btn-ghost text-sm" onClick={() => setTime(learned.suggested!)} disabled={busy}>
            এই সময় বেছে নিন
          </button>
        </div>
      ) : null}
      {message ? <p className={`bn text-sm ${message.ok ? "text-good" : "text-bad"}`}>{message.text}</p> : null}

      {installed ? (
        <p className="bn text-sm text-good">📲 অ্যাপ হিসেবে চলছে।</p>
      ) : canInstall ? (
        <div className="flex flex-wrap items-center gap-3 rounded-xl bg-brand-soft p-3">
          <p className="bn min-w-0 flex-1 text-sm">হোম স্ক্রিনে আইকন রাখুন: এক চাপে খুলবে, অ্যাপের মতো পুরো স্ক্রিনে।</p>
          <button type="button" className="btn-primary" onClick={() => void install()}>
            📲 অ্যাপ হিসেবে ইনস্টল
          </button>
        </div>
      ) : (
        <p className="bn text-xs text-muted">ফোনে অ্যাপের মতো রাখতে: ব্রাউজারের মেনু (⋮) থেকে &quot;Install app&quot; বা &quot;Add to Home screen&quot;।</p>
      )}
    </section>
  );
}
