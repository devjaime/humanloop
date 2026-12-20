import type { View } from "../engine/types";
import { Label, Scorch, Screw, Smoke, StatusLed, flag, mix, num } from "./shared";

/** Visitor that crosses in front of the motion sensor. */
function Walker({ t, width }: { t: number; width: number }) {
  const x = -46 + t * (width + 92);
  const s = Math.sin(t * 34);
  const bob = Math.abs(Math.cos(t * 34)) * 2;
  return (
    <g transform={`translate(${x} ${-14 - bob})`} pointerEvents="none" stroke="#0f172a" strokeLinecap="round" strokeLinejoin="round" fill="none">
      <ellipse cx="0" cy={68 + bob} rx="15" ry="3.5" fill="#000" opacity="0.35" stroke="none" />
      <g strokeWidth="7" stroke="#334155">
        <path d={`M0 38L${-s * 8} 52L${-s * 12 - 2} 66`} />
        <path d={`M0 38L${s * 8} 52L${s * 12 - 2} 66`} stroke="#475569" />
      </g>
      <path d="M0 14V36" strokeWidth="13" stroke="#f97316" />
      <path d={`M0 17L${s * 9} 27L${s * 13 + 3} 35`} strokeWidth="5" stroke="#ea580c" />
      <circle cx="1" cy="2" r="7.5" fill="#f2c9a1" stroke="none" />
      <path d="M-6.5 1a7.5 7.5 0 0 1 14-3" strokeWidth="4" stroke="#3f2a1d" />
    </g>
  );
}

export function Pir({ v }: { v: View }) {
  const active = flag(v, "active");
  const walk = num(v, "walk", -1);
  return (
    <g>
      {flag(v, "powered") && <path d="M55 46L-30 -40H140Z" fill={active ? "#ef4444" : "#22d3ee"} opacity={active ? 0.16 : 0.07} pointerEvents="none" />}
      <rect x="0" y="0" width="110" height="110" rx="5" fill="url(#lab-pcbGreen)" stroke="#0a3d24" />
      <Screw x={9} y={9} />
      <Screw x={101} y={9} a={75} />
      <rect x="22" y="13" width="66" height="66" rx="5" fill="url(#lab-white)" stroke="#aab3bf" />
      <circle cx="55" cy="46" r="30" fill="url(#lab-dome)" stroke="#aab3bf" />
      {/* Fresnel lens facets */}
      <g stroke="#b4bdc9" strokeWidth="0.8" fill="none">
        <circle cx="55" cy="46" r="11" />
        <circle cx="55" cy="46" r="21" />
        {Array.from({ length: 12 }, (_, k) => (
          <path key={k} d={k % 2 ? "M55 35V16" : "M55 25V16"} transform={`rotate(${k * 30} 55 46)`} />
        ))}
      </g>
      {active && <circle cx="55" cy="46" r="30" fill="#ef4444" opacity="0.3" />}
      <rect x="4" y="40" width="13" height="13" rx="2" fill="#f59e0b" />
      <path d="M7 46.5h7" stroke="#7c4a03" strokeWidth="1.6" />
      <StatusLed x={99} y={46} on={active} color="#ef4444" />
      <rect x="16" y="88" width="78" height="22" rx="2" fill="#0a0c10" />
      {walk >= 0 && <Walker t={walk} width={110} />}
      {flag(v, "burnt") && <><Scorch x={55} y={46} /><Smoke x={55} y={30} /></>}
    </g>
  );
}

const T_MIN = -5;
const T_MAX = 50;

