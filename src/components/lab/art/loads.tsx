import type { View } from "../engine/types";
import { LIGHT_COLORS, Label, Scorch, Screw, Smoke, flag, mix, num, str } from "./shared";

const BANDS = ["#171717", "#7c3f12", "#dc2626", "#f97316", "#facc15", "#16a34a", "#2563eb", "#7c3aed", "#6b7280", "#f8fafc"];

/** Real four-band colour code for a resistance in ohms. */
export function resistorBands(ohms: number): string[] {
  const exp = Math.floor(Math.log10(Math.max(10, ohms))) - 1;
  const two = Math.round(ohms / 10 ** exp);
  return [BANDS[Math.floor(two / 10) % 10], BANDS[two % 10], BANDS[exp], "#c9a227"];
}

export function Resistor({ v }: { v: View }) {
  const burnt = flag(v, "burnt");
  const heat = num(v, "heat");
  const bands = resistorBands(num(v, "value", 220));
  return (
    <g>
      <path d="M0 15H120" stroke="url(#lab-steel)" strokeWidth="3" />
      <path d="M0 15H120" stroke="#aeb6c1" strokeWidth="2.4" />
      <path d="M28 8c0-5 14-5 18-2h28c4-3 18-3 18 2v14c0 5-14 5-18 2H46c-4 3-18 3-18-2Z" fill={burnt ? "#1c1410" : "url(#lab-resistor)"} stroke="#7a5d31" strokeWidth="0.7" />
      {!burnt && (
        <>
          <rect x="33" y="4.6" width="5.5" height="20.8" fill={bands[0]} />
          <rect x="49" y="6.4" width="5" height="17.2" fill={bands[1]} />
          <rect x="59" y="6.4" width="5" height="17.2" fill={bands[2]} />
          <rect x="82" y="4.6" width="5.5" height="20.8" fill={bands[3]} />
          <path d="M30 9c10-4 50-3 60 0" stroke="#fff" strokeWidth="2" opacity="0.45" fill="none" />
        </>
      )}
      {heat > 0.1 && !burnt && <rect x="26" y="3" width="68" height="24" rx="8" fill="#ff3d00" opacity={heat * 0.7} />}
      {burnt && <Smoke x={60} y={8} />}
    </g>
  );
}

export function Led({ v }: { v: View }) {
  const glow = num(v, "glow");
  const burnt = flag(v, "burnt");
  const c = LIGHT_COLORS[str(v, "color", "red")];
  const body = burnt ? "#3a3230" : mix(c, "#ffffff", glow * 0.35);
  return (
    <g>
      <path d="M18 100V62L25 52M42 100V62L35 52" stroke="#aeb6c1" strokeWidth="3" fill="none" strokeLinejoin="round" />
      <path d="M12 46V24a18 18 0 0 1 36 0V46Z" fill={body} fillOpacity={burnt ? 0.9 : 0.55 + glow * 0.4} stroke={burnt ? "#1c1917" : c} strokeOpacity="0.8" />
      <rect x="8" y="44" width="44" height="9" rx="2" fill={body} fillOpacity={0.8} stroke={burnt ? "#1c1917" : c} strokeOpacity="0.8" />
      {/* Anvil and post */}
      <path d="M23 52V36h5l3-8" stroke="#e5e7eb" strokeWidth="2" fill="none" opacity="0.8" />
      <path d="M37 52V30l-6-3" stroke="#e5e7eb" strokeWidth="2" fill="none" opacity="0.8" />
      {glow > 0.02 && <circle cx="30" cy="28" r={4 + glow * 6} fill="#fff" opacity={Math.min(1, glow)} />}
      <path d="M17 42V24c0-7 4-11 9-12" stroke="#fff" strokeWidth="3" fill="none" opacity="0.5" strokeLinecap="round" />
      {burnt && <><Scorch x={30} y={30} r={9} /><Smoke x={30} y={12} /></>}
    </g>
  );
}

function LampBase() {
  return (
    <g>
      <path d="M40 104H80V128H40Z" fill="url(#lab-brass)" />
      <path d="M39 108L81 112M39 115L81 119M39 122L81 126" stroke="#7a5a1c" strokeWidth="1.6" />
      <path d="M30 126H90L96 150H24Z" fill="url(#lab-ceramic)" stroke="#a8a294" />
      <rect x="14" y="148" width="92" height="32" rx="4" fill="url(#lab-ceramic)" stroke="#a8a294" />
      <Screw x={60} y={164} r={3.6} />
    </g>
  );
}

