import type { ReactNode } from "react";
import type { View } from "../engine/types";

export const num = (v: View, k: string, fallback = 0) => (typeof v[k] === "number" ? (v[k] as number) : fallback);
export const flag = (v: View, k: string) => v[k] === true;
export const str = (v: View, k: string, fallback = "") => (typeof v[k] === "string" ? (v[k] as string) : fallback);

export const LIGHT_COLORS: Record<string, string> = {
  red: "#ff3b30",
  green: "#34e36b",
  yellow: "#ffd22e",
  blue: "#3b82ff",
  white: "#f4f8ff",
};

/** Linear blend of two #rrggbb colours. */
export function mix(a: string, b: string, t: number): string {
  const p = (c: string, i: number) => parseInt(c.slice(i, i + 2), 16);
  const k = t < 0 ? 0 : t > 1 ? 1 : t;
  return `rgb(${[1, 3, 5].map((i) => Math.round(p(a, i) + (p(b, i) - p(a, i)) * k)).join(",")})`;
}

const G = ({ id, stops, x2 = 0, y2 = 1 }: { id: string; stops: [number, string, number?][]; x2?: number; y2?: number }) => (
  <linearGradient id={id} x1="0" y1="0" x2={x2} y2={y2}>
    {stops.map(([o, c, a]) => (
      <stop key={o} offset={o} stopColor={c} stopOpacity={a ?? 1} />
    ))}
  </linearGradient>
);

const R = ({ id, stops, cx = 0.5, cy = 0.5, r = 0.5 }: { id: string; stops: [number, string, number?][]; cx?: number; cy?: number; r?: number }) => (
  <radialGradient id={id} cx={cx} cy={cy} r={r}>
    {stops.map(([o, c, a]) => (
      <stop key={o} offset={o} stopColor={c} stopOpacity={a ?? 1} />
    ))}
  </radialGradient>
);

/** Materials shared by every part, the palette thumbnails and the bench. */
export function LabDefs() {
  return (
    <defs>
      <G id="lab-white" stops={[[0, "#ffffff"], [0.5, "#eef1f5"], [1, "#cfd5de"]]} />
      <G id="lab-whiteSide" x2={1} y2={0} stops={[[0, "#f8fafc"], [1, "#d5dbe4"]]} />
      <G id="lab-black" stops={[[0, "#4a4f5a"], [0.12, "#2b2f38"], [1, "#15171d"]]} />
      <G id="lab-steel" stops={[[0, "#f1f4f8"], [0.35, "#b9c0ca"], [0.6, "#dfe4ea"], [1, "#858d99"]]} />
      <G id="lab-steelH" x2={1} y2={0} stops={[[0, "#7c8491"], [0.3, "#eef1f5"], [0.55, "#aab2bd"], [0.8, "#e2e7ed"], [1, "#6f7783"]]} />
      <G id="lab-brass" x2={1} y2={0} stops={[[0, "#8a6a24"], [0.3, "#f6dd8f"], [0.6, "#c79a3b"], [1, "#7a5a1c"]]} />
      <G id="lab-copper" stops={[[0, "#f0a973"], [0.5, "#c46a33"], [1, "#7c3d17"]]} />
      <G id="lab-pcbGreen" stops={[[0, "#1f8a55"], [1, "#0d5a35"]]} />
      <G id="lab-pcbBlue" stops={[[0, "#2463b8"], [1, "#123a78"]]} />
      <G id="lab-pcbBlack" stops={[[0, "#2c323c"], [1, "#12151b"]]} />
      <G id="lab-ceramic" x2={1} y2={0} stops={[[0, "#c9c4b8"], [0.3, "#fdfbf5"], [0.7, "#e9e4d8"], [1, "#a8a294"]]} />
      <G id="lab-yellow" stops={[[0, "#ffd84d"], [1, "#d99a06"]]} />
      <G id="lab-lcd" stops={[[0, "#b9c9a8"], [1, "#9db08b"]]} />
      <G id="lab-sky" stops={[[0, "#58b7f5"], [0.7, "#c8ebff"], [1, "#fff4d6"]]} />
      <G id="lab-cloth" x2={1} y2={0} stops={[[0, "#cfc6b4"], [0.5, "#f1eadb"], [1, "#c4bba8"]]} />
      <G id="lab-wood" x2={1} y2={0} stops={[[0, "#8a5a33"], [0.4, "#b37a48"], [1, "#7d4f2a"]]} />
      <G id="lab-resistor" stops={[[0, "#f3dcb0"], [0.4, "#dcb981"], [1, "#9c7a45"]]} />
      <G id="lab-screen" stops={[[0, "#0b2a2c"], [1, "#061718"]]} />
      <G id="lab-gloss" stops={[[0, "#ffffff", 0.55], [0.5, "#ffffff", 0.08], [1, "#ffffff", 0]]} />
      <R id="lab-glass" cx={0.35} cy={0.3} r={0.75} stops={[[0, "#ffffff", 0.75], [0.35, "#e8f2ff", 0.22], [0.8, "#b7c8dc", 0.22], [1, "#8ea3bb", 0.5]]} />
      <R id="lab-dome" cx={0.35} cy={0.3} r={0.8} stops={[[0, "#ffffff"], [0.6, "#e6eaf0"], [1, "#aab3c0"]]} />
      <R id="lab-knob" cx={0.35} cy={0.3} r={0.8} stops={[[0, "#6b7280"], [0.5, "#333842"], [1, "#14161b"]]} />
      <R id="lab-knobLight" cx={0.35} cy={0.3} r={0.8} stops={[[0, "#ffffff"], [0.6, "#dfe4ea"], [1, "#a3abb7"]]} />
      <R id="lab-screw" cx={0.35} cy={0.3} r={0.8} stops={[[0, "#fff3c4"], [0.5, "#d9ad4a"], [1, "#7b5a1b"]]} />
      <R id="lab-glowWarm" stops={[[0, "#fff6d8", 0.95], [0.25, "#ffd27a", 0.55], [0.6, "#ff9d2e", 0.16], [1, "#ff9d2e", 0]]} />
      <R id="lab-glowWhite" stops={[[0, "#ffffff", 0.95], [0.3, "#e6f1ff", 0.5], [0.65, "#bcd7ff", 0.14], [1, "#bcd7ff", 0]]} />
      {Object.entries(LIGHT_COLORS).map(([id, c]) => (
        <R key={id} id={`lab-glow-${id}`} stops={[[0, "#ffffff", 0.9], [0.18, c, 0.75], [0.55, c, 0.2], [1, c, 0]]} />
      ))}
      <R id="lab-smokePuff" stops={[[0, "#d6dae0", 0.75], [1, "#8b929c", 0]]} />
      <R id="lab-water" cx={0.4} cy={0.35} r={0.7} stops={[[0, "#d8f3ff", 0.95], [0.5, "#5cb8ec", 0.75], [1, "#2276b5", 0.75]]} />
      <pattern id="lab-holes" width="9" height="9" patternUnits="userSpaceOnUse">
        <circle cx="2.5" cy="2.5" r="1.9" fill="#2b3038" />
        <circle cx="7" cy="7" r="1.9" fill="#2b3038" />
      </pattern>
      <pattern id="lab-mesh" width="4" height="4" patternUnits="userSpaceOnUse">
        <path d="M0 0L4 4M4 0L0 4" stroke="#5b626d" strokeWidth="0.7" />
      </pattern>
      <pattern id="lab-mat" width="100" height="100" patternUnits="userSpaceOnUse">
        <rect width="100" height="100" fill="#17343a" />
        <path d="M0 20H100M0 40H100M0 60H100M0 80H100M20 0V100M40 0V100M60 0V100M80 0V100" stroke="#ffffff" strokeOpacity="0.035" />
        <path d="M0 0H100M0 0V100" stroke="#ffffff" strokeOpacity="0.1" />
      </pattern>
    </defs>
  );
}