export function Temp({ v }: { v: View }) {
  const t = num(v, "temp", 22);
  const y = 76 - ((t - T_MIN) / (T_MAX - T_MIN)) * 62;
  const c = t < 15 ? mix("#3b82f6", "#22c55e", t / 15) : mix("#22c55e", "#ef4444", (t - 15) / 25);
  return (
    <g>
      <rect x="0" y="0" width="100" height="130" rx="5" fill="url(#lab-pcbBlue)" stroke="#0b2450" />
      <Screw x={9} y={9} />
      <Screw x={9} y={96} a={75} />
      {/* TO-92 sensor */}
      <path d="M18 50V34a14 14 0 0 1 28 0V50Z" fill="url(#lab-black)" stroke="#000" strokeWidth="0.6" />
      <path d="M24 50V64M32 50V64M40 50V64" stroke="#cbd5e1" strokeWidth="2" />
      <Label x={32} y={41} size={5.5} fill="#9ca3af">TMP36</Label>
      <Label x={32} y={82} size={11} fill="#e0f2fe" weight={800}>{t.toFixed(0)}°C</Label>
      {/* Thermometer used to set the ambient temperature */}
      <rect x="70" y="8" width="12" height="76" rx="6" fill="#f8fafc" stroke="#aab3bf" />
      <circle cx="76" cy="88" r="10" fill={c} stroke="#aab3bf" />
      <rect x="73.5" y={y} width="5" height={88 - y} rx="2" fill={c} />
      <g data-knob="temp" style={{ cursor: "ns-resize" }}>
        <rect x="62" y={y - 9} width="28" height="18" fill="transparent" />
        <rect x="66" y={y - 4} width="20" height="8" rx="4" fill="url(#lab-knobLight)" stroke="#64748b" />
      </g>
      <rect x="11" y="106" width="78" height="24" rx="2" fill="#0a0c10" />
      {flag(v, "burnt") && <><Scorch x={32} y={40} /><Smoke x={32} y={26} /></>}
    </g>
  );
}

export function Ldr({ v }: { v: View }) {
  const level = num(v, "level");
  const x = 18 + level * 64;
  return (
    <g>
      <rect x="0" y="0" width="100" height="120" rx="5" fill="url(#lab-pcbBlack)" stroke="#05070a" />
      {/* Day / night slider */}
      <rect x="10" y="10" width="80" height="14" rx="7" fill={mix("#1e2a52", "#fcd34d", level)} stroke="#475569" />
      <g data-knob="level" style={{ cursor: "ew-resize" }}>
        <circle cx={x} cy="17" r="14" fill="transparent" />
        <circle cx={x} cy="17" r="9" fill={mix("#cbd5e1", "#fde047", level)} stroke="#64748b" />
        {level < 0.5 ? (
          <path d={`M${x + 2} 12a5.5 5.5 0 1 0 3 8a4.5 4.5 0 0 1-3-8Z`} fill="#64748b" />
        ) : (
          <circle cx={x} cy="17" r="4" fill="#f59e0b" />
        )}
      </g>
      <circle cx="50" cy="60" r="24" fill="url(#lab-ceramic)" stroke="#a8a294" />
      <circle cx="50" cy="60" r="19" fill="#c2693b" />
      <path d="M36 50h26a4 4 0 0 1 0 7H38a4 4 0 0 0 0 7h24a4 4 0 0 1 0 7H38" fill="none" stroke="#fde9c8" strokeWidth="3" />
      <circle cx="50" cy="60" r="19" fill="#000" opacity={0.5 - level * 0.5} />
      <path d="M36 50c3-6 9-10 16-10" stroke="#fff" strokeWidth="2.5" opacity="0.5" fill="none" strokeLinecap="round" />
      <rect x="11" y="96" width="78" height="24" rx="2" fill="#0a0c10" />
    </g>
  );
}

export function Gas({ v }: { v: View }) {
  const smoke = num(v, "smoke");
  return (
    <g>
      <rect x="0" y="0" width="110" height="120" rx="5" fill="url(#lab-pcbBlue)" stroke="#0b2450" />
      <Screw x={9} y={9} />
      <Screw x={101} y={9} a={75} />
      <circle cx="55" cy="48" r="34" fill="url(#lab-steel)" stroke="#6b7380" />
      <circle cx="55" cy="48" r="26" fill="#aab2bd" stroke="#858d99" />
      <circle cx="55" cy="48" r="26" fill="url(#lab-mesh)" />
      {flag(v, "powered") && <circle cx="55" cy="48" r="13" fill="#fb923c" opacity="0.3" />}
      <path d="M33 34c5-9 14-14 23-14" stroke="#fff" strokeWidth="3" fill="none" opacity="0.6" strokeLinecap="round" />
      <StatusLed x={14} y={88} on={flag(v, "powered")} color="#22c55e" r={2.6} />
      <StatusLed x={96} y={88} on={flag(v, "powered") && flag(v, "alarm")} color="#ef4444" r={2.6} />
      <Label x={55} y={91} size={6.5} fill="#bcd4f7">MQ-2</Label>
      <rect x="16" y="98" width="78" height="22" rx="2" fill="#0a0c10" />
      {smoke > 0.03 && (
        <g opacity={Math.min(1, smoke * 1.3)} pointerEvents="none">
          <g className="lab-smoke lab-smoke-drift" transform="translate(18 66)">
            {[0, 1, 2, 3, 4, 5].map((k) => (
              <circle key={k} r={16 + (k % 3) * 5} cx={k * 14} fill="url(#lab-smokePuff)" style={{ animationDelay: `${k * 0.35}s` }} />
            ))}
          </g>
        </g>
      )}
      {flag(v, "burnt") && <Scorch x={55} y={48} r={20} />}
    </g>
  );
}

