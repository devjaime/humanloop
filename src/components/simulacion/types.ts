export type Who = "ada" | "nova";

export type Mood =
  | "neutral"
  | "happy"
  | "surprised"
  | "worried"
  | "annoyed"
  | "glitch";

export type WorldMode = "sunset" | "code";

export type RevealKey = "cursor" | "time" | "place" | "device" | "theme" | "battery";

export interface ObserverSnapshot {
  timezone: string;
  city: string | null;
  language: string;
  languageName: string;
  browser: string;
  os: string;
  screenW: number;
  screenH: number;
  dpr: number;
  cores: number | null;
  memory: number | null;
  darkMode: boolean;
  touch: boolean;
  connection: string | null;
  battery: { level: number; charging: boolean } | null;
}

export interface LiveStats {
  startedAt: number;
  mouseMoves: number;
  clicks: number;
  mouseX: number;
  mouseY: number;
  viewportW: number;
  viewportH: number;
  lastActivity: number;
}

export interface ScriptCtx {
  obs: ObserverSnapshot;
  live: LiveStats;
  name: string | null;
}

export type Text = string | ((c: ScriptCtx) => string);

export type Fx =
  | "bird"
  | "glitch"
  | "bigGlitch"
  | "stability"
  | "world"
  | "walkEdge"
  | "faceUser"
  | "panel"
  | "reveal"
  | "zoomOut"
  | "shutdown";

export interface ChoiceOption {
  label: string;
  reply: Step[];
}

export type Step =
  | { t: "act"; n: number; title: string }
  | { t: "say"; who: Who; text: Text; mood?: Mood }
  | { t: "think"; who: Who; text: Text }
  | { t: "fx"; fx: Fx; arg?: string | number; wait?: number }
  | { t: "if"; when: (c: ScriptCtx) => boolean; then: Step[] }
  | { t: "choice"; who: Who; text: Text; options: ChoiceOption[] }
  | { t: "ask-name"; who: Who; text: Text }
  | { t: "end" };

export type ObserverEvent =
  | { type: "resize"; w: number; h: number }
  | { type: "return"; seconds: number }
  | { type: "leave" }
  | { type: "idle" };
