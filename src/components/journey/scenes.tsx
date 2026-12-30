import type { ReactNode } from "react";

// The seven places on the road from ABC to C1, one for each level. Every scene
// is 1000 wide and stands on y = 240; the road runs under all of them.

const INK = "#151936";
const LEAF = "#2f9a63";
const LEAF2 = "#57bb7f";
const LEAF3 = "#1f7a4d";
const BARK = "#8a5a3a";
const BRICK = "#cf5b42";
const CREAM = "#fff6e3";
const BLUE = "#2b3bb8";
const SUN = "#ffc93c";
const RED = "#e23d58";
const GLASS = "#bfe6f7";

function Tree({ x, s = 1, c = LEAF, c2 = LEAF2 }: { x: number; s?: number; c?: string; c2?: string }) {
  return (
    <g transform={`translate(${x} 240) scale(${s})`}>
      <path d="M-5 0 -3 -46H3L5 0Z" fill={BARK} />
      <g className="sway">
        <circle cx="-17" cy="-56" r="20" fill={c} />
        <circle cx="17" cy="-58" r="21" fill={c} />
        <circle cx="0" cy="-78" r="25" fill={c} />
        <circle cx="-8" cy="-84" r="11" fill={c2} />
        <circle cx="18" cy="-64" r="8" fill={c2} />
      </g>
    </g>
  );
}

function Palm({ x, s = 1 }: { x: number; s?: number }) {
  return (
    <g transform={`translate(${x} 240) scale(${s})`}>
      <path d="M-5 0C-2 -40 2 -80 12 -118L18 -117C11 -78 6 -40 6 0Z" fill={BARK} />
      <g className="sway" fill={LEAF}>
        <path d="M15 -118C-6 -136 -30 -130 -42 -110 -24 -118 -4 -118 15 -114Z" />
        <path d="M15 -118C38 -138 62 -130 72 -108 54 -118 34 -118 15 -114Z" />
        <path d="M15 -118C4 -146 -16 -154 -34 -146 -16 -142 0 -132 13 -115Z" fill={LEAF2} />
        <path d="M15 -118C26 -146 46 -154 64 -144 46 -142 30 -132 17 -115Z" fill={LEAF2} />
        <path d="M14 -118C-8 -114 -22 -98 -24 -80 -12 -98 2 -108 16 -114ZM16 -118C38 -114 52 -98 54 -78 42 -98 28 -108 14 -114Z" fill={LEAF3} />
      </g>
      <g fill="#c98a3c">
        <circle cx="10" cy="-111" r="5" />
        <circle cx="20" cy="-110" r="5" />
      </g>
    </g>
  );
}

const Bush = ({ x, c = LEAF }: { x: number; c?: string }) => <path d={`M${x - 30} 240c0-16 12-22 20-18 4-14 24-14 28 0 10-4 18 4 18 18z`} fill={c} />;

/** A striped awning, `w` wide. */
function Awning({ x, y, w, a, b = "#fff" }: { x: number; y: number; w: number; a: string; b?: string }) {
  const n = Math.round(w / 16);
  const step = w / n;
  return (
    <g>
      {Array.from({ length: n }, (_, i) => (
        <path key={i} d={`M${x + i * step} ${y}h${step}v18a${step / 2} 7 0 0 1 ${-step} 0z`} fill={i % 2 ? b : a} />
      ))}
    </g>
  );
}

function Windows({ x, y, cols, rows, w = 12, h = 14, gx = 8, gy = 10, fill = GLASS, lit }: { x: number; y: number; cols: number; rows: number; w?: number; h?: number; gx?: number; gy?: number; fill?: string; lit?: string }) {
  return (
    <g>
      {Array.from({ length: cols * rows }, (_, i) => {
        const c = i % cols;
        const r = (i - c) / cols;
        return <rect key={i} x={x + c * (w + gx)} y={y + r * (h + gy)} width={w} height={h} rx="1.500" fill={lit && (c * 3 + r * 5) % 4 === 0 ? lit : fill} />;
      })}
    </g>
  );
}

