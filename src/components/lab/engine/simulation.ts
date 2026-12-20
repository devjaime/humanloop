import { createDevice, DT, MAINS_HZ, WINDOW, type Ctx, type Device, type Env } from "./devices.ts";
import { PART_DEFS } from "./parts.ts";
import { SpdSolver } from "./solver.ts";
import type { Board, LabEvent, Part, TerminalRef, View } from "./types.ts";

/** Leakage to the reference node keeps floating circuits solvable (1 GΩ). */
const LEAK = 1e-9;
const MAX_FLIPS = 12;

interface Slot {
  part: Part;
  device: Device;
  base: number;
  ctx: Ctx;
}

export interface WireFlow {
  /** Mean current from the wire's start to its end, in amps. */
  dc: number;
  /** Approximate RMS of the mains-frequency component. */
  ac: number;
}

export class Simulation {
  running = false;
  time = 0;
  readonly env: Env = { app: [], online: false };
  readonly flows = new Map<string, WireFlow>();

  private board: Board = { parts: [], wires: [] };
  private slots: Slot[] = [];
  private byId = new Map<string, Slot>();
  private events: LabEvent[] = [];

  /** Node of every terminal, flat across all parts. */
  private node = new Int32Array(0);
  private solver = new SpdSolver(0);
  private iin = new Float64Array(0);
  private sumDc = new Float64Array(0);
  private sumAc = new Float64Array(0);
  private samples = 0;
  private nets: { wires: { id: string; a: number; b: number }[]; terminals: number[] }[] = [];

  // Stamps recorded during assembly, used afterwards to get terminal currents.
  private stampG: number[] = [];
  private stampI: number[] = [];

  /** Adopts a new board, keeping the state of the parts that are still there. */
  setBoard(board: Board) {
    this.board = board;
    const previous = this.byId;
    this.slots = [];
    this.byId = new Map();
    let base = 0;
    for (const part of board.parts) {
      const old = previous.get(part.id);
      const slot: Slot =
        old && old.part === part
          ? old
          : { part, device: createDevice(part.type, part.params, this.env), base: 0, ctx: null as unknown as Ctx };
      slot.base = base;
      slot.ctx = this.makeCtx(slot);
      base += PART_DEFS[part.type].terminals.length;
      this.slots.push(slot);
      this.byId.set(part.id, slot);
    }
    this.connect(base);
  }

  /** Rebuilds every device: power-cycling the bench also replaces burnt parts' state. */
  reset() {
    this.time = 0;
    this.env.online = false;
    this.byId = new Map();
    this.setBoard(this.board);
  }

  repair(id: string) {
    this.byId.delete(id);
    this.setBoard(this.board);
  }

  view(id: string): View {
    return this.byId.get(id)?.device.view() ?? {};
  }

  action(id: string, name: string) {
    const slot = this.byId.get(id);
    slot?.device.action?.(name, slot.ctx);
  }

  /** Voltage between two terminals at this instant. */
  voltage(a: TerminalRef, b: TerminalRef): number {
    const x = this.solver.x;
    const ia = this.terminalIndex(a);
    const ib = this.terminalIndex(b);
    return ia < 0 || ib < 0 || !x.length ? 0 : x[this.node[ia]] - x[this.node[ib]];
  }

  drainEvents(): LabEvent[] {
    if (!this.events.length) return [];
    const out = this.events;
    this.events = [];
    return out;
  }

  advance(seconds: number) {
    const steps = Math.round(seconds / DT);
    for (let k = 0; k < steps; k++) this.step();
  }

  step() {
    this.time += DT;
    this.env.app = [0, 1, 2, 3].map((k) => this.slots.some((s) => s.part.type === "phone" && s.part.params.app?.[k]));
    this.env.online = false;

    for (let iter = 0; iter < MAX_FLIPS; iter++) {
      this.solver.clear(LEAK);
      this.stampG.length = 0;
      this.stampI.length = 0;
      for (const s of this.slots) s.device.stamp(s.ctx);
      this.solver.solve();
      let flipped = false;
      for (const s of this.slots) if (s.device.flip?.(s.ctx)) flipped = true;
      if (!flipped) break;
    }

    this.terminalCurrents();
    for (const s of this.slots) s.device.step(s.ctx);

    const sign = Math.sin(2 * Math.PI * MAINS_HZ * this.time) >= 0 ? 1 : -1;
    for (let t = 0; t < this.iin.length; t++) {
      this.sumDc[t] += this.iin[t];
      this.sumAc[t] += this.iin[t] * sign;
    }
    if (++this.samples === WINDOW) {
      this.wireFlows();
      this.sumDc.fill(0);
      this.sumAc.fill(0);
      this.samples = 0;
    }
  }

