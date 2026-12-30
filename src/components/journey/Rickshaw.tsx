/** Wheel with spokes; turns when something around it has the class `rides`. */
function Wheel({ x, r = 20 }: { x: number; r?: number }) {
  return (
    <g transform={`translate(${x} ${-r})`}>
      <g className="wheel">
        <circle r={r - 1.5} fill="none" stroke="#151936" strokeWidth="3.4" />
        <path d={`M0 ${-r + 2}V${r - 2}M${-r + 2} 0H${r - 2}M${-r * 0.65} ${-r * 0.65}L${r * 0.65} ${r * 0.65}M${-r * 0.65} ${r * 0.65}L${r * 0.65} ${-r * 0.65}`} stroke="#8a91b4" strokeWidth="1.2" />
        <circle r="3.2" fill="#ffc93c" stroke="#151936" strokeWidth="1.4" />
      </g>
    </g>
  );
}

/**
 * The rickshaw that carries the learner from ABC to C1. Drawn with its wheels
 * on y = 0, facing right, about 170 wide and 118 tall.
 */
export function RickshawArt() {
  return (
    <g className="rickshaw">
      <ellipse cx="-4" cy="1" rx="88" ry="4.5" fill="#151936" opacity=".16" />
      <g className="rickshaw-body" strokeLinecap="round" strokeLinejoin="round">
        {/* The frame, from the axle to the fork */}
        <path d="M-46 -22H14L42 -58M14 -22 10 -60M42 -58 60 -20M-20 -36 10 -52" fill="none" stroke="#2b3bb8" strokeWidth="4" />
        {/* The hood */}
        <path d="M-82 -46C-96 -92 -74 -118 -42 -117 -24 -116 -14 -108 -10 -99L-30 -90C-44 -84 -52 -72 -54 -46Z" fill="#e23d58" />
        <path d="M-82 -46C-90 -74 -78 -104 -46 -113M-68 -46C-74 -72 -62 -98 -28 -109" fill="none" stroke="#ffc93c" strokeWidth="2.6" />
        <path d="M-10 -99c-3 4-7 5-10 9-3 0-7 0-10 0" fill="none" stroke="#ffc93c" strokeWidth="3.4" />
        {/* The learner, reading */}
        <path d="M-52 -46C-52 -64 -46 -74 -36 -74S-22 -66 -20 -50L-8 -46V-40H-52Z" fill="#17986a" />
        <circle cx="-34" cy="-84" r="9" fill="#a9673f" />
        <path d="M-43.500 -83C-46 -95 -33 -98 -26 -91 -30 -89 -36 -89 -38 -86 -39 -80 -41 -78 -43.500 -83Z" fill="#151936" />
        <path d="M-32 -66 -18 -61" stroke="#a9673f" strokeWidth="5" />
        <path d="M-20 -71 -9 -67V-55L-20 -59ZM-9 -67 1 -72V-60L-9 -55Z" fill="#fff" stroke="#151936" strokeWidth="1.5" />
        {/* The seat and its painted back */}
        <path d="M-84 -48H-6C-4 -36 -10 -27 -20 -25H-66C-78 -28 -84 -38 -84 -48Z" fill="#2b3bb8" />
        <path d="M-84 -48H-6" stroke="#ffc93c" strokeWidth="4" />
        <g fill="#ffc93c">
          <circle cx="-58" cy="-36" r="3" />
          <circle cx="-34" cy="-36" r="3" />
        </g>
        <g fill="#ff8093">
          <circle cx="-46" cy="-40" r="2.8" />
          <circle cx="-46" cy="-32" r="2.8" />
          <circle cx="-50" cy="-36" r="2.8" />
          <circle cx="-42" cy="-36" r="2.8" />
        </g>
        <circle cx="-46" cy="-36" r="2.200" fill="#fff" />
        {/* The one who pedals */}
        <path d="M2 -61H19" stroke="#151936" strokeWidth="5" />
        <path className="leg" d="M12 -64 31 -51 22 -26" fill="none" stroke="#8a4f2d" strokeWidth="6" />
        <path d="M4 -62C8 -56 20 -53 30 -48L33 -57 20 -68H6Z" fill="#5b7bd8" />
        <path d="M5 -62C5 -78 14 -91 24 -93 31 -92 32 -84 27 -76L20 -61Z" fill="#fff3dc" />
        <path d="M24 -87 33 -72 46 -68" fill="none" stroke="#8a4f2d" strokeWidth="5" />
        <circle cx="31" cy="-102" r="8.500" fill="#8a4f2d" />
        <path d="M22.500 -101C21 -113 35 -116 40 -106 33 -108 28 -106 26 -99Z" fill="#151936" />
        <path d="M22 -105 40 -107" stroke="#e23d58" strokeWidth="3.4" />
        {/* Handlebar and bell */}
        <path d="M41 -60 43 -69H51" fill="none" stroke="#151936" strokeWidth="3.4" />
        <circle cx="43" cy="-72" r="3" fill="#ffc93c" />
        <circle cx="14" cy="-22" r="5" fill="#ffc93c" stroke="#151936" strokeWidth="1.6" />
      </g>
      <Wheel x={-46} />
      <Wheel x={60} />
    </g>
  );
}

/** The rickshaw alone, for a line of progress. */
export function MiniRickshaw({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="-94 -120 180 128" className={className} aria-hidden>
      <RickshawArt />
    </svg>
  );
}