export function Reed({ v }: { v: View }) {
  const angle = num(v, "angle");
  // Door leaf seen in perspective: it narrows and its free edge comes forward.
  const w = 58 * Math.cos(angle * 1.25);
  const lift = angle * 11;
  const edge = 146 - w;
  return (
    <g>
      <rect x="74" y="0" width="76" height="120" rx="2" fill="url(#lab-wood)" stroke="#5b3a1c" />
      <rect x="84" y="8" width="62" height="112" fill="#0b1220" />
      <rect x="84" y="8" width="62" height="112" fill="#fde68a" opacity={angle * 0.25} />
      <path d={`M146 8V120L${edge} ${120 + lift}V${8 - lift}Z`} fill="url(#lab-whiteSide)" stroke="#94a3b8" />
      <path
        d={`M${edge + w * 0.82} 20V56L${edge + w * 0.18} ${57 + lift * 0.3}V${19 - lift * 0.5}ZM${edge + w * 0.82} 68V108L${edge + w * 0.18} ${110 + lift * 0.6}V${67 + lift * 0.2}Z`}
        fill="#e2e8f0"
        stroke="#b6bfcb"
      />
      <circle cx={edge + w * 0.12} cy="64" r="3.4" fill="url(#lab-screw)" />
      {/* Magnet on the leaf, reed switch on the frame */}
      <rect x={edge + 1} y={22 - lift * 0.8} width={Math.max(4, 11 * Math.cos(angle))} height="30" rx="2" fill="#fff" stroke="#94a3b8" />
      <rect x="8" y="10" width="66" height="54" rx="5" fill="url(#lab-white)" stroke="#aab3bf" />
      <rect x="14" y="26" width="54" height="20" rx="10" fill="#d8efe2" stroke="#8fb8a3" />
      <path d={`M14 36H${flag(v, "closed") ? 46 : 42}`} stroke="#4b5563" strokeWidth="3" transform={`rotate(${flag(v, "closed") ? 0 : -7} 14 36)`} />
      <path d="M68 37H38" stroke="#6b7280" strokeWidth="3" transform="translate(0 1.5)" />
      <ellipse cx="34" cy="31" rx="15" ry="2.5" fill="#fff" opacity="0.7" />
      <path d="M30 64V96M60 64V96" stroke="#cbd5e1" strokeWidth="4" />
      <rect x="14" y="92" width="62" height="28" rx="3" fill="#c4ccd6" stroke="#9aa3af" />
    </g>
  );
}

export function Leak({ v }: { v: View }) {
  const water = num(v, "water");
  return (
    <g>
      <rect x="30" y="0" width="60" height="28" rx="3" fill="#1a1d24" />
      <rect x="12" y="24" width="96" height="78" rx="5" fill="#a32020" stroke="#6b1010" />
      {/* Interdigitated probe tracks */}
      <path d="M44 28V36H22V96M22 96H100M22 80H92M22 64H92M22 48H92" stroke="url(#lab-screw)" strokeWidth="4" fill="none" />
      <path d="M76 28V40H100V88M100 88H30M100 72H30M100 56H30" stroke="#e5c15c" strokeWidth="4" fill="none" />
      {water > 0.02 && (
        <g pointerEvents="none">
          <ellipse cx="60" cy="72" rx={62 * water} ry={34 * water} fill="url(#lab-water)" opacity="0.8" />
          <ellipse cx={44} cy={60} rx={18 * water} ry={6 * water} fill="#fff" opacity="0.55" />
          {flag(v, "on") && <path className="lab-drop" d="M60 4c5 8 8 11 8 15a8 8 0 0 1-16 0c0-4 3-7 8-15Z" fill="url(#lab-water)" />}
        </g>
      )}
    </g>
  );
}