  private terminalIndex(ref: TerminalRef): number {
    const slot = this.byId.get(ref.part);
    if (!slot) return -1;
    const k = PART_DEFS[slot.part.type].terminals.findIndex((t) => t.id === ref.terminal);
    return k < 0 ? -1 : slot.base + k;
  }

  private makeCtx(slot: Slot): Ctx {
    // eslint-disable-next-line @typescript-eslint/no-this-alias
    const sim = this;
    return {
      get time() {
        return sim.time;
      },
      env: sim.env,
      g(a, b, siemens) {
        const na = sim.node[slot.base + a];
        const nb = sim.node[slot.base + b];
        sim.stampG.push(slot.base + a, slot.base + b, siemens);
        if (na === nb) return;
        const { a: m, n } = sim.solver;
        m[na * n + na] += siemens;
        m[nb * n + nb] += siemens;
        m[na * n + nb] -= siemens;
        m[nb * n + na] -= siemens;
      },
      i(a, b, amps) {
        sim.stampI.push(slot.base + a, slot.base + b, amps);
        sim.solver.b[sim.node[slot.base + a]] -= amps;
        sim.solver.b[sim.node[slot.base + b]] += amps;
      },
      v: (a, b) => sim.solver.x[sim.node[slot.base + a]] - sim.solver.x[sim.node[slot.base + b]],
      cur: (a) => sim.iin[slot.base + a],
      emit: (code) => sim.events.push({ code, part: slot.part.id, type: slot.part.type }),
    };
  }

  /** Merges wired terminals into nodes and groups wires by net. */
  private connect(count: number) {
    const parent = Array.from({ length: count }, (_, i) => i);
    const find = (i: number): number => {
      while (parent[i] !== i) i = parent[i] = parent[parent[i]];
      return i;
    };
    const links: { id: string; a: number; b: number }[] = [];
    for (const w of this.board.wires) {
      const a = this.terminalIndex(w.from);
      const b = this.terminalIndex(w.to);
      if (a < 0 || b < 0) continue;
      links.push({ id: w.id, a, b });
      parent[find(a)] = find(b);
    }
    const ids = new Map<number, number>();
    this.node = new Int32Array(count);
    for (let t = 0; t < count; t++) {
      const root = find(t);
      if (!ids.has(root)) ids.set(root, ids.size);
      this.node[t] = ids.get(root)!;
    }
    const byNode = new Map<number, Simulation["nets"][number]>();
    for (const link of links) {
      const n = this.node[link.a];
      if (!byNode.has(n)) byNode.set(n, { wires: [], terminals: [] });
      byNode.get(n)!.wires.push(link);
    }
    for (let t = 0; t < count; t++) byNode.get(this.node[t])?.terminals.push(t);
    this.nets = [...byNode.values()];

    this.solver = new SpdSolver(ids.size);
    this.iin = new Float64Array(count);
    this.sumDc = new Float64Array(count);
    this.sumAc = new Float64Array(count);
    this.samples = 0;
    this.flows.clear();
  }

  private terminalCurrents() {
    const { iin, node, stampG, stampI } = this;
    const x = this.solver.x;
    iin.fill(0);
    for (let k = 0; k < stampG.length; k += 3) {
      const a = stampG[k];
      const b = stampG[k + 1];
      const i = stampG[k + 2] * (x[node[a]] - x[node[b]]);
      iin[a] += i;
      iin[b] -= i;
    }
    for (let k = 0; k < stampI.length; k += 3) {
      iin[stampI[k]] += stampI[k + 2];
      iin[stampI[k + 1]] -= stampI[k + 2];
    }
  }

  /** Wires are ideal, so their currents are shared out as equal resistances. */
  private wireFlows() {
    for (const net of this.nets) {
      const local = new Map(net.terminals.map((t, i) => [t, i]));
      const s = new SpdSolver(net.terminals.length);
      const solve = (sums: Float64Array) => {
        s.clear(1e-9);
        for (const w of net.wires) {
          const a = local.get(w.a)!;
          const b = local.get(w.b)!;
          s.a[a * s.n + a] += 1;
          s.a[b * s.n + b] += 1;
          s.a[a * s.n + b] -= 1;
          s.a[b * s.n + a] -= 1;
        }
        net.terminals.forEach((t, i) => (s.b[i] = -sums[t] / WINDOW));
        return Float64Array.from(s.solve());
      };
      const dc = solve(this.sumDc);
      const ac = solve(this.sumAc);
      for (const w of net.wires) {
        const a = local.get(w.a)!;
        const b = local.get(w.b)!;
        // 1.11: rectified mean to RMS for a sine.
        this.flows.set(w.id, { dc: dc[a] - dc[b], ac: Math.abs(ac[a] - ac[b]) * 1.11 });
      }
    }
  }
}