/** Starter: a village school in the morning. */
function Village() {
  return (
    <g>
      <Palm x={70} s={1.05} />
      <Bush x={140} c={LEAF3} />
      {/* The school */}
      <path d="M190 240V152H400V240Z" fill={CREAM} />
      <path d="M176 154 206 112H384L414 154Z" fill="#7f8db8" />
      <path d="M204 154 226 112M236 154 250 112M268 154 274 112M300 154V112M332 154 326 112M364 154 350 112M394 154 372 112" stroke="#6573a3" strokeWidth="2.500" />
      <path d="M208 172h34v36h-34zM348 172h34v36h-34z" fill={BLUE} />
      <path d="M225 172v36M365 172v36" stroke={CREAM} strokeWidth="2.500" />
      <path d="M262 240V178a4 4 0 0 1 4-4h58a4 4 0 0 1 4 4v62z" fill="#1f5b45" />
      <text x="295" y="204" textAnchor="middle" fontSize="21" fontWeight="700" fill="#fff" className="font-sans">
        ABC
      </text>
      <path d="M272 214h46M272 222h30" stroke="#fff" strokeWidth="2" opacity=".55" />
      <path d="M182 240h226" stroke="#e3cfa4" strokeWidth="7" />
      {/* The flag of the school yard */}
      <path d="M452 240V104" stroke={INK} strokeWidth="4" strokeLinecap="round" />
      <g className="flag-wave">
        <path d="M454 108C470 102 484 114 506 107V143C484 150 470 138 454 144Z" fill="#0b7a4b" />
        <circle cx="477" cy="125.500" r="10" fill={RED} />
      </g>
      <Tree x={545} s={1.15} />
      {/* A hut and its haystack */}
      <path d="M610 240V186H714V240Z" fill="#e6b77a" />
      <path d="M594 192 628 146H696L730 192Z" fill="#b98046" />
      <path d="M648 240v-36h26v36z" fill="#7b4c2b" />
      <path d="M736 240C734 204 748 184 764 184S794 204 792 240Z" fill={SUN} />
      <path d="M748 214c10 5 22 5 32 0M744 228c12 5 28 5 40 0" stroke="#d99a1c" strokeWidth="2.500" fill="none" />
      <Palm x={850} s={0.9} />
      <Bush x={920} />
      <Bush x={975} c={LEAF3} />
    </g>
  );
}

