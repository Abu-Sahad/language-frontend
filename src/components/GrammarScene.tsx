"use client";

import { useLayoutEffect, useRef, useState } from "react";
import { bnNum } from "@/lib/bn";
import { grammarScenes, type MoveScene, type PlaceId, type PlaceScene, type Tile, type TimeScene } from "@/lib/grammarScenes";
import { Icon } from "./Icon";
import { SpeakButton } from "./SpeakButton";

const calm = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** The rule as a moving picture; topics without one show nothing. */
export function GrammarScene({ slug }: { slug: string }) {
  const [i, setI] = useState(0);
  const [run, setRun] = useState(0);
  const scenes = grammarScenes[slug];
  if (!scenes) return null;
  const count = scenes.items.length;
  const key = `${i}-${run}`;

  return (
    <section className="overflow-hidden rounded-xl border-[1.5px] border-edge bg-white" aria-label="ছবিতে বুঝুন">
      <div className="flex items-center justify-between gap-2 border-b-[1.5px] border-line px-4 py-1.5">
        <p className="font-bold">ছবিতে দেখুন</p>
        <button type="button" onClick={() => setRun(run + 1)} className="flex items-center gap-1.5 rounded-lg px-2 py-1 text-sm font-bold hover:bg-soft">
          <Icon name="repeat" className="size-4" />
          আবার চালান
        </button>
      </div>
      <div className="px-4 pt-4 pb-4">
        {scenes.kind === "time" ? <Timeline key={key} scene={scenes.items[i]} /> : scenes.kind === "move" ? <Moving key={key} scene={scenes.items[i]} /> : <Place key={key} scene={scenes.items[i]} />}
      </div>
      {count > 1 ? (
        <div className="flex flex-wrap gap-1.5 border-t-[1.5px] border-line px-4 py-2.5">
          {scenes.items.map((x, n) => (
            <button
              key={n}
              type="button"
              aria-pressed={n === i}
              onClick={() => setI(n)}
              className={`rounded-lg border-[1.5px] px-3 py-1 text-sm font-bold transition ${n === i ? "border-ink bg-ink text-white" : "border-line hover:border-ink"}`}
            >
              {"word" in x ? x.word : `উদাহরণ ${bnNum(n + 1)}`}
            </button>
          ))}
        </div>
      ) : null}
    </section>
  );
}

function Said({ en, bn }: { en: string; bn: string }) {
  return (
    <div className="mt-4 text-center">
      <p className="text-xl font-bold">
        {en}
        <SpeakButton text={en} className="align-middle" />
      </p>
      <p className="bn text-muted">{bn}</p>
    </div>
  );
}

// ---------- Time line ----------

