import { PART_DEFS, wireColor } from "./engine/parts.ts";
import { Simulation } from "./engine/simulation.ts";
import type { Board, Params, Part, PartType, TerminalRef } from "./engine/types.ts";
import { buildProject, PROJECTS, type ProjectId } from "./projects.ts";

const STORAGE_KEY = "hl-lab";
const HISTORY = 60;

export type Selection = { kind: "part" | "wire"; id: string } | null;

/** Mutable bench shared by React and the simulation loop; edits bump `version`. */
export class LabStore {
  readonly sim = new Simulation();
  board: Board = { parts: [], wires: [] };
  project: ProjectId | null = null;
  selection: Selection = null;
  version = 0;
  private history: string[] = [];
  private listeners = new Set<() => void>();
  private counter = 0;
  private lastKey: string | undefined;
  private lastAt = 0;

  constructor() {
    this.sim.env.power = false;
    if (!this.restore()) this.load("motion");
  }

  subscribe = (fn: () => void) => {
    this.listeners.add(fn);
    return () => {
      this.listeners.delete(fn);
    };
  };

  getVersion = () => this.version;

  get canUndo() {
    return this.history.length > 0;
  }

  get power() {
    return this.sim.env.power;
  }

  notify() {
    this.version++;
    for (const fn of this.listeners) fn();
  }

  load(id: ProjectId | null) {
    this.project = id;
    this.board = id ? buildProject(id) : { parts: [], wires: [] };
    this.selection = null;
    this.history = [];
    this.sim.setBoard({ parts: [], wires: [] });
    this.changed();
  }

  select(selection: Selection) {
    this.selection = selection;
    this.notify();
  }

  setPower(on: boolean) {
    this.sim.env.power = on;
    this.notify();
  }

  /**
   * Records the current bench so the next edit can be undone. Edits sharing a
   * key in quick succession (dragging a slider) collapse into one step.
   */
  checkpoint(key?: string) {
    const now = Date.now();
    const repeated = key !== undefined && key === this.lastKey && now - this.lastAt < 1000;
    this.lastKey = key;
    this.lastAt = now;
    if (repeated) return;
    const snap = JSON.stringify(this.board);
    if (this.history[this.history.length - 1] === snap) return;
    this.history.push(snap);
    if (this.history.length > HISTORY) this.history.shift();
  }

  undo() {
    const snap = this.history.pop();
    if (!snap) return;
    const next = JSON.parse(snap) as Board;
    // Reuse live parts so their devices keep running (the controller stays booted).
    const live = new Map(this.board.parts.map((p) => [p.id, p]));
    next.parts = next.parts.map((p) => {
      const old = live.get(p.id);
      if (!old || old.type !== p.type) return p;
      old.x = p.x;
      old.y = p.y;
      for (const key of Object.keys(old.params)) delete old.params[key as keyof Params];
      Object.assign(old.params, p.params);
      return old;
    });
    this.board = next;
    this.selection = null;
    this.changed();
  }

  addPart(type: PartType, x: number, y: number): Part {
    this.checkpoint();
    const part: Part = {
      id: this.newId("p"),
      type,
      x: Math.round(x / 10) * 10,
      y: Math.round(y / 10) * 10,
      params: structuredClone(PART_DEFS[type].defaults),
    };
    this.board = { ...this.board, parts: [...this.board.parts, part] };
    this.selection = { kind: "part", id: part.id };
    this.changed();
    return part;
  }

  addWire(from: TerminalRef, to: TerminalRef) {
    const same = (a: TerminalRef, b: TerminalRef) => a.part === b.part && a.terminal === b.terminal;
    if (same(from, to)) return;
    if (this.board.wires.some((w) => (same(w.from, from) && same(w.to, to)) || (same(w.from, to) && same(w.to, from)))) return;
    this.checkpoint();
    const color = wireColor(this.board.parts, this.board.wires, from, to);
    this.board = { ...this.board, wires: [...this.board.wires, { id: this.newId("w"), from, to, color }] };
    this.changed();
  }

  removeSelection() {
    const s = this.selection;
    if (!s) return;
    this.checkpoint();
    this.board =
      s.kind === "wire"
        ? { ...this.board, wires: this.board.wires.filter((w) => w.id !== s.id) }
        : {
            parts: this.board.parts.filter((p) => p.id !== s.id),
            wires: this.board.wires.filter((w) => w.from.part !== s.id && w.to.part !== s.id),
          };
    this.selection = null;
    this.changed();
  }

  setWireColor(id: string, color: string) {
    this.checkpoint();
    // Wires are plain data for the renderer: no need to rebuild the circuit.
    this.board = { ...this.board, wires: this.board.wires.map((w) => (w.id === id ? { ...w, color } : w)) };
    this.save();
    this.notify();
  }

  /** Devices read their params live, so this only has to mutate them. */
  setParams(id: string, patch: Params) {
    const part = this.board.parts.find((p) => p.id === id);
    if (!part) return;
    Object.assign(part.params, patch);
    this.save();
    this.notify();
  }

  clear() {
    if (!this.board.parts.length) return;
    this.checkpoint();
    this.board = { parts: [], wires: [] };
    this.project = null;
    this.selection = null;
    this.changed();
  }

  repair(id?: string) {
    if (id) this.sim.repair(id);
    else this.sim.reset();
    this.notify();
  }

  moved() {
    this.save();
    this.notify();
  }

  private changed() {
    this.sim.setBoard(this.board);
    this.save();
    this.notify();
  }

  private newId(prefix: string): string {
    let id: string;
    do id = `${prefix}${++this.counter}n`;
    while (this.board.parts.some((p) => p.id === id) || this.board.wires.some((w) => w.id === id));
    return id;
  }

  private save() {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify({ project: this.project, board: this.board }));
    } catch {
      // Private mode or full storage: the bench just will not be remembered.
    }
  }

  private restore(): boolean {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) return false;
      const data = JSON.parse(raw) as { project: ProjectId | null; board: Board };
      const ok = data.board.parts.every((p) => p.type in PART_DEFS && Number.isFinite(p.x) && Number.isFinite(p.y) && p.params);
      if (!ok || !data.board.parts.length) return false;
      this.board = { parts: data.board.parts, wires: data.board.wires.filter((w) => w.from && w.to && w.color) };
      this.project = PROJECTS.some((p) => p.id === data.project) ? data.project : null;
      this.sim.setBoard(this.board);
      return true;
    } catch {
      return false;
    }
  }
}