/** A1: the lane at home, with its tea stall. */
function Lane() {
  return (
    <g>
      <Tree x={50} />
      <path d="M100 240V122H226V240Z" fill="#f7a76c" />
      <path d="M92 122h142v-10H92z" fill={BRICK} />
      <Windows x={118} y={138} cols={3} rows={1} w={24} h={28} gx={10} />
      <path d="M118 240v-46h28v46z" fill={BLUE} />
      <path d="M160 196h52v26h-52z" fill={GLASS} />
      <path d="M96 176h134" stroke={CREAM} strokeWidth="4" />
      {/* Washing between the houses */}
      <path d="M226 132Q280 152 336 128" fill="none" stroke={INK} strokeWidth="1.800" />
      <g className="sway-top">
        <path d="M242 138h22v30h-22zM272 141h16v24h-16zM296 139h24v32h-24z" fill="#fff" />
        <path d="M242 138h22v30h-22z" fill={RED} />
        <path d="M296 139h24v32h-24z" fill="#5cc8f2" />
      </g>
      <path d="M336 240V96H452V240Z" fill={CREAM} />
      <path d="M328 96h132V86H328z" fill="#8a91b4" />
      <Windows x={352} y={112} cols={2} rows={2} w={32} h={28} gx={18} gy={16} />
      <path d="M352 122h32M402 122h32M352 166h32M402 166h32" stroke={BLUE} strokeWidth="2" />
      <path d="M382 240v-34h26v34z" fill={BRICK} />
      <Bush x={490} />
      {/* The tea stall */}
      <path d="M548 240V160M704 240V160" stroke={BARK} strokeWidth="6" />
      <path d="M548 198H704V240H548Z" fill="#2e9e7a" />
      <path d="M544 194h164v8H544z" fill={BARK} />
      <Awning x={534} y={144} w={184} a={RED} />
      <text x="626" y="226" textAnchor="middle" fontSize="20" fontWeight="700" fill="#fff" className="font-sans">
        চা
      </text>
      <path d="M576 194c-6 0-9-6-8-14h26c1 8-2 14-8 14zM594 182c8-1 10 6 2 8M573 180h16l-4-6h-8z" fill="#8a91b4" stroke="#8a91b4" strokeWidth="1.500" />
      <g className="steam" fill="none" stroke="#fff" strokeWidth="3" strokeLinecap="round">
        <path d="M578 168c-4-5 4-8 0-13" />
        <path d="M586 168c-4-5 4-8 0-13" />
      </g>
      <path d="M640 194v-10h9v10zM656 194v-10h9v10zM672 194v-10h9v10z" fill="#e08a2e" />
      <path d="M722 240v-20M768 240v-20M716 218h58" stroke={BARK} strokeWidth="5" strokeLinecap="round" />
      <Tree x={810} s={1.2} />
      <path d="M860 240V150H960V240Z" fill="#f4c9b0" />
      <path d="M850 152 910 112 970 152Z" fill={BRICK} />
      <path d="M876 168h24v26h-24zM920 168h24v26h-24z" fill={GLASS} />
      <path d="M898 240v-34h24v34z" fill="#1f7a4d" />
    </g>
  );
}

/** A2: market day. */
function Bazaar() {
  const shop = (x: number, wall: string, a: string, sign: string) => (
    <g key={x}>
      <path d={`M${x} 240V120h128v120z`} fill={wall} />
      <rect x={x + 12} y={128} width="104" height="24" rx="3" fill={INK} />
      <text x={x + 64} y={146} textAnchor="middle" fontSize="16" fontWeight="700" fill="#fff" className="font-sans">
        {sign}
      </text>
      <path d={`M${x + 14} 178h100v62H${x + 14}z`} fill="#5c2c3b" opacity=".85" />
      <Awning x={x - 4} y={158} w={136} a={a} />
    </g>
  );
  return (
    <g>
      <Tree x={36} s={0.9} />
      {shop(80, "#ffd9a0", "#17986a", "FRUIT")}
      {shop(218, "#cfe3ff", RED, "BOOKS")}
      {shop(356, "#ffe9ef", BLUE, "TAILOR")}
      {/* Crates of fruit */}
      <g>
        {[98, 134, 170].map((x, i) => (
          <g key={x}>
            <path d={`M${x} 240v-18h30v18z`} fill="#b97a43" />
            {[0, 1, 2].map((k) => (
              <circle key={k} cx={x + 6 + k * 9} cy={219} r="5.500" fill={["#ff9b1a", "#59b84a", "#e23d3d"][i]} />
            ))}
          </g>
        ))}
        <path d="M238 240v-12h36v12zM242 228v-9h30v9zM238 219v-8h34v8z" fill={SUN} />
        <path d="M242 228v-9h30v9z" fill="#17986a" />
        <path d="M300 240v-26h9v26zM311 240v-30h8v30zM321 240v-22h10v22z" fill="#5cc8f2" />
        <path d="M311 240v-30h8v30z" fill={RED} />
      </g>
      {/* Paper flags over the lane */}
      <path d="M484 118Q560 156 640 112" fill="none" stroke={INK} strokeWidth="1.500" />
      <g className="sway-top">
        {[0, 1, 2, 3, 4, 5].map((i) => {
          const y = [123, 129, 133, 133, 130, 123][i];
          return <path key={i} d={`M${498 + i * 22} ${y}h15l-7.500 15z`} fill={[RED, SUN, BLUE, "#17986a", "#ff9b54", RED][i]} />;
        })}
      </g>
      <path d="M484 240V112M640 240V106" stroke={BARK} strokeWidth="5" />
      {/* The bus */}
      <g transform="translate(676 0)">
        <rect x="0" y="146" width="196" height="80" rx="13" fill="#e23d58" />
        <path d="M0 194h196v14H0z" fill={SUN} />
        <Windows x={14} y={160} cols={4} rows={1} w={27} h={25} gx={7} />
        <path d="M154 160h28a6 6 0 0 1 6 6v26h-34z" fill={GLASS} />
        <circle cx="42" cy="226" r="15" fill={INK} />
        <circle cx="42" cy="226" r="6" fill="#c3c9de" />
        <circle cx="152" cy="226" r="15" fill={INK} />
        <circle cx="152" cy="226" r="6" fill="#c3c9de" />
        <rect x="186" y="208" width="10" height="7" rx="2" fill="#fff" />
        <path d="M22 146v-8h34v8zM66 146v-12h26v12zM100 146v-7h36v7z" fill="#b97a43" />
      </g>
      <Bush x={930} />
      <Tree x={975} s={1.05} />
    </g>
  );
}

