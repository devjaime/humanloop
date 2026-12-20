import { PART_DEFS, wireColor } from "./engine/parts.ts";
import type { Board, Params, Part, PartType, Rule, Wire } from "./engine/types.ts";

// Guided circuits. Titles and instructions live in src/content/lab.{en,es}.ts.

export type ProjectId = "motion" | "firstLed" | "stairs" | "dimmer" | "climate" | "blinds" | "alarm";

interface ProjectSpec {
  id: ProjectId;
  parts: [id: string, type: PartType, x: number, y: number, params?: Params][];
  /** "part.terminal>part.terminal" */
  wires: string[];
}

const rule = (source: Rule["source"], out: Rule["out"], extra: Partial<Rule> = {}): Rule => ({
  source,
  out,
  above: true,
  threshold: 1.6,
  hold: 0,
  ...extra,
});

const CONTROLLER_POWER = ["m.L>p.L", "m.N>p.N", "p.->c.GND", "p.+>c.5V"];

export const PROJECTS: ProjectSpec[] = [
  {
    id: "motion",
    parts: [
      ["m", "mains", 40, 90],
      ["p", "psu5", 220, 50],
      ["c", "esp32", 430, 50, { rules: [rule("IN1", "OUT1", { hold: 4 }), rule("APP1", "OUT1")] }],
      ["tel", "phone", 740, 10],
      ["pir", "pir", 420, 300],
      ["k", "relay", 600, 310],
      ["lamp", "ledbulb", 880, 190],
    ],
    wires: [
      ...CONTROLLER_POWER,
      "p.->pir.GND", "p.+>pir.VCC", "pir.OUT>c.IN1",
      "p.->k.GND", "p.+>k.VCC", "c.OUT1>k.IN",
      "m.L>k.COM", "k.NO>lamp.1", "lamp.2>m.N",
    ],
  },
  {
    id: "firstLed",
    parts: [
      ["bat", "battery9", 60, 210],
      ["sw", "switch", 210, 40],
      ["r", "resistor", 380, 190, { value: 470 }],
      ["led", "led", 580, 60, { color: "red" }],
      ["v", "dmm", 720, 40, { mode: "vdc" }],
    ],
    wires: ["bat.+>sw.1", "sw.2>r.1", "r.2>led.+", "led.->bat.-", "v.V>led.+", "v.COM>led.-"],
  },
  {
    id: "stairs",
    parts: [
      ["m", "mains", 50, 60],
      ["a", "switch3", 260, 60],
      ["b", "switch3", 470, 60],
      ["lamp", "lamp", 690, 40],
    ],
    wires: ["m.L>a.COM", "a.A>b.A", "a.B>b.B", "b.COM>lamp.1", "lamp.2>m.N"],
  },
  {
    id: "dimmer",
    parts: [
      ["m", "mains", 50, 60],
      ["d", "dimmer", 250, 90, { level: 0.5 }],
      ["lamp", "lamp", 450, 50],
      ["s", "scope", 660, 40, { tdiv: 5, v1div: 100, v2div: 100 }],
    ],
    wires: ["m.L>d.L", "m.N>d.N", "d.OUT>lamp.1", "lamp.2>m.N", "s.CH1>lamp.1", "s.CH2>m.L", "s.GND>lamp.2"],
  },
  {
    id: "climate",
    parts: [
      ["m", "mains", 40, 90],
      ["p", "psu5", 220, 50],
      ["q", "psu12", 190, 330],
      ["c", "esp32", 440, 50, { rules: [rule("IN1", "OUT1", { threshold: 0.78 })] }],
      ["t", "temp", 440, 310, { temp: 24 }],
      ["k", "relay", 600, 320],
      ["fan", "fan", 850, 200],
    ],
    wires: [
      ...CONTROLLER_POWER,
      "m.L>q.L", "m.N>q.N",
      "c.3V3>t.VCC", "c.GND>t.GND", "t.OUT>c.IN1",
      "p.+>k.VCC", "p.->k.GND", "c.OUT1>k.IN",
      "q.+>k.COM", "k.NO>fan.+", "fan.->q.-",
    ],
  },
  {
    id: "blinds",
    parts: [
      ["m", "mains", 40, 90],
      ["p", "psu5", 220, 50],
      ["q", "psu12", 190, 340],
      ["c", "esp32", 440, 50],
      ["tel", "phone", 750, 10],
      ["up", "relay", 440, 320],
      ["down", "relay", 650, 320],
      ["blind", "blind", 890, 260],
    ],
    wires: [
      ...CONTROLLER_POWER,
      "m.L>q.L", "m.N>q.N",
      "p.+>up.VCC", "p.->up.GND", "c.OUT1>up.IN",
      "up.VCC>down.VCC", "up.GND>down.GND", "c.OUT2>down.IN",
      "q.+>up.NO", "q.->up.NC", "up.NO>down.NO", "up.NC>down.NC",
      "up.COM>blind.A", "down.COM>blind.B",
    ],
  },
  {
    id: "alarm",
    parts: [
      ["m", "mains", 40, 90],
      ["p", "psu5", 220, 50],
      ["q", "psu12", 190, 340],
      [
        "c",
        "esp32",
        440,
        50,
        { rules: [rule("IN1", "OUT1", { above: false }), rule("IN2", "OUT1", { hold: 2 }), rule("IN3", "OUT1")] },
      ],
      ["door", "reed", 430, 320],
      ["gas", "gas", 620, 320],
      ["water", "leak", 770, 330],
      ["k", "relay", 760, 90],
      ["sir", "siren", 990, 80],
    ],
    wires: [
      ...CONTROLLER_POWER,
      "m.L>q.L", "m.N>q.N",
      "c.3V3>door.1", "door.2>c.IN1",
      "p.+>gas.VCC", "p.->gas.GND", "gas.OUT>c.IN2",
      "c.3V3>water.1", "water.2>c.IN3",
      "p.+>k.VCC", "p.->k.GND", "c.OUT1>k.IN",
      "q.+>k.COM", "k.NO>sir.+", "sir.->q.-",
    ],
  },
];

export function buildProject(id: ProjectId): Board {
  const spec = PROJECTS.find((p) => p.id === id)!;
  const parts: Part[] = spec.parts.map(([pid, type, x, y, params]) => ({
    id: pid,
    type,
    x,
    y,
    params: { ...structuredClone(PART_DEFS[type].defaults), ...structuredClone(params ?? {}) },
  }));
  const wires: Wire[] = [];
  for (const [i, w] of spec.wires.entries()) {
    const [from, to] = w.split(">").map((s) => {
      const [part, terminal] = s.split(".");
      return { part, terminal };
    });
    wires.push({ id: `w${i}`, from, to, color: wireColor(parts, wires, from, to) });
  }
  return { parts, wires };
}