function Timeline({ scene }: { scene: TimeScene }) {
  const x = (at: number) => 20 + at * 3.6;
  const Y = 78;
  return (
    <div>
      <svg viewBox="0 0 400 130" className="w-full" role="img" aria-label={`${scene.en} ${scene.noteBn}`}>
        <line x1="10" y1={Y} x2="384" y2={Y} pathLength={100} strokeDasharray="100" className="draw stroke-ink/25" strokeWidth="3" strokeLinecap="round" />
        <path d={`M382 ${Y - 6} l10 6 l-10 6 z`} className="fill-ink/25" />
        <line x1={x(50)} y1={Y - 34} x2={x(50)} y2={Y + 16} className="stroke-accent" strokeWidth="2" strokeDasharray="4 4" />
        <g fontSize="12" textAnchor="middle" className="font-semibold">
          <text x={x(6)} y={Y + 40} className="fill-muted">
            অতীত
          </text>
          <text x={x(50)} y={Y + 40} className="fill-accent">
            এখন
          </text>
          <text x={x(94)} y={Y + 40} className="fill-muted">
            ভবিষ্যৎ
          </text>
        </g>
        {scene.marks.map((m, i) => {
          const delay = { animationDelay: `${0.7 + i * 0.6}s` };
          const mid = m.to === undefined ? x(m.at) : (x(m.at) + x(m.to)) / 2;
          const inside = m.kind === "dot" && scene.marks.some((o) => o.kind === "span" && o.to !== undefined && m.at >= o.at && m.at <= o.to);
          // A label close to the one before it goes a line higher, so they never run into each other.
          const before = scene.marks[i - 1];
          const near = !!before?.label && Math.abs(mid - (before.to === undefined ? x(before.at) : (x(before.at) + x(before.to)) / 2)) < 75;
          const labelY = (m.kind === "dot" ? Y - 18 : Y - 24) - (near || inside ? 24 : 0);
          return (
            <g key={i}>
              {m.kind === "span" && m.to !== undefined ? (
                <line x1={x(m.at)} y1={Y} x2={x(m.to)} y2={Y} pathLength={100} strokeDasharray="100" style={delay} className={`draw stroke-brand ${m.soft ? "opacity-45" : ""}`} strokeWidth="14" strokeLinecap="round" />
              ) : m.kind === "arrow" && m.to !== undefined ? (
                <path d={`M${x(m.at)} ${Y - 8} Q${mid} ${Y - 34} ${x(m.to) - 3} ${Y - 9}`} pathLength={100} strokeDasharray="100" fill="none" style={delay} className="draw stroke-accent" strokeWidth="3" strokeLinecap="round" />
              ) : m.kind === "repeat" && m.to !== undefined ? (
                Array.from({ length: 7 }, (_, k) => (
                  <circle key={k} cx={x(m.at + ((m.to! - m.at) * k) / 6)} cy={Y} r="7" className="animate-fade fill-brand" style={{ animationDelay: `${0.7 + k * 0.18}s`, animationFillMode: "backwards" }} />
                ))
              ) : (
                <circle cx={x(m.at)} cy={Y} r="8" className={`animate-fade ${inside ? "fill-accent" : "fill-brand"} stroke-white ${m.soft ? "opacity-50" : ""}`} strokeWidth="2" style={{ ...delay, animationFillMode: "backwards" }} />
              )}
              <text x={mid} y={labelY} textAnchor="middle" fontSize="12" style={{ ...delay, animationFillMode: "backwards" }} className={`animate-fade font-bold ${m.kind === "arrow" || inside ? "fill-accent" : "fill-brand"}`}>
                {m.label}
              </text>
            </g>
          );
        })}
      </svg>
      <Said en={scene.en} bn={scene.bn} />
      <p className="mt-2 text-center">{scene.noteBn}</p>
    </div>
  );
}

// ---------- Words changing places ----------

const TILE: Record<NonNullable<Tile["tone"]>, string> = {
  subject: "bg-[#93a5ff]",
  verb: "bg-[#ff9b54]",
  helper: "bg-[#ffc93c]",
  new: "bg-[#4fd6a8]",
};

function Moving({ scene }: { scene: MoveScene }) {
  const [after, setAfter] = useState(false);
  const row = useRef<HTMLDivElement>(null);
  const places = useRef(new Map<string, DOMRect>());

  function change() {
    // Where every word stands now, so it can glide from there to its new place.
    places.current = new Map([...(row.current?.children ?? [])].map((el) => [(el as HTMLElement).dataset.id ?? "", el.getBoundingClientRect()]));
    setAfter(!after);
  }
  useLayoutEffect(() => {
    if (!places.current.size || calm()) return;
    for (const el of row.current?.children ?? []) {
      const was = places.current.get((el as HTMLElement).dataset.id ?? "");
      const now = el.getBoundingClientRect();
      el.animate(
        was
          ? [{ transform: `translate(${was.left - now.left}px, ${was.top - now.top}px)` }, { transform: `translate(${(was.left - now.left) / 2}px, ${(was.top - now.top) / 2 - 26}px)` }, { transform: "none" }]
          : [{ transform: "translateY(-30px) scale(.6)", opacity: 0 }, { transform: "none", opacity: 1 }],
        { duration: 900, easing: "cubic-bezier(.3,.8,.3,1)", delay: was ? 0 : 350, fill: "backwards" }
      );
    }
  }, [after]);

  const tiles = after ? scene.to : scene.from;
  return (
    <div className="text-center">
      <p className="bn text-sm font-semibold text-muted">{after ? scene.toBn : scene.fromBn}</p>
      <div ref={row} className="mt-3 flex min-h-28 flex-wrap items-center justify-center gap-2" aria-live="polite">
        {tiles.map((x) => (
          <span key={x.id} data-id={x.id} className={`rounded-lg border-[1.5px] border-edge px-3.5 pt-1.5 pb-2 text-lg font-bold ${x.tone ? TILE[x.tone] : "bg-white"}`}>
            {x.text}
          </span>
        ))}
      </div>
      <button type="button" onClick={change} className="btn-primary mt-3">
        {after ? "আগেরটা দেখুন" : "বদলে দিন"}
      </button>
      <p className={`mt-4 transition-opacity duration-500 ${after ? "" : "opacity-0"}`} aria-hidden={!after}>
        {scene.noteBn}
      </p>
    </div>
  );
}