/** B1−: over the river, on a bridge. */
function River() {
  return (
    <g>
      <path d="M40 206H960V300H40Z" fill="#6fb7ea" />
      <g className="waves-drift" stroke="#fff" strokeWidth="3" strokeLinecap="round" opacity=".75">
        {[90, 210, 330, 470, 590, 720, 850].map((x, i) => (
          <path key={x} d={`M${x} ${214 + (i % 3) * 8}q8 -5 16 0t16 0`} fill="none" />
        ))}
      </g>
      <path d="M0 240V206C20 196 50 198 84 240ZM1000 240V206C980 196 950 198 916 240Z" fill={LEAF} />
      {/* A sailing boat */}
      <g className="bob">
        <path d="M212 206C232 222 300 222 326 200 314 206 226 210 212 206Z" fill="#7b4c2b" />
        <path d="M266 206V112" stroke={BARK} strokeWidth="4" />
        <path d="M270 116C316 128 322 168 304 194H270Z" fill={RED} />
        <path d="M262 124C238 140 230 172 236 194H262Z" fill="#fff" />
        <path d="M270 146C290 148 306 154 314 162" stroke="#fff" strokeWidth="3" fill="none" opacity=".6" />
      </g>
      {/* The launch */}
      <g className="bob late">
        <path d="M520 184H792L770 216H544Z" fill="#fff" />
        <path d="M526 194H785L780 202H532Z" fill={RED} />
        <path d="M548 184V154H764V184Z" fill={CREAM} />
        <path d="M566 154V128H738V154Z" fill="#fff" />
        <path d="M560 128h184v-7H560zM542 156h228v-6H542z" fill="#17986a" />
        <Windows x={562} y={161} cols={10} rows={1} w={12} h={14} gx={8} fill="#4a63c9" />
        <Windows x={580} y={134} cols={7} rows={1} w={14} h={12} gx={8} fill="#4a63c9" />
        <path d="M690 121V94h22v27z" fill={SUN} />
        <path d="M690 102h22v7h-22z" fill={INK} />
        <g className="steam" fill="#fff" opacity=".8">
          <circle cx="698" cy="82" r="7" />
          <circle cx="708" cy="70" r="9" />
        </g>
      </g>
      {/* The bridge */}
      <path d="M100 262h46v38h-46zM300 262h46v38h-46zM500 262h46v38h-46zM700 262h46v38h-46zM880 262h46v38h-46z" fill="#8a91b4" />
      <path d="M40 226H960M40 234H960" stroke="#fff" strokeWidth="3" />
      <path d={Array.from({ length: 24 }, (_, i) => `M${40 + i * 40} 222V240`).join("")} stroke="#fff" strokeWidth="4" strokeLinecap="round" />
    </g>
  );
}

