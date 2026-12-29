// A short burst of confetti over the page, for finishing a day, reaching the
// daily goal or fixing a mistake. Skipped for people who ask for less motion.

/** The page flags of the levels. */
const COLORS = ["#ffc93c", "#ff9b54", "#ff8093", "#d58cf0", "#93a5ff", "#5cc8f2", "#4fd6a8"];

/** Throws confetti from the given point (default: top middle of the screen). */
export function celebrate({ x, y, pieces = 90 }: { x?: number; y?: number; pieces?: number } = {}) {
  if (typeof window === "undefined") return;
  if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
  const layer = document.createElement("div");
  layer.setAttribute("aria-hidden", "true");
  layer.style.cssText = "position:fixed;inset:0;pointer-events:none;z-index:9999;overflow:hidden";
  document.body.appendChild(layer);

  const ox = x ?? window.innerWidth / 2;
  const oy = y ?? window.innerHeight * 0.25;
  let longest = 0;
  for (let i = 0; i < pieces; i++) {
    const el = document.createElement("span");
    const w = 6 + Math.random() * 6;
    const round = Math.random() < 0.3;
    el.style.cssText = `position:absolute;left:${ox}px;top:${oy}px;width:${w}px;height:${round ? w : w * 0.45}px;background:${
      COLORS[i % COLORS.length]
    };border-radius:${round ? "50%" : "2px"}`;
    layer.appendChild(el);
    const angle = Math.random() * Math.PI * 2;
    const speed = 120 + Math.random() * 260;
    const dx = Math.cos(angle) * speed;
    const dy = Math.sin(angle) * speed - 160;
    const fall = window.innerHeight * (0.5 + Math.random() * 0.5);
    const spin = (Math.random() - 0.5) * 1080;
    const duration = 1400 + Math.random() * 1100;
    longest = Math.max(longest, duration);
    el.animate(
      [
        { transform: "translate(-50%,-50%) rotate(0deg)", opacity: 1 },
        { transform: `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px)) rotate(${spin / 2}deg)`, opacity: 1, offset: 0.35 },
        { transform: `translate(calc(-50% + ${dx * 1.3}px), calc(-50% + ${dy + fall}px)) rotate(${spin}deg)`, opacity: 0 },
      ],
      { duration, easing: "cubic-bezier(.2,.7,.4,1)", fill: "forwards" }
    );
  }
  window.setTimeout(() => layer.remove(), longest + 100);
}

/** Celebrates something once per key and day (e.g. "goal" or "day-5"), so a reload doesn't repeat it. */
export function celebrateOnce(key: string, opts?: Parameters<typeof celebrate>[0]) {
  if (typeof window === "undefined") return false;
  const k = `english45.celebrated.${key}`;
  const today = new Date().toDateString();
  try {
    if (localStorage.getItem(k) === today) return false;
    localStorage.setItem(k, today);
  } catch {
    // Private mode: celebrate anyway.
  }
  celebrate(opts);
  return true;
}