// ---------- A ball and a box ----------

/** Where the ball stops, or its whole way; behind = drawn before the box. */
const BALL: Record<PlaceId, { path: [number, number][]; layer: "back" | "inside" | "front"; two?: boolean; road?: boolean }> = {
  in: { path: [[200, 20], [200, 118]], layer: "inside" },
  on: { path: [[200, 10], [200, 66]], layer: "front" },
  under: { path: [[60, 172], [200, 172]], layer: "front" },
  above: { path: [[60, 30], [200, 30]], layer: "front" },
  "next to": { path: [[380, 132], [272, 132]], layer: "front" },
  between: { path: [[200, 10], [200, 132]], layer: "front", two: true },
  behind: { path: [[60, 92], [228, 88]], layer: "back" },
  "in front of": { path: [[60, 140], [196, 140]], layer: "front" },
  into: { path: [[70, 40], [140, 10], [200, 60], [200, 118]], layer: "inside" },
  "out of": { path: [[200, 118], [200, 50], [270, 14], [330, 132]], layer: "inside" },
  through: { path: [[40, 112], [360, 112]], layer: "inside" },
  over: { path: [[60, 132], [130, 40], [200, 16], [270, 40], [340, 132]], layer: "front" },
  along: { path: [[30, 132], [370, 132]], layer: "front", road: true },
  towards: { path: [[30, 132], [120, 132]], layer: "front" },
};

function Place({ scene }: { scene: PlaceScene }) {
  const ball = useRef<SVGGElement>(null);
  const { path, layer, two, road } = BALL[scene.word];
  const end = path[path.length - 1];
  useLayoutEffect(() => {
    if (calm()) return;
    ball.current?.animate(
      path.map(([x, y]) => ({ transform: `translate(${x}px, ${y}px)` })),
      { duration: 1100 + path.length * 180, easing: "ease-in-out" }
    );
  }, [path]);

  const theBall = (
    <g ref={ball} style={{ transform: `translate(${end[0]}px, ${end[1]}px)` }}>
      <circle r="18" className="fill-accent" />
      <path d="M-13 -9 Q0 0 -13 9 M13 -9 Q0 0 13 9" fill="none" stroke="white" strokeWidth="2" opacity="0.7" />
    </g>
  );
  const boxes = road ? [] : two ? [90, 310] : [200];
  const back = (cx: number) => <path key={cx} d={`M${cx - 50} 84 h100 v66 h-100 z`} className="fill-[#c98d4a]" />;
  const front = (cx: number) => (
    <g key={cx}>
      <path d={`M${cx - 50} 84 h100 v66 h-100 z`} className="fill-[#e2ab68]" opacity={layer === "inside" ? 0.72 : 1} />
      <path d={`M${cx - 50} 84 h100`} stroke="#a86f30" strokeWidth="3" />
      <path d={`M${cx - 14} 84 h28 v18 h-28 z`} className="fill-[#f2d3a4]" />
    </g>
  );
  return (
    <div>
      <svg viewBox="0 0 400 196" className="mx-auto w-full max-w-lg" role="img" aria-label={scene.en}>
        <path d="M0 151 h400" className="stroke-line" strokeWidth="2" />
        {road ? <path d="M0 152 h400 v26 h-400 z M10 165 h30 m20 0 h30 m20 0 h30 m20 0 h30 m20 0 h30 m20 0 h30 m20 0 h30" className="fill-ink/60 stroke-white" strokeWidth="2" /> : null}
        {layer === "back" ? theBall : null}
        {boxes.map(back)}
        {layer === "inside" ? theBall : null}
        {boxes.map(front)}
        {layer === "front" ? theBall : null}
      </svg>
      <Said en={scene.en} bn={scene.bn} />
    </div>
  );
}