export function Lamp({ v }: { v: View }) {
  const temp = num(v, "temp", 300);
  const glow = num(v, "glow");
  // Filament colour follows its temperature: dull red, orange, warm white.
  const hot = temp < 900 ? mix("#4b4038", "#8b1a0a", (temp - 500) / 400) : temp < 1700 ? mix("#8b1a0a", "#ff8a1f", (temp - 900) / 800) : mix("#ff8a1f", "#fffbe8", (temp - 1700) / 900);
  return (
    <g>
      <LampBase />
      <path d="M60 4C92 4 108 28 108 52c0 26-24 34-26 54H38C36 86 12 78 12 52 12 28 28 4 60 4Z" fill={mix("#33424f", "#ffe9ad", glow)} fillOpacity={0.18 + glow * 0.75} />
      <path d="M50 106V84L40 54M70 106V84L80 54M56 106V74M64 106V74" stroke="#8d97a3" strokeWidth="1.4" fill="none" />
      <path d="M55 106l3-34h4l3 34Z" fill="#cfe0ee" opacity="0.4" />
      <path d="M40 54l3-5 3 7 3-7 3 7 3-7 3 7 3-7 3 7 3-7 3 7 3-7 3 7 4-2" fill="none" stroke={hot} strokeWidth={1.6 + glow * 2.2} strokeLinejoin="round" />
      <path d="M60 4C92 4 108 28 108 52c0 26-24 34-26 54H38C36 86 12 78 12 52 12 28 28 4 60 4Z" fill="url(#lab-glass)" stroke="#c6d4e2" strokeOpacity="0.7" />
      <path d="M26 46c2-16 12-26 24-29" stroke="#fff" strokeWidth="5" strokeLinecap="round" fill="none" opacity="0.6" />
    </g>
  );
}

export function LedBulb({ v }: { v: View }) {
  const glow = num(v, "glow");
  return (
    <g>
      <LampBase />
      <path d="M28 74H92L82 108H38Z" fill="url(#lab-steelH)" stroke="#7c8491" strokeWidth="0.7" />
      <path d="M38 76l4 30M48 76l2 30M60 76v30M72 76l-2 30M82 76l-4 30" stroke="#6b7380" strokeWidth="1.4" />
      <path d="M60 4c30 0 46 20 46 42 0 14-6 23-12 30H26C20 69 14 60 14 46 14 24 30 4 60 4Z" fill={mix("#cdd5df", "#fffdf3", glow)} stroke="#aab3bf" strokeWidth="0.8" />
      <path d="M28 40c2-13 11-21 22-24" stroke="#fff" strokeWidth="6" strokeLinecap="round" fill="none" opacity={0.7} />
    </g>
  );
}

export function Strip({ v }: { v: View }) {
  const glow = num(v, "glow");
  const c = LIGHT_COLORS[str(v, "color", "white")];
  return (
    <g>
      <rect x="0" y="4" width="260" height="42" rx="3" fill="#f3f0e8" stroke="#c9c2b2" />
      <path d="M0 14H260M0 36H260" stroke="#cf9a5b" strokeWidth="3" opacity="0.75" />
      {[0, 1, 2, 3].map((k) => (
        <g key={k}>
          <path d={`M${68 + k * 64} 4V46`} stroke="#8a8374" strokeDasharray="3 3" strokeWidth="0.8" />
          <rect x={56 + k * 64} y="21" width="8" height="5" fill="#1f2937" />
        </g>
      ))}
      {Array.from({ length: 12 }, (_, k) => (
        <g key={k} transform={`translate(${14 + k * 20} 17)`}>
          <rect width="14" height="15" rx="1.5" fill="#fafafa" stroke="#b7b0a1" strokeWidth="0.6" />
          <circle cx="7" cy="7.5" r="5" fill={mix("#e7d48a", c, glow)} />
          {glow > 0.02 && <circle cx="7" cy="7.5" r="3.6" fill="#fff" opacity={glow} />}
        </g>
      ))}
      <Label x={246} y={12} size={5.5} fill="#8a8374">12V</Label>
      {flag(v, "burnt") && <><Scorch x={90} y={25} r={18} /><Smoke x={90} y={12} /></>}
    </g>
  );
}

