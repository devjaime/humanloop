import type { Direction, Params, Part, PartType, TerminalDef, TerminalKind, TerminalRef, Wire } from "./types.ts";

// Geometry and defaults of every component. Coordinates are bench units,
// relative to the top-left corner of the part.

export type PartCategory = "power" | "control" | "loads" | "sensors" | "instruments";

export interface PartDef {
  type: PartType;
  category: PartCategory;
  w: number;
  h: number;
  terminals: TerminalDef[];
  defaults: Params;
}

const t = (id: string, x: number, y: number, dir: Direction, kind: TerminalKind): TerminalDef => ({ id, x, y, dir, kind });

const DEFS: PartDef[] = [
  { type: "mains", category: "power", w: 120, h: 190, terminals: [t("L", 40, 190, "d", "L"), t("N", 80, 190, "d", "N")], defaults: { on: true } },
  {
    type: "psu12",
    category: "power",
    w: 190,
    h: 120,
    terminals: [t("L", 35, 120, "d", "L"), t("N", 65, 120, "d", "N"), t("-", 125, 120, "d", "-"), t("+", 155, 120, "d", "+")],
    defaults: {},
  },
  {
    type: "psu5",
    category: "power",
    w: 130,
    h: 120,
    terminals: [t("L", 20, 120, "d", "L"), t("N", 46, 120, "d", "N"), t("-", 84, 120, "d", "-"), t("+", 110, 120, "d", "+")],
    defaults: {},
  },
  { type: "battery9", category: "power", w: 80, h: 140, terminals: [t("+", 24, 0, "u", "+"), t("-", 56, 0, "u", "-")], defaults: {} },

  {
    type: "esp32",
    category: "control",
    w: 250,
    h: 140,
    terminals: [
      t("5V", 30, 0, "u", "+"),
      t("GND", 56, 0, "u", "-"),
      t("3V3", 82, 0, "u", "+"),
      ...(["IN1", "IN2", "IN3", "IN4"] as const).map((id, i) => t(id, 25 + i * 26, 140, "d", "sig")),
      ...(["OUT1", "OUT2", "OUT3", "OUT4"] as const).map((id, i) => t(id, 147 + i * 26, 140, "d", "sig")),
    ],
    defaults: {
      rules: [
        { source: "APP1", above: true, threshold: 1.6, out: "OUT1", hold: 0 },
        { source: "APP2", above: true, threshold: 1.6, out: "OUT2", hold: 0 },
      ],
    },
  },
  { type: "phone", category: "control", w: 100, h: 190, terminals: [], defaults: { app: [false, false, false, false] } },
  {
    type: "relay",
    category: "control",
    w: 170,
    h: 110,
    terminals: [
      t("VCC", 30, 110, "d", "+"),
      t("GND", 56, 110, "d", "-"),
      t("IN", 82, 110, "d", "sig"),
      t("NC", 80, 0, "u", "any"),
      t("COM", 110, 0, "u", "any"),
      t("NO", 140, 0, "u", "any"),
    ],
    defaults: {},
  },
  {
    type: "dimmer",
    category: "control",
    w: 110,
    h: 130,
    terminals: [t("L", 25, 130, "d", "L"), t("N", 55, 130, "d", "N"), t("OUT", 85, 130, "d", "L")],
    defaults: { level: 0.5 },
  },
  { type: "switch", category: "control", w: 100, h: 130, terminals: [t("1", 32, 130, "d", "any"), t("2", 68, 130, "d", "any")], defaults: { on: false } },
  {
    type: "switch3",
    category: "control",
    w: 100,
    h: 130,
    terminals: [t("A", 22, 130, "d", "any"), t("COM", 50, 130, "d", "any"), t("B", 78, 130, "d", "any")],
    defaults: { on: false },
  },
  { type: "button", category: "control", w: 80, h: 80, terminals: [t("1", 24, 80, "d", "any"), t("2", 56, 80, "d", "any")], defaults: {} },

  { type: "resistor", category: "loads", w: 120, h: 30, terminals: [t("1", 0, 15, "l", "any"), t("2", 120, 15, "r", "any")], defaults: { value: 220 } },
  { type: "led", category: "loads", w: 60, h: 100, terminals: [t("+", 18, 100, "d", "+"), t("-", 42, 100, "d", "-")], defaults: { color: "red" } },
  { type: "lamp", category: "loads", w: 120, h: 180, terminals: [t("1", 42, 180, "d", "L"), t("2", 78, 180, "d", "N")], defaults: {} },
  { type: "ledbulb", category: "loads", w: 120, h: 180, terminals: [t("1", 42, 180, "d", "L"), t("2", 78, 180, "d", "N")], defaults: {} },
  { type: "strip", category: "loads", w: 260, h: 50, terminals: [t("+", 0, 14, "l", "+"), t("-", 0, 36, "l", "-")], defaults: { color: "white" } },
  { type: "fan", category: "loads", w: 150, h: 160, terminals: [t("+", 58, 160, "d", "+"), t("-", 92, 160, "d", "-")], defaults: {} },
  { type: "blind", category: "loads", w: 180, h: 200, terminals: [t("A", 72, 0, "u", "+"), t("B", 108, 0, "u", "-")], defaults: {} },
  { type: "lock", category: "loads", w: 160, h: 100, terminals: [t("+", 40, 100, "d", "+"), t("-", 72, 100, "d", "-")], defaults: {} },
  { type: "siren", category: "loads", w: 120, h: 140, terminals: [t("+", 44, 140, "d", "+"), t("-", 76, 140, "d", "-")], defaults: {} },

  {
    type: "pir",
    category: "sensors",
    w: 110,
    h: 110,
    terminals: [t("VCC", 29, 110, "d", "+"), t("OUT", 55, 110, "d", "sig"), t("GND", 81, 110, "d", "-")],
    defaults: {},
  },
  {
    type: "temp",
    category: "sensors",
    w: 100,
    h: 130,
    terminals: [t("VCC", 24, 130, "d", "+"), t("OUT", 50, 130, "d", "sig"), t("GND", 76, 130, "d", "-")],
    defaults: { temp: 22 },
  },
  {
    type: "ldr",
    category: "sensors",
    w: 100,
    h: 120,
    terminals: [t("VCC", 24, 120, "d", "+"), t("OUT", 50, 120, "d", "sig"), t("GND", 76, 120, "d", "-")],
    defaults: { level: 0.8 },
  },
  {
    type: "gas",
    category: "sensors",
    w: 110,
    h: 120,
    terminals: [t("VCC", 29, 120, "d", "+"), t("OUT", 55, 120, "d", "sig"), t("GND", 81, 120, "d", "-")],
    defaults: { on: false },
  },
  { type: "reed", category: "sensors", w: 150, h: 120, terminals: [t("1", 30, 120, "d", "any"), t("2", 60, 120, "d", "any")], defaults: { on: false } },
  { type: "leak", category: "sensors", w: 120, h: 110, terminals: [t("1", 44, 0, "u", "any"), t("2", 76, 0, "u", "any")], defaults: { on: false } },

  { type: "dmm", category: "instruments", w: 130, h: 230, terminals: [t("COM", 42, 230, "d", "-"), t("V", 88, 230, "d", "+")], defaults: { mode: "vdc" } },
  {
    type: "scope",
    category: "instruments",
    w: 320,
    h: 210,
    terminals: [t("CH1", 60, 210, "d", "sig"), t("CH2", 120, 210, "d", "sig"), t("GND", 180, 210, "d", "-")],
    defaults: { tdiv: 5, v1div: 100, v2div: 100 },
  },
];