/** B1: the campus, with its flame trees. */
function Campus() {
  return (
    <g>
      <Tree x={60} s={1.2} c="#e8483b" c2="#ff8a4a" />
      <path d="M130 240V126H460V240Z" fill={BRICK} />
      <path d="M122 126h346v-10H122z" fill={CREAM} />
      <Windows x={148} y={142} cols={3} rows={2} w={20} h={28} gx={14} gy={18} fill={CREAM} />
      <Windows x={352} y={142} cols={3} rows={2} w={20} h={28} gx={14} gy={18} fill={CREAM} />
      <path d="M248 240V104H342V240Z" fill={CREAM} />
      <path d="M236 108 295 70 354 108Z" fill="#fff" />
      <path d="M236 108 295 70 354 108Z" fill="none" stroke={BRICK} strokeWidth="4" strokeLinejoin="round" />
      <path d="M262 118v110M284 118v110M306 118v110M328 118v110" stroke="#e3cfa4" strokeWidth="9" />
      <path d="M284 240v-52a11 11 0 0 1 22 0v52z" fill={BLUE} />
      <path d="M240 232h110v8H240z" fill="#e3cfa4" />
      <circle cx="295" cy="92" r="8" fill={BLUE} />
      {/* The clock tower */}
      <path d="M520 240V82H578V240Z" fill={BRICK} />
      <path d="M512 84 549 40 586 84Z" fill="#3a4cc7" />
      <circle cx="549" cy="112" r="19" fill="#fff" stroke={CREAM} strokeWidth="4" />
      <path d="M549 112V100M549 112l9 5" stroke={INK} strokeWidth="2.800" strokeLinecap="round" />
      <Windows x={540} y={146} cols={1} rows={2} w={18} h={26} gy={14} fill={CREAM} />
      <Tree x={640} s={1.35} c="#e8483b" c2="#ff8a4a" />
      {/* A bench, and books left on it */}
      <path d="M700 240v-16M762 240v-16M692 222h78M692 206h78" stroke={BARK} strokeWidth="5" strokeLinecap="round" />
      <path d="M716 219h26v-6h-26z" fill={BLUE} />
      <path d="M719 213h22v-6h-22z" fill={SUN} />
      <path d="M806 240V154H944V240Z" fill="#dfe5ff" />
      <path d="M798 154h154v-9H798z" fill={BLUE} />
      <Windows x={822} y={168} cols={4} rows={1} w={20} h={34} gx={9} fill="#7f93ee" />
      <path d="M862 240v-26h26v26z" fill={INK} />
      <text x="875" y="140" textAnchor="middle" fontSize="15" fontWeight="700" fill={INK} className="font-sans">
        LIBRARY
      </text>
      <Bush x={975} />
    </g>
  );
}