const BLADE = "M75 75C66 60 62 38 76 20C92 22 102 34 101 46C92 50 82 60 75 75Z";

export function Fan({ v }: { v: View }) {
  const speed = num(v, "speed");
  return (
    <g>
      <rect x="20" y="138" width="110" height="22" rx="3" fill="#1a1d24" />
      <rect x="0" y="0" width="150" height="150" rx="12" fill="url(#lab-black)" stroke="#05070a" />
      <circle cx="75" cy="75" r="68" fill="#0a0c10" stroke="#3b414c" strokeWidth="2" />
      <path d="M75 7V143M7 75H143" stroke="#272b33" strokeWidth="7" />
      <g transform={`rotate(${num(v, "angle")} 75 75)`} opacity={1 - speed * 0.62}>
        {Array.from({ length: 7 }, (_, k) => (
          <path key={k} d={BLADE} transform={`rotate(${(k * 360) / 7} 75 75)`} fill="#4b5563" stroke="#8b95a5" strokeWidth="0.8" />
        ))}
      </g>
      {/* Motion blur disc */}
      <circle cx="75" cy="75" r="42" fill="none" stroke="#9aa5b5" strokeWidth="46" opacity={speed * 0.2} />
      <circle cx="75" cy="75" r="20" fill="url(#lab-knob)" stroke="#05070a" />
      <g transform={`rotate(${num(v, "angle")} 75 75)`}>
        <circle cx="75" cy="75" r="14" fill="#e2e8f0" />
        <path d="M75 63V69" stroke="#00a8cc" strokeWidth="3" strokeLinecap="round" />
      </g>
      <Label x={75} y={78} size={6} fill="#334155">{num(v, "rpm")}</Label>
      {[[10, 10], [140, 10], [10, 140], [140, 140]].map(([x, y]) => (
        <Screw key={`${x}${y}`} x={x} y={y} r={4} />
      ))}
      {flag(v, "burnt") && <><Scorch x={75} y={75} r={24} /><Smoke x={75} y={60} /></>}
    </g>
  );
}

export function Blind({ v }: { v: View }) {
  const pos = num(v, "pos");
  const drop = 8 + (1 - pos) * 136;
  const radius = 8 + pos * 4;
  return (
    <g>
      <rect x="0" y="26" width="180" height="174" rx="4" fill="#f8fafc" stroke="#aab3bf" />
      <rect x="14" y="46" width="152" height="140" fill="url(#lab-sky)" />
      <circle cx="132" cy="78" r="13" fill="#fff3b0" />
      <path d="M14 150q30-30 62-12t90-18v66H14Z" fill="#5fa777" />
      <path d="M14 166q44-20 84-6t68-8v34H14Z" fill="#3f8a5c" />
      <path d="M90 46V186M14 116H166" stroke="#f8fafc" strokeWidth="6" />
      {/* Cloth and bottom bar */}
      <rect x="12" y="40" width="156" height={drop} fill="url(#lab-cloth)" />
      {Array.from({ length: Math.floor(drop / 12) }, (_, k) => (
        <path key={k} d={`M12 ${40 + drop - 6 - k * 12}H168`} stroke="#a39a86" strokeWidth="0.7" opacity="0.55" />
      ))}
      <rect x="10" y={38 + drop} width="160" height="6" rx="3" fill="url(#lab-steel)" stroke="#858d99" strokeWidth="0.5" />
      {/* Roller tube with the tubular motor at one end */}
      <rect x="4" y={34 - radius} width="172" height={radius * 2} rx={radius * 0.6} fill="url(#lab-cloth)" stroke="#a39a86" />
      <rect x="-4" y="18" width="14" height="32" rx="3" fill="url(#lab-black)" />
      <rect x="170" y="18" width="14" height="32" rx="3" fill="url(#lab-black)" />
      <rect x="52" y="0" width="76" height="22" rx="3" fill="#333842" />
      {flag(v, "moving") && <circle cx="177" cy="25" r="2.5" fill="#22d3ee" />}
      {flag(v, "burnt") && <Smoke x={10} y={24} />}
    </g>
  );
}