export function Screw({ x, y, r = 3.2, a = 30 }: { x: number; y: number; r?: number; a?: number }) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${a})`}>
      <circle r={r} fill="url(#lab-steel)" stroke="#5b626d" strokeWidth="0.5" />
      <path d={`M${-r * 0.65} 0H${r * 0.65}M0 ${-r * 0.65}V${r * 0.65}`} stroke="#4b525c" strokeWidth="0.9" />
    </g>
  );
}

export function StatusLed({ x, y, on, color, r = 3 }: { x: number; y: number; on: boolean; color: string; r?: number }) {
  return (
    <g>
      {on && <circle cx={x} cy={y} r={r * 3} fill={color} opacity="0.3" />}
      <circle cx={x} cy={y} r={r} fill={on ? color : "#3a3f48"} stroke="#0006" strokeWidth="0.6" />
      <circle cx={x - r * 0.3} cy={y - r * 0.35} r={r * 0.3} fill="#fff" opacity={on ? 0.9 : 0.3} />
    </g>
  );
}

/** Smoke rising from a burnt part. Animated in CSS (see globals.css). */
export function Smoke({ x, y }: { x: number; y: number }) {
  return (
    <g transform={`translate(${x} ${y})`} className="lab-smoke" pointerEvents="none">
      {[0, 1, 2, 3].map((k) => (
        <circle key={k} r={11 + k * 2} cx={(k % 2 ? 4 : -4) * k * 0.5} fill="url(#lab-smokePuff)" style={{ animationDelay: `${k * 0.45}s` }} />
      ))}
    </g>
  );
}

export function Scorch({ x, y, r = 16 }: { x: number; y: number; r?: number }) {
  return <ellipse cx={x} cy={y} rx={r} ry={r * 0.75} fill="#0b0705" opacity="0.75" />;
}

export function Label({ x, y, children, size = 7, fill = "#4b5563", anchor = "middle", weight = 600 }: {
  x: number;
  y: number;
  children: ReactNode;
  size?: number;
  fill?: string;
  anchor?: "start" | "middle" | "end";
  weight?: number;
}) {
  return (
    <text x={x} y={y} fontSize={size} fill={fill} textAnchor={anchor} fontWeight={weight} fontFamily="ui-monospace, Menlo, monospace">
      {children}
    </text>
  );
}
