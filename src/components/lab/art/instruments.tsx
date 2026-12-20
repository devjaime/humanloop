import type { View } from "../engine/types";
import { Label, flag, num, str } from "./shared";

export const METER_MODES = ["vdc", "vac", "adc", "aac", "ohm"] as const;
const MODE_TEXT: Record<string, string> = { vdc: "V⎓", vac: "V~", adc: "A⎓", aac: "A~", ohm: "Ω" };
const modeAngle = (k: number) => -80 + k * 40;

export function Dmm({ v }: { v: View }) {
  const mode = str(v, "mode", "vdc");
  const index = Math.max(0, (METER_MODES as readonly string[]).indexOf(mode));
  return (
    <g>
      <rect x="0" y="0" width="130" height="230" rx="18" fill="url(#lab-yellow)" stroke="#8f6504" />
      <rect x="8" y="8" width="114" height="214" rx="12" fill="url(#lab-black)" />
      <rect x="15" y="17" width="100" height="50" rx="5" fill="#0b0c10" />
      <rect x="18" y="20" width="94" height="44" rx="3" fill="url(#lab-lcd)" />
      <text x="93" y="54" fontSize="21" fontWeight="700" textAnchor="end" fill="#141b10" fontFamily="ui-monospace, Menlo, monospace" letterSpacing="-0.5">
        {str(v, "text", "0.000")}
      </text>
      <Label x={108} y={53} size={9} fill="#141b10" anchor="end">{str(v, "unit", "V")}</Label>
      <Label x={22} y={30} size={7} fill="#2c3a22" anchor="start">{MODE_TEXT[mode]}{mode === "vac" || mode === "aac" ? " TRUE RMS" : ""}</Label>
      <g data-action="mode" style={{ cursor: "pointer" }}>
        {METER_MODES.map((m, k) => {
          const a = (modeAngle(k) * Math.PI) / 180;
          return (
            <Label key={m} x={65 + Math.sin(a) * 46} y={131 - Math.cos(a) * 46} size={10} fill={k === index ? "#fde047" : "#9ca3af"} weight={800}>
              {MODE_TEXT[m]}
            </Label>
          );
        })}
        <circle cx="65" cy="128" r="32" fill="#0b0c10" />
        <circle cx="65" cy="128" r="29" fill="url(#lab-knob)" stroke="#000" />
        <g style={{ transition: "transform 160ms", transformOrigin: "65px 128px", transform: `rotate(${modeAngle(index)}deg)` }}>
          <rect x="58" y="98" width="14" height="60" rx="7" fill="#4b5563" stroke="#1f2937" />
          <path d="M65 101V113" stroke="#fde047" strokeWidth="3.5" strokeLinecap="round" />
        </g>
      </g>
      <circle cx="42" cy="186" r="11" fill="#0b0c10" stroke="#4b5563" strokeWidth="3" />
      <circle cx="88" cy="186" r="11" fill="#7f1d1d" stroke="#dc2626" strokeWidth="3" />
      <path d="M42 186V230M88 186V230" stroke="#0b0c10" strokeWidth="8" />
      <path d="M88 186V230" stroke="#b91c1c" strokeWidth="6" />
    </g>
  );
}

function ScopeKnob({ x, y, r = 11, a }: { x: number; y: number; r?: number; a: number }) {
  return (
    <g>
      <circle cx={x} cy={y} r={r} fill="url(#lab-knob)" stroke="#05070a" />
      <path d={`M${x} ${y - r + 2}V${y - r / 2}`} stroke="#e5e7eb" strokeWidth="2" strokeLinecap="round" transform={`rotate(${a} ${x} ${y})`} />
    </g>
  );
}

export function Scope({ v }: { v: View }) {
  const on = flag(v, "on");
  return (
    <g>
      <rect x="0" y="0" width="320" height="210" rx="10" fill="url(#lab-whiteSide)" stroke="#8b94a1" />
      <rect x="8" y="14" width="216" height="148" rx="7" fill="#1b1e25" />
      <svg x="16" y="20" width="200" height="120" viewBox="0 0 200 120">
        <rect width="200" height="120" fill="url(#lab-screen)" />
        <path
          d={Array.from({ length: 9 }, (_, k) => `M${(k + 1) * 20} 0V120`).join("") + Array.from({ length: 7 }, (_, k) => `M0 ${(k + 1) * 15}H200`).join("")}
          stroke="#2f6f6c"
          strokeWidth="0.5"
        />
        <path d="M100 0V120M0 60H200" stroke="#4fa39e" strokeWidth="0.7" strokeDasharray="2 2" />
        {on && (
          <g fill="none" strokeLinejoin="round">
            <path d={str(v, "p2")} stroke="#22d3ee" strokeWidth="4" opacity="0.2" />
            <path d={str(v, "p2")} stroke="#67e8f9" strokeWidth="1.3" />
            <path d={str(v, "p1")} stroke="#facc15" strokeWidth="4" opacity="0.25" />
            <path d={str(v, "p1")} stroke="#fef08a" strokeWidth="1.5" />
          </g>
        )}
      </svg>
      <path d="M16 20H130L80 140H16Z" fill="#fff" opacity="0.04" />
      <Label x={18} y={154} size={8} fill="#fde047" anchor="start">CH1 {num(v, "v1")}V</Label>
      <Label x={76} y={154} size={8} fill="#67e8f9" anchor="start">CH2 {num(v, "v2")}V</Label>
      <Label x={216} y={154} size={8} fill="#e5e7eb" anchor="end">{num(v, "tdiv")} ms/div</Label>
      <Label x={272} y={26} size={8} fill="#1f2937" weight={800}>2 CH · 50 Hz</Label>
      <rect x="234" y="34" width="76" height="46" rx="3" fill="#0f172a" />
      <Label x={240} y={47} size={8} fill="#fde047" anchor="start">Vpp {str(v, "m1", "0")}</Label>
      <Label x={240} y={60} size={8} fill="#67e8f9" anchor="start">Vpp {str(v, "m2", "0")}</Label>
      <Label x={240} y={73} size={8} fill="#e5e7eb" anchor="start">{str(v, "hz") ? `${str(v, "hz")} Hz` : "—"}</Label>
      <g data-action="v1div" style={{ cursor: "pointer" }}>
        <ScopeKnob x={250} y={104} a={num(v, "v1") % 360} />
        <Label x={250} y={125} size={6.5}>V CH1</Label>
      </g>
      <g data-action="v2div" style={{ cursor: "pointer" }}>
        <ScopeKnob x={294} y={104} a={(num(v, "v2") * 3) % 360} />
        <Label x={294} y={125} size={6.5}>V CH2</Label>
      </g>
      <g data-action="tdiv" style={{ cursor: "pointer" }}>
        <ScopeKnob x={272} y={147} r={13} a={num(v, "tdiv") * 7} />
        <Label x={272} y={171} size={6.5}>ms/DIV</Label>
      </g>
      {[[60, "#facc15"], [120, "#22d3ee"], [180, "#6b7280"]].map(([x, c]) => (
        <g key={x}>
          <circle cx={x} cy="190" r="13" fill="url(#lab-steel)" stroke={String(c)} strokeWidth="2.5" />
        </g>
      ))}
    </g>
  );
}