/** B2: the city, with its metro. */
function City() {
  return (
    <g>
      <path d="M30 240V120H104V240Z" fill="#7f93ee" />
      <Windows x={42} y={132} cols={3} rows={4} w={11} h={13} lit={SUN} />
      <path d="M114 240V62H198V240Z" fill={BLUE} />
      <path d="M150 62V36h12v26z" fill={BLUE} />
      <Windows x={126} y={76} cols={3} rows={6} w={14} h={14} gx={9} lit={SUN} />
      <path d="M212 240V104H306V240Z" fill="#fff" />
      <Windows x={224} y={118} cols={4} rows={4} w={12} h={14} fill="#5cc8f2" />
      <path d="M322 240V44L384 74V240Z" fill="#17a2a2" />
      <Windows x={334} y={86} cols={2} rows={6} w={15} h={13} gx={9} lit={SUN} />
      <path d="M400 240V126H492V240Z" fill="#f7a76c" />
      <Windows x={413} y={140} cols={3} rows={3} w={16} h={16} gx={9} fill={CREAM} />
      <path d="M516 240V80H592V240Z" fill="#7f93ee" />
      <path d="M510 80h88v-9h-88z" fill={INK} />
      <Windows x={528} y={94} cols={3} rows={5} w={12} h={14} lit={SUN} />
      <path d="M612 240V52H702V240Z" fill="#253092" />
      <Windows x={626} y={68} cols={3} rows={6} w={14} h={14} gx={10} lit={SUN} />
      <path d="M720 240V112H800V240Z" fill="#fff" />
      <Windows x={732} y={126} cols={3} rows={4} w={12} h={13} fill="#5cc8f2" />
      <path d="M818 240V74H892V240Z" fill="#17a2a2" />
      <Windows x={830} y={90} cols={3} rows={5} w={11} h={14} lit={SUN} />
      <path d="M906 240V136H976V240Z" fill="#f7a76c" />
      <Windows x={918} y={150} cols={2} rows={3} w={16} h={14} gx={14} fill={CREAM} />
      {/* The metro on its bridge */}
      <g className="train">
        <path d="M220 170h206c22 0 34 14 40 32H220z" fill="#fff" />
        <path d="M220 192h243l4 10H220z" fill="#17986a" />
        <path d="M230 176h40v13h-40zM280 176h40v13h-40zM330 176h40v13h-40zM380 176h34v13h-34z" fill={INK} />
        <path d="M424 176c14 0 22 6 28 15h-28z" fill="#5cc8f2" />
        <path d="M274 170v32M324 170v32M374 170v32" stroke="#c3c9de" strokeWidth="2" />
      </g>
      <path d="M0 202H1000V213H0Z" fill="#8a91b4" />
      <path d="M90 213h20v27H90zM290 213h20v27h-20zM490 213h20v27h-20zM690 213h20v27h-20zM890 213h20v27h-20z" fill="#727aa3" />
    </g>
  );
}

/** C1: the tea hills, and the end of the road. */
function Hills() {
  return (
    <g>
      <path d="M0 240C80 150 190 110 300 128S500 190 600 150 820 70 1000 112V240Z" fill="#3fae76" />
      <path d="M0 240C120 190 210 170 330 186S560 226 700 194 900 160 1000 172V240Z" fill={LEAF} />
      <g fill="none" stroke={LEAF3} strokeWidth="6" strokeLinecap="round" strokeDasharray="1 13" opacity=".7">
        <path d="M130 206C200 186 290 186 360 202S560 236 640 220" />
        <path d="M90 224C180 204 300 202 390 220" />
        <path d="M720 208C800 186 900 178 990 188" />
        <path d="M690 226C790 204 900 198 990 206" />
      </g>
      <Tree x={210} s={0.8} c={LEAF3} />
      <Tree x={90} s={1.05} />
      {/* The gate at the end */}
      <path d="M560 240V108h22v132zM718 240V108h22v132z" fill={CREAM} />
      <path d="M542 110C570 74 730 74 758 110V130H542Z" fill={BLUE} />
      <text x="650" y="120" textAnchor="middle" fontSize="27" fontWeight="700" fill="#fff" className="font-sans">
        C1
      </text>
      <path d="M650 84V56" stroke={INK} strokeWidth="3.500" />
      <path className="flag-wave" d="M652 57h34l-8 9 8 9h-34z" fill={SUN} />
      <g fill={SUN}>
        <circle cx="571" cy="150" r="5" />
        <circle cx="571" cy="176" r="5" />
        <circle cx="729" cy="150" r="5" />
        <circle cx="729" cy="176" r="5" />
      </g>
      <Tree x={840} s={1.1} c={LEAF3} />
      <Bush x={910} />
    </g>
  );
}

export const SCENES: ((props: object) => ReactNode)[] = [Village, Lane, Bazaar, River, Campus, City, Hills];