export function Lock({ v }: { v: View }) {
  const bolt = num(v, "bolt");
  return (
    <g>
      {/* Strike plate on the frame */}
      <rect x="140" y="4" width="20" height="78" rx="2" fill="url(#lab-wood)" />
      <rect x="138" y="20" width="8" height="46" rx="1.5" fill="url(#lab-steel)" stroke="#6b7380" strokeWidth="0.6" />
      <rect x="138" y="32" width="18" height="22" rx="1" fill="#0b0d11" />
      <g transform={`translate(${-bolt * 26} 0)`}>
        <path d="M60 34H146L154 43 146 52H60Z" fill="url(#lab-steel)" stroke="#5b626d" strokeWidth="0.8" />
      </g>
      <rect x="4" y="10" width="126" height="66" rx="4" fill="url(#lab-steel)" stroke="#6b7380" />
      {/* Window: coil, plunger and return spring */}
      <rect x="16" y="24" width="102" height="38" rx="3" fill="#101319" />
      <rect x="22" y="28" width="52" height="30" rx="3" fill="url(#lab-copper)" />
      <path d="M27 28v30M32 28v30M37 28v30M42 28v30M47 28v30M52 28v30M57 28v30M62 28v30M67 28v30" stroke="#6b3313" strokeWidth="1.1" />
      {flag(v, "pulled") && <rect x="18" y="25" width="60" height="36" rx="4" fill="#fb923c" opacity="0.28" />}
      <path
        d={`M78 43 ${Array.from({ length: 7 }, (_, k) => `L${78 + ((k + 0.5) * (38 - bolt * 20)) / 7} ${k % 2 ? 50 : 36}`).join(" ")} L${116 - bolt * 20} 43`}
        fill="none"
        stroke="#cbd5e1"
        strokeWidth="1.8"
      />
      <rect x="16" y="24" width="102" height="38" rx="3" fill="url(#lab-gloss)" opacity="0.35" />
      <Screw x={10} y={16} r={2.8} />
      <Screw x={124} y={70} r={2.8} a={60} />
      <rect x="24" y="74" width="66" height="26" rx="2" fill="#1a1d24" />
      {flag(v, "burnt") && <><Scorch x={50} y={42} r={20} /><Smoke x={50} y={24} /></>}
    </g>
  );
}

export function Siren({ v }: { v: View }) {
  const on = flag(v, "on");
  const a = num(v, "phase") * Math.PI * 2;
  return (
    <g>
      <rect x="4" y="62" width="112" height="78" rx="8" fill="url(#lab-white)" stroke="#aab3bf" />
      <path d="M20 62V40a40 34 0 0 1 80 0V62Z" fill={on ? "#ef4444" : "#991b1b"} stroke="#7f1d1d" />
      {/* Rotating reflector */}
      <g opacity={on ? 1 : 0.35}>
        <rect x="56" y="30" width="8" height="30" rx="2" fill="#fca5a5" />
        <ellipse cx={60 + Math.sin(a) * 16} cy="38" rx={4 + Math.abs(Math.cos(a)) * 13} ry="13" fill={on ? "#fff1f2" : "#fca5a5"} opacity={on ? 0.45 + 0.5 * Math.max(0, Math.cos(a)) : 0.5} />
      </g>
      <path d="M20 62V40a40 34 0 0 1 80 0V62Z" fill="url(#lab-gloss)" opacity="0.55" />
      <rect x="14" y="58" width="92" height="8" rx="3" fill="url(#lab-steel)" />
      <circle cx="60" cy="90" r="18" fill="#d5dbe4" stroke="#aab3bf" />
      {[0, 1, 2].map((ring) =>
        Array.from({ length: ring ? ring * 6 : 1 }, (_, k) => {
          const t = (k / (ring * 6 || 1)) * Math.PI * 2;
          return <circle key={`${ring}-${k}`} cx={(60 + Math.cos(t) * ring * 6.5).toFixed(1)} cy={(90 + Math.sin(t) * ring * 6.5).toFixed(1)} r="1.8" fill="#374151" />;
        }),
      )}
      {on && [1, 2, 3].map((k) => <path key={k} d={`M${-2 - k * 8} 74q-6 16 0 32M${122 + k * 8} 74q6 16 0 32`} stroke="#fca5a5" strokeWidth="2" fill="none" opacity={((num(v, "phase") * 3 + 3 - k) % 1) * 0.8} />)}
      <rect x="28" y="112" width="64" height="28" rx="3" fill="#c4ccd6" stroke="#9aa3af" />
      {flag(v, "burnt") && <><Scorch x={60} y={88} /><Smoke x={60} y={40} /></>}
    </g>
  );
}