export const PART_DEFS = Object.fromEntries(DEFS.map((d) => [d.type, d])) as Record<PartType, PartDef>;
export const PART_LIST = DEFS;
export const CATEGORIES: PartCategory[] = ["power", "control", "loads", "sensors", "instruments"];

export const RESISTOR_VALUES = [47, 100, 220, 330, 470, 1000, 4700, 10000];
export const TDIV_VALUES = [1, 2, 5, 10, 20, 50];
export const VDIV_VALUES = [0.5, 1, 2, 5, 10, 50, 100, 200];

/** Wire colours: phase blue and neutral white as in the Chilean code, DC red/black. */
export const WIRE_COLORS = ["#2563eb", "#f1f5f9", "#dc2626", "#27272a", "#f59e0b", "#16a34a", "#a855f7", "#f97316"];
const SIGNAL_COLORS = WIRE_COLORS.slice(4);

function kindOf(parts: Part[], ref: TerminalRef): TerminalKind {
  const part = parts.find((p) => p.id === ref.part);
  return (part && PART_DEFS[part.type].terminals.find((t) => t.id === ref.terminal)?.kind) ?? "any";
}

/** Picks the colour an electrician would expect for a new wire. */
export function wireColor(parts: Part[], wires: Wire[], from: TerminalRef, to: TerminalRef): string {
  const kinds = [kindOf(parts, from), kindOf(parts, to)];
  const signal = SIGNAL_COLORS[wires.length % SIGNAL_COLORS.length];
  if (kinds.includes("sig")) return signal;
  for (const [kind, color] of [["N", 1], ["L", 0], ["-", 3], ["+", 2]] as const) if (kinds.includes(kind)) return WIRE_COLORS[color];
  // Between neutral contacts, extend the colour of a wire already connected there.
  const touches = (w: Wire, r: TerminalRef) => [w.from, w.to].some((e) => e.part === r.part && e.terminal === r.terminal);
  return wires.find((w) => touches(w, from) || touches(w, to))?.color ?? signal;
}
