// Contract shared by the simulation engine, the artwork and the workbench.

export type PartType =
  | "mains"
  | "psu12"
  | "psu5"
  | "battery9"
  | "esp32"
  | "phone"
  | "relay"
  | "dimmer"
  | "switch"
  | "switch3"
  | "button"
  | "resistor"
  | "led"
  | "lamp"
  | "ledbulb"
  | "strip"
  | "fan"
  | "blind"
  | "lock"
  | "siren"
  | "pir"
  | "temp"
  | "ldr"
  | "gas"
  | "reed"
  | "leak"
  | "dmm"
  | "scope";

export type TerminalKind = "L" | "N" | "+" | "-" | "sig" | "any";
export type Direction = "u" | "d" | "l" | "r";

export interface TerminalDef {
  id: string;
  x: number;
  y: number;
  dir: Direction;
  kind: TerminalKind;
}

export type InputId = "IN1" | "IN2" | "IN3" | "IN4";
export type OutputId = "OUT1" | "OUT2" | "OUT3" | "OUT4";
export type AppId = "APP1" | "APP2" | "APP3" | "APP4";

/** "When <source> is above/below the threshold, switch on <out>". */
export interface Rule {
  source: InputId | AppId;
  above: boolean;
  /** Volts. Ignored for app buttons. */
  threshold: number;
  out: OutputId;
  /** Extra seconds the output stays on after the condition ends. */
  hold: number;
}

export type MeterMode = "vdc" | "vac" | "adc" | "aac" | "ohm";

export interface Params {
  /** Breaker lever, switch position, door open, water, gas, depending on the part. */
  on?: boolean;
  /** 0–1 knob position (dimmer, ambient light). */
  level?: number;
  /** Ohms. */
  value?: number;
  /** °C. */
  temp?: number;
  color?: "red" | "green" | "yellow" | "blue" | "white";
  mode?: MeterMode;
  /** ms per division. */
  tdiv?: number;
  v1div?: number;
  v2div?: number;
  app?: boolean[];
  rules?: Rule[];
}

export interface Part {
  id: string;
  type: PartType;
  x: number;
  y: number;
  params: Params;
}

export interface TerminalRef {
  part: string;
  terminal: string;
}

export interface Wire {
  id: string;
  from: TerminalRef;
  to: TerminalRef;
  color: string;
}

export interface Board {
  parts: Part[];
  wires: Wire[];
}

export type LabEventCode =
  | "breakerTrip"
  | "ledBurnt"
  | "resistorBurnt"
  | "overvoltage"
  | "psuShort"
  | "fuseBlown"
  | "batteryHot"
  | "boot"
  | "brownout"
  | "relayClick"
  | "lockClick"
  | "switchClick";

export interface LabEvent {
  code: LabEventCode;
  part: string;
  type: PartType;
}

/** Plain, rounded values the artwork draws. Compared shallowly to skip renders. */
export type View = Record<string, number | string | boolean>;
