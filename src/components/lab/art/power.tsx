import type { View } from "../engine/types";
import { Label, Scorch, Screw, Smoke, StatusLed, flag, num } from "./shared";

export function Mains({ v }: { v: View }) {
  const on = flag(v, "on");
  return (
    <g>
      <rect x="-6" y="62" width="132" height="26" rx="2" fill="url(#lab-steel)" stroke="#6b7380" strokeWidth="0.8" />
      <path d="M-6 67H126M-6 83H126" stroke="#6b7380" strokeWidth="0.8" opacity="0.6" />
      <rect x="8" y="6" width="104" height="184" rx="6" fill="url(#lab-white)" stroke="#9aa3af" />
      <path d="M8 46H112M8 112H112" stroke="#b5bdc8" />
      <Label x={60} y={22} size={9} fill="#1f2937">220 V~</Label>
      <Label x={60} y={35} size={7}>50 Hz</Label>
      <rect x="34" y="50" width="52" height="58" rx="4" fill="#d3d9e1" stroke="#a6afbb" />
      <rect x="42" y="55" width="36" height="48" rx="3" fill="#1b1e25" />
      <g style={{ transition: "transform 90ms ease-in", transform: on ? "translateY(0)" : "translateY(20px)" }}>
        <rect x="43.5" y="57" width="33" height="24" rx="3" fill="url(#lab-black)" stroke="#0b0c10" />
        <path d="M47 63H73M47 68H73M47 73H73" stroke="#5d6470" strokeWidth="1.2" />
      </g>
      <rect x="43" y={on ? 92 : 56.5} width="34" height="9" rx="1.5" fill={on ? "#dc2626" : "#16a34a"} />
      <Label x={60} y={on ? 99.3 : 63.8} size={7} fill="#fff" weight={800}>{on ? "ON" : "OFF"}</Label>
      <Label x={22} y={76} size={10} fill="#111827" weight={800}>C10</Label>
      <StatusLed x={99} y={72} on={on} color="#22c55e" />
      <rect x="20" y="119" width="80" height="18" rx="2" fill="#111827" />
      <Label x={60} y={131.5} size={10} fill={on ? "#fca5a5" : "#4b5563"}>{num(v, "amps").toFixed(2)} A</Label>
      <rect x="20" y="146" width="80" height="44" rx="3" fill="#c4ccd6" stroke="#9aa3af" />
    </g>
  );
}

export function Psu12({ v }: { v: View }) {
  const fault = flag(v, "fault");
  return (
    <g>
      <rect x="0" y="0" width="190" height="120" rx="4" fill="url(#lab-steel)" stroke="#6b7380" />
      <rect x="8" y="8" width="112" height="62" rx="3" fill="#a7afba" />
      <rect x="8" y="8" width="112" height="62" rx="3" fill="url(#lab-holes)" />
      <rect x="126" y="8" width="56" height="62" rx="2" fill="#f8fafc" stroke="#cbd5e1" />
      <Label x={154} y={21} size={8} fill="#111827" weight={800}>12 V ⎓</Label>
      <Label x={154} y={32} size={7}>3 A 36 W</Label>
      <Label x={154} y={43} size={5.5}>IN 220 V~</Label>
      <StatusLed x={138} y={57} on={flag(v, "on") || fault} color={fault ? "#f97316" : "#22c55e"} />
      <Label x={164} y={60} size={7}>{num(v, "amps").toFixed(2)}A</Label>
      <rect x="14" y="76" width="162" height="44" rx="2" fill="url(#lab-black)" />
      <path d="M95 78V118" stroke="#000" strokeWidth="2" />
      <Screw x={6} y={6} r={2.6} />
      <Screw x={184} y={114} r={2.6} a={70} />
      {flag(v, "burnt") && <><Scorch x={64} y={40} /><Smoke x={64} y={30} /></>}
    </g>
  );
}

export function Psu5({ v }: { v: View }) {
  const fault = flag(v, "fault");
  return (
    <g>
      <rect x="0" y="0" width="130" height="120" rx="12" fill="url(#lab-black)" stroke="#0b0c10" />
      <rect x="4" y="3" width="122" height="30" rx="9" fill="url(#lab-gloss)" opacity="0.35" />
      <rect x="18" y="20" width="94" height="44" rx="3" fill="none" stroke="#5d6470" strokeWidth="0.8" />
      <Label x={65} y={38} size={12} fill="#e5e7eb" weight={800}>5 V ⎓ 2 A</Label>
      <Label x={65} y={52} size={6.5} fill="#9ca3af">INPUT 100-240 V~</Label>
      <StatusLed x={28} y={76} on={flag(v, "on") || fault} color={fault ? "#f97316" : "#22c55e"} />
      <Label x={100} y={79} size={8} fill="#9ca3af">{num(v, "amps").toFixed(2)} A</Label>
      <rect x="8" y="88" width="50" height="32" rx="3" fill="#3b414c" />
      <rect x="72" y="88" width="50" height="32" rx="3" fill="#3b414c" />
      {flag(v, "burnt") && <><Scorch x={65} y={42} /><Smoke x={65} y={30} /></>}
    </g>
  );
}

export function Battery9({ v }: { v: View }) {
  const heat = num(v, "heat");
  return (
    <g>
      <rect x="0" y="14" width="80" height="126" rx="6" fill="url(#lab-black)" />
      <rect x="0" y="14" width="80" height="126" rx="6" fill="url(#lab-steelH)" opacity="0.22" />
      <path d="M0 98H80V134a6 6 0 0 1-6 6H6a6 6 0 0 1-6-6Z" fill="url(#lab-copper)" />
      <path d="M0 98H80V134a6 6 0 0 1-6 6H6a6 6 0 0 1-6-6Z" fill="url(#lab-steelH)" opacity="0.25" />
      <rect x="0" y="12" width="80" height="12" rx="4" fill="url(#lab-steel)" stroke="#6b7380" strokeWidth="0.6" />
      <circle cx="24" cy="12" r="9" fill="url(#lab-steel)" stroke="#6b7380" />
      <path d="M46 5h20l4 7-4 7H46l-4-7Z" fill="url(#lab-steel)" stroke="#6b7380" />
      <text x="40" y="76" fontSize="34" fontWeight="900" textAnchor="middle" fill="#f8fafc" fontFamily="system-ui">9V</text>
      <Label x={16} y={42} size={14} fill="#fca5a5">+</Label>
      <Label x={64} y={42} size={14} fill="#cbd5e1">−</Label>
      {heat > 0.05 && <rect x="0" y="14" width="80" height="126" rx="6" fill="#ff3d00" opacity={heat * 0.5} />}
      {(flag(v, "burnt") || heat > 0.7) && <Smoke x={40} y={20} />}
    </g>
  );
}
