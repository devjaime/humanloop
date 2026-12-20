import { memo } from "react";
import type { PartType, TerminalDef, View } from "../engine/types";
import { Dmm, Scope } from "./instruments";
import { Blind, Fan, Lamp, Led, LedBulb, Lock, Resistor, Siren, Strip } from "./loads";
import { Dimmer, Esp32, Phone, PushButton, Relay, WallSwitch } from "./control";
import { Battery9, Mains, Psu12, Psu5 } from "./power";
import { Gas, Ldr, Leak, Pir, Reed, Temp } from "./sensors";
import { PART_DEFS } from "../engine/parts";
import { num, str } from "./shared";

export interface ArtLabels {
  title: string;
  online: string;
  offline: string;
}

export function PartArt({ type, v, labels }: { type: PartType; v: View; labels: ArtLabels }) {
  switch (type) {
    case "mains": return <Mains v={v} />;
    case "psu12": return <Psu12 v={v} />;
    case "psu5": return <Psu5 v={v} />;
    case "battery9": return <Battery9 v={v} />;
    case "esp32": return <Esp32 v={v} />;
    case "phone": return <Phone v={v} labels={labels} />;
    case "relay": return <Relay v={v} />;
    case "dimmer": return <Dimmer v={v} />;
    case "switch": return <WallSwitch v={v} />;
    case "switch3": return <WallSwitch v={v} three />;
    case "button": return <PushButton v={v} />;
    case "resistor": return <Resistor v={v} />;
    case "led": return <Led v={v} />;
    case "lamp": return <Lamp v={v} />;
    case "ledbulb": return <LedBulb v={v} />;
    case "strip": return <Strip v={v} />;
    case "fan": return <Fan v={v} />;
    case "blind": return <Blind v={v} />;
    case "lock": return <Lock v={v} />;
    case "siren": return <Siren v={v} />;
    case "pir": return <Pir v={v} />;
    case "temp": return <Temp v={v} />;
    case "ldr": return <Ldr v={v} />;
    case "gas": return <Gas v={v} />;
    case "reed": return <Reed v={v} />;
    case "leak": return <Leak v={v} />;
    case "dmm": return <Dmm v={v} />;
    case "scope": return <Scope v={v} />;
  }
}

/** Soft contact shadow following the silhouette of the part. */
export const PartShadow = memo(function PartShadow({ type }: { type: PartType }) {
  const { w, h } = PART_DEFS[type];
  const shape = () => {
    switch (type) {
      case "resistor": return <rect x="26" y="4" width="68" height="22" rx="10" />;
      case "led": return <path d="M12 50V24a18 18 0 0 1 36 0V50Z" />;
      case "lamp":
      case "ledbulb": return <path d="M60 4C92 4 108 28 108 52c0 26-24 34-26 54l14 44h10v30H14V150H24L38 106C36 86 12 78 12 52 12 28 28 4 60 4Z" />;
      case "siren": return <path d="M20 62V40a40 34 0 0 1 80 0V62l16 4V140H4V66Z" />;
      case "leak": return <rect x="12" y="24" width="96" height="78" rx="5" />;
      case "lock": return <rect x="4" y="10" width="126" height="66" rx="4" />;
      case "reed": return <rect x="14" y="0" width="136" height="120" rx="4" />;
      case "strip": return <rect y="4" width="260" height="42" rx="3" />;
      default: return <rect width={w} height={h} rx="12" />;
    }
  };
  return (
    <g fill="#000" opacity="0.28" transform="translate(5 9)">
      {shape()}
    </g>
  );
});

/** Light a part throws on the bench. Drawn in a layer above everything. */
export function PartGlow({ type, v }: { type: PartType; v: View }) {
  const glow = num(v, "glow");
  if (type === "siren" && v.on === true) {
    const a = num(v, "phase") * Math.PI * 2;
    return <circle cx={60 + Math.sin(a) * 40} cy="36" r="120" fill="url(#lab-glow-red)" opacity={0.25 + 0.3 * Math.max(0, Math.cos(a))} />;
  }
  if (glow < 0.02) return null;
  switch (type) {
    case "lamp": return <circle cx="60" cy="52" r="190" fill="url(#lab-glowWarm)" opacity={glow * 0.8} />;
    case "ledbulb": return <circle cx="60" cy="44" r="180" fill="url(#lab-glowWhite)" opacity={glow * 0.7} />;
    case "led": return <circle cx="30" cy="28" r="75" fill={`url(#lab-glow-${str(v, "color", "red")})`} opacity={Math.min(1, glow) * 0.85} />;
    case "strip": return <ellipse cx="130" cy="25" rx="200" ry="80" fill={`url(#lab-glow-${str(v, "color", "white")})`} opacity={glow * 0.7} />;
    default: return null;
  }
}

/** Parts whose terminal area is light, so labels need dark ink. */
const DARK_INK = new Set<PartType>(["mains", "dimmer", "switch", "switch3", "siren", "reed", "lamp", "ledbulb", "scope"]);
const NO_LABELS = new Set<PartType>(["resistor", "led", "lamp", "ledbulb", "battery9", "switch", "button", "leak"]);

export const Terminals = memo(function Terminals({ type, terminals }: { type: PartType; terminals: TerminalDef[] }) {
  const ink = DARK_INK.has(type) ? "#1f2937" : "#e5e7eb";
  return (
    <g>
      {terminals.map((t) => (
        <g key={t.id}>
          {!NO_LABELS.has(type) && (t.dir === "d" || t.dir === "u") && (
            <text
              x={t.x}
              y={t.dir === "d" ? t.y - 11 : t.y + 16}
              fontSize="7.5"
              fontWeight="700"
              textAnchor="middle"
              fill={type === "scope" ? "#111827" : ink}
              fontFamily="ui-monospace, Menlo, monospace"
            >
              {t.id}
            </text>
          )}
          <circle cx={t.x} cy={t.y} r="5.5" fill="url(#lab-screw)" stroke="#5f4412" strokeWidth="0.8" />
          <path d={`M${t.x - 3} ${t.y + 1.5}L${t.x + 3} ${t.y - 1.5}`} stroke="#5f4412" strokeWidth="1.3" />
        </g>
      ))}
    </g>
  );
});
