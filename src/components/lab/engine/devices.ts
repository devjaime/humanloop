import type { LabEventCode, Params, PartType, View } from "./types.ts";

// Electrical and mechanical behaviour of every component. Terminals are
// addressed by their index in the part definition (see parts.ts).

export const DT = 0.00025;
export const MAINS_HZ = 50;
export const MAINS_PEAK = 220 * Math.SQRT2;
/** Steps in one mains cycle: the window used for mean and RMS readings. */
export const WINDOW = Math.round(1 / (MAINS_HZ * DT));

export interface Env {
  /** App buttons pressed on any phone on the bench. */
  app: boolean[];
  /** A controller is running, so the phone shows as connected. */
  online: boolean;
  /** Bench master switch: without it the mains and the batteries deliver nothing. */
  power: boolean;
}

export interface Ctx {
  time: number;
  env: Env;
  /** Conductance between two terminals. */
  g(a: number, b: number, siemens: number): void;
  /** Ideal current source pushing amps through the device from a to b. */
  i(a: number, b: number, amps: number): void;
  /** Voltage between two terminals in the latest solution. */
  v(a: number, b: number): number;
  /** Current entering the device through a terminal. */
  cur(a: number): number;
  emit(code: LabEventCode): void;
}

export interface Device {
  burnt: boolean;
  stamp(ctx: Ctx): void;
  /** Re-evaluates piecewise-linear regions; true when the circuit must be solved again. */
  flip?(ctx: Ctx): boolean;
  step(ctx: Ctx): void;
  view(): View;
  action?(name: string, ctx: Ctx): void;
}

const CLOSED = 100;
const clamp = (x: number, lo = 0, hi = 1) => (x < lo ? lo : x > hi ? hi : x);
const r2 = (x: number) => Math.round(x * 100) / 100;
const r3 = (x: number) => Math.round(x * 1000) / 1000;

/** Mean and RMS over one mains cycle. */
class Meter {
  mean = 0;
  rms = 0;
  private n = 0;
  private s = 0;
  private q = 0;
  add(x: number): boolean {
    this.s += x;
    this.q += x * x;
    if (++this.n < WINDOW) return false;
    this.mean = this.s / this.n;
    this.rms = Math.sqrt(this.q / this.n);
    this.n = this.s = this.q = 0;
    return true;
  }
}

/** Voltage source with series resistance, as conductance plus current source. */
function source(ctx: Ctx, p: number, n: number, volts: number, ohms: number) {
  ctx.g(p, n, 1 / ohms);
  ctx.i(p, n, -volts / ohms);
}

/** Trips after the stress lasts 1 ms, so a single odd sample burns nothing. */
class Stress {
  private t = 0;
  hit(over: boolean): boolean {
    this.t = over ? this.t + DT : 0;
    return this.t > 0.001;
  }
}

const idle = (view: () => View): Device => ({ burnt: false, stamp() {}, step() {}, view });

function mains(p: Params): Device {
  let heat = 0;
  let tripped = false;
  const load = new Meter();
  return {
    burnt: false,
    stamp(ctx) {
      if (p.on && ctx.env.power) source(ctx, 0, 1, MAINS_PEAK * Math.sin(2 * Math.PI * MAINS_HZ * ctx.time), 0.35);
    },
    step(ctx) {
      const i = ctx.cur(0);
      load.add(i);
      if (!p.on) return;
      // C10 curve: magnetic trip on shorts, thermal trip on sustained overload.
      heat += ((i / 11.3) ** 2 - heat) * (DT / 2);
      if (Math.abs(i) > 80 || heat > 1) {
        p.on = false;
        tripped = true;
        heat = 0;
        ctx.emit("breakerTrip");
      }
    },
    view: () => ({ on: !!p.on, tripped, amps: r2(load.rms) }),
    action(name, ctx) {
      if (name !== "main") return;
      p.on = !p.on;
      tripped = false;
      ctx.emit("switchClick");
    },
  };
}

function psu(volts: number, maxAmps: number): Device {
  const input = new Meter();
  const out = new Meter();
  const stress = new Stress();
  let ramp = 0;
  let limiting = false;
  let overload = 0;
  let off = 0;
  let rin = 1e5;
  const dev: Device = {
    burnt: false,
    stamp(ctx) {
      if (dev.burnt) return;
      ctx.g(0, 1, 1 / rin);
      if (ramp <= 0) {
        ctx.g(3, 2, 1e-4);
      } else if (limiting) {
        ctx.i(3, 2, -maxAmps);
        ctx.g(3, 2, 1e-4);
      } else {
        source(ctx, 3, 2, volts * ramp, 0.05);
      }
    },
    flip(ctx) {
      if (dev.burnt || ramp <= 0) return false;
      const v = ctx.v(3, 2);
      const next = limiting ? v < volts * ramp : (volts * ramp - v) / 0.05 > maxAmps;
      if (next === limiting) return false;
      limiting = next;
      return true;
    },
    step(ctx) {
      if (dev.burnt) return;
      if (stress.hit(Math.abs(ctx.v(3, 2)) > volts + 15)) {
        dev.burnt = true;
        ctx.emit("overvoltage");
        return;
      }
      const w = out.add(-ctx.cur(3));
      if (input.add(ctx.v(0, 1)) && w) {
        const watts = 0.3 + (Math.max(0, out.mean) * volts * ramp) / 0.85;
        rin = clamp((input.rms * input.rms) / watts, 200, 1e6);
      }
      // Hiccup protection: shut down on a short and retry one second later.
      if (off > 0) {
        off -= DT;
        return;
      }
      const powered = input.rms > 90;
      ramp = clamp(ramp + (powered ? DT / 0.05 : -DT / 0.05));
      overload = limiting ? overload + DT : 0;
      if (overload > 0.08) {
        overload = 0;
        ramp = 0;
        limiting = false;
        off = 1.2;
        ctx.emit("psuShort");
      }
    },
    view: () => ({ on: ramp > 0.9 && !limiting, fault: off > 0, amps: r2(Math.max(0, out.mean)), burnt: dev.burnt }),
  };
  return dev;
}

function battery9(): Device {
  const out = new Meter();
  const stress = new Stress();
  let heat = 0;
  const dev: Device = {
    burnt: false,
    stamp(ctx) {
      if (!dev.burnt && ctx.env.power) source(ctx, 0, 1, 9, 1.5);
    },
    step(ctx) {
      if (dev.burnt) return;
      const i = -ctx.cur(0);
      out.add(i);
      const before = heat;
      heat += (Math.abs(i) / 2 - heat) * (DT / 2);
      if (before < 1 && heat >= 1) ctx.emit("batteryHot");
      if (stress.hit(Math.abs(ctx.v(0, 1)) > 20)) {
        dev.burnt = true;
        ctx.emit("overvoltage");
      }
    },
    view: () => ({ heat: r2(clamp(heat / 2)), burnt: dev.burnt }),
  };
  return dev;
}

// esp32 terminals: 0 5V, 1 GND, 2 3V3, 3–6 IN, 7–10 OUT
function esp32(p: Params): Device {
  const stress = new Stress();
  const outs = [false, false, false, false];
  const holds = [0, 0, 0, 0];
  const ins = [0, 0, 0, 0];
  let up = 0;
  let low = 0;
  const BOOT = 0.8;
  const dev: Device = {
    burnt: false,
    stamp(ctx) {
      if (dev.burnt) return;
      const powered = up > 0;
      ctx.g(0, 1, powered ? 1 / 62 : 1e-3);
      if (powered) source(ctx, 2, 1, 3.3, 0.5);
      else ctx.g(2, 1, 1e-4);
      for (let k = 0; k < 4; k++) {
        ctx.g(3 + k, 1, 1 / 45000);
        if (up >= BOOT) source(ctx, 7 + k, 1, outs[k] ? 3.3 : 0, 30);
        else ctx.g(7 + k, 1, 1e-6);
      }
    },
    step(ctx) {
      if (dev.burnt) return;
      let over = Math.abs(ctx.v(0, 1)) > 15;
      for (let k = 0; k < 4; k++) {
        ins[k] += (ctx.v(3 + k, 1) - ins[k]) * 0.1;
        over = over || Math.abs(ctx.v(3 + k, 1)) > 4.5 || Math.abs(ctx.v(7 + k, 1)) > 4.5;
      }
      if (stress.hit(over)) {
        dev.burnt = true;
        outs.fill(false);
        up = 0;
        ctx.emit("overvoltage");
        return;
      }
      low = ctx.v(0, 1) > 4.2 ? 0 : low + DT;
      if (low > 0.003) {
        if (up >= BOOT && ctx.env.power) ctx.emit("brownout");
        up = 0;
        outs.fill(false);
        holds.fill(0);
        return;
      }
      if (low > 0) return;
      const before = up;
      up = Math.min(up + DT, BOOT + 1);
      if (up < BOOT) return;
      if (before < BOOT) ctx.emit("boot");
      ctx.env.online = true;
      const want = [false, false, false, false];
      for (const rule of p.rules ?? []) {
        const ch = Number(rule.source.slice(-1)) - 1;
        const isApp = rule.source.startsWith("APP");
        const active = isApp ? !!ctx.env.app[ch] === rule.above : ins[ch] > rule.threshold === rule.above;
        const o = Number(rule.out.slice(-1)) - 1;
        if (!active) continue;
        want[o] = true;
        if (rule.hold > 0) holds[o] = Math.max(holds[o], rule.hold);
      }
      for (let k = 0; k < 4; k++) {
        if (!want[k] && holds[k] > 0) holds[k] = Math.max(0, holds[k] - DT);
        outs[k] = want[k] || holds[k] > 0;
      }
    },
    view: () => ({
      power: up > 0,
      ready: up >= BOOT,
      burnt: dev.burnt,
      o0: outs[0],
      o1: outs[1],
      o2: outs[2],
      o3: outs[3],
      i0: r2(ins[0]),
      i1: r2(ins[1]),
      i2: r2(ins[2]),
      i3: r2(ins[3]),
    }),
  };
  return dev;
}

// relay terminals: 0 VCC, 1 GND, 2 IN, 3 NC, 4 COM, 5 NO
function relay(): Device {
  const stress = new Stress();
  let coil = false;
  let arm = 0;
  const dev: Device = {
    burnt: false,
    stamp(ctx) {
      if (arm < 0.1) ctx.g(4, 3, CLOSED);
      if (arm > 0.9) ctx.g(4, 5, CLOSED);
      if (dev.burnt) return;
      ctx.g(2, 1, 1e-4);
      ctx.g(0, 1, coil ? 1 / 70 : 1e-3);
    },
    step(ctx) {
      if (!dev.burnt) {
        if (stress.hit(Math.abs(ctx.v(0, 1)) > 8 || Math.abs(ctx.v(2, 1)) > 8)) {
          dev.burnt = true;
          ctx.emit("overvoltage");
        }
        coil = !dev.burnt && ctx.v(0, 1) > 3.8 && ctx.v(2, 1) > 2;
      }
      const before = arm;
      arm = clamp(arm + (coil ? DT : -DT) / 0.008);
      if ((before < 0.9 && arm >= 0.9) || (before > 0.1 && arm <= 0.1)) ctx.emit("relayClick");
    },
    view: () => ({ arm: r2(arm), coil, burnt: dev.burnt }),
  };
  return dev;
}

// dimmer terminals: 0 L, 1 N, 2 OUT. Phase-cut (leading edge) triac.
function dimmer(p: Params): Device {
  const line = new Meter();
  let since = 1;
  let last = 0;
  let fire = false;
  return {
    burnt: false,
    stamp(ctx) {
      ctx.g(0, 1, 1e-5);
      if (fire) ctx.g(0, 2, 50);
    },
    step(ctx) {
      const v = ctx.v(0, 1);
      line.add(v);
      since = v > 0 !== last > 0 ? 0 : since + DT;
      last = v;
      const level = p.level ?? 0;
      fire = level > 0.03 && Math.abs(v) > 0.5 && since >= (1 - level) * 0.0092;
    },
    view: () => ({ level: r2(p.level ?? 0), on: line.rms > 90 }),
  };
}

function toggle(p: Params, stamp: (ctx: Ctx, on: boolean) => void): Device {
  let pos = p.on ? 1 : 0;
  return {
    burnt: false,
    stamp: (ctx) => stamp(ctx, !!p.on),
    step() {
      pos += ((p.on ? 1 : 0) - pos) * (DT / 0.03);
    },
    view: () => ({ on: !!p.on, pos: r2(pos) }),
    action(name, ctx) {
      if (name !== "main") return;
      p.on = !p.on;
      ctx.emit("switchClick");
    },
  };
}

function button(): Device {
  let down = false;
  return {
    burnt: false,
    stamp(ctx) {
      if (down) ctx.g(0, 1, CLOSED);
    },
    step() {},
    view: () => ({ down }),
    action(name, ctx) {
      if (name !== "press" && name !== "release") return;
      const next = name === "press";
      if (next !== down) ctx.emit("switchClick");
      down = next;
    },
  };
}

function resistor(p: Params): Device {
  let heat = 0;
  const dev: Device = {
    burnt: false,
    stamp(ctx) {
      if (!dev.burnt) ctx.g(0, 1, 1 / Math.max(1, p.value ?? 220));
    },
    step(ctx) {
      if (dev.burnt) return;
      const v = ctx.v(0, 1);
      // Quarter-watt part: survives brief overloads, burns on sustained ones.
      heat += ((v * v) / Math.max(1, p.value ?? 220) / 0.25 - heat) * (DT / 0.8);
      if (heat > 3) {
        dev.burnt = true;
        ctx.emit("resistorBurnt");
      }
    },
    view: () => ({ heat: r2(clamp(heat / 3)), burnt: dev.burnt, value: p.value ?? 220 }),
  };
  return dev;
}

/** Junction: open below the forward voltage, small resistance above it. */
function junction(vf: number, rs: number) {
  let on = false;
  return {
    stamp(ctx: Ctx) {
      if (on) {
        ctx.g(0, 1, 1 / rs);
        ctx.i(0, 1, -vf / rs);
      } else ctx.g(0, 1, 1e-8);
    },
    flip(ctx: Ctx): boolean {
      const next = ctx.v(0, 1) > vf;
      if (next === on) return false;
      on = next;
      return true;
    },
  };
}

export const LED_VF: Record<NonNullable<Params["color"]>, number> = { red: 1.9, yellow: 2.1, green: 2.3, blue: 3, white: 3 };

function led(p: Params): Device {
  const stress = new Stress();
  let color = p.color ?? "red";
  let j = junction(LED_VF[color], 10);
  let heat = 0;
  let glow = 0;
  const dev: Device = {
    burnt: false,
    stamp(ctx) {
      if ((p.color ?? "red") !== color) {
        color = p.color ?? "red";
        j = junction(LED_VF[color], 10);
      }
      if (!dev.burnt) j.stamp(ctx);
    },
    flip: (ctx) => !dev.burnt && j.flip(ctx),
    step(ctx) {
      const i = dev.burnt ? 0 : Math.max(0, ctx.cur(0));
      glow += (clamp(i / 0.018, 0, 1.6) - glow) * (DT / 0.02);
      if (dev.burnt) return;
      heat += ((i / 0.05) ** 2 - heat) * (DT / 0.4);
      if (heat > 1.2 || stress.hit(Math.abs(ctx.v(0, 1)) > 40)) {
        dev.burnt = true;
        ctx.emit("ledBurnt");
      }
    },
    view: () => ({ glow: r2(Math.sqrt(glow)), burnt: dev.burnt, color: p.color ?? "red" }),
  };
  return dev;
}

/** 60 W filament: resistance and light follow the filament temperature. */
function lamp(): Device {
  let temp = 300;
  let r = 58;
  return {
    burnt: false,
    stamp: (ctx) => ctx.g(0, 1, 1 / r),
    step(ctx) {
      const v = ctx.v(0, 1);
      // Gas-filled bulb: mostly radiation, plus convection that cools it once dim.
      const lost = 54 * (temp / 2700) ** 4 + (6 * (temp - 300)) / 2400;
      temp += (((v * v) / r - lost) * DT) / 0.006;
      const next = 58 * (temp / 300) ** 1.2;
      // Skip negligible changes so the solver can reuse its factorization.
      if (Math.abs(next - r) > r * 0.004) r = next;
    },
    view: () => ({ glow: r2(clamp((temp - 900) / 1800) ** 2), temp: Math.round(temp / 20) * 20 }),
  };
}

function ledbulb(): Device {
  const meter = new Meter();
  let glow = 0;
  return {
    burnt: false,
    stamp: (ctx) => ctx.g(0, 1, 1 / 5378),
    step(ctx) {
      meter.add(ctx.v(0, 1));
      glow += (clamp((meter.rms - 50) / 165) - glow) * (DT / 0.06);
    },
    view: () => ({ glow: r2(glow) }),
  };
}

function strip(p: Params): Device {
  const j = junction(8.4, 3.6);
  const stress = new Stress();
  let glow = 0;
  const dev: Device = {
    burnt: false,
    stamp(ctx) {
      if (!dev.burnt) j.stamp(ctx);
    },
    flip: (ctx) => !dev.burnt && j.flip(ctx),
    step(ctx) {
      const i = dev.burnt ? 0 : ctx.cur(0);
      glow += (clamp(i) - glow) * (DT / 0.03);
      if (!dev.burnt && stress.hit(Math.abs(ctx.v(0, 1)) > 18)) {
        dev.burnt = true;
        ctx.emit("overvoltage");
      }
    },
    view: () => ({ glow: r2(glow), burnt: dev.burnt, color: p.color ?? "white" }),
  };
  return dev;
}

function fan(): Device {
  const stress = new Stress();
  let w = 0;
  let angle = 0;
  let conducting = true;
  const dev: Device = {
    burnt: false,
    stamp(ctx) {
      if (dev.burnt || !conducting) return;
      ctx.g(0, 1, 1 / 12);
      ctx.i(0, 1, (-0.0336 * w) / 12);
    },
    step(ctx) {
      const v = ctx.v(0, 1);
      const i = dev.burnt || !conducting ? 0 : ctx.cur(0);
      // Brushless fans ignore reversed polarity.
      conducting = v > -0.2;
      w = Math.max(0, w + ((0.0336 * i - 1.6e-7 * w * w - 2e-5 * Math.sign(w)) / 2e-4) * DT);
      // Slowed down on purpose: real speed would look frozen on a 60 Hz screen.
      angle = (angle + w * DT * 8) % 360;
      if (!dev.burnt && stress.hit(v > 18)) {
        dev.burnt = true;
        ctx.emit("overvoltage");
      }
    },
    view: () => ({ angle: Math.round(angle), speed: r2(clamp(w / 250)), rpm: Math.round((w * 9.55) / 10) * 10, burnt: dev.burnt }),
  };
  return dev;
}

/** 12 V tubular motor: polarity sets the direction, limit switches stop it. */
function blind(): Device {
  const stress = new Stress();
  let pos = 0;
  let w = 0;
  let open = false;
  const dev: Device = {
    burnt: false,
    stamp(ctx) {
      if (dev.burnt || open) return;
      ctx.g(0, 1, 0.1);
      ctx.i(0, 1, -0.84 * w);
    },
    step(ctx) {
      const v = ctx.v(0, 1);
      open = (pos >= 1 && v > 0.1) || (pos <= 0 && v < -0.1);
      const drive = dev.burnt || open ? 0 : v / 12;
      w += (drive - w) * (DT / 0.15);
      pos = clamp(pos + (w * DT) / 5);
      if (!dev.burnt && stress.hit(Math.abs(v) > 18)) {
        dev.burnt = true;
        ctx.emit("overvoltage");
      }
    },
    view: () => ({ pos: r3(pos), moving: Math.abs(w) > 0.05 && pos > 0 && pos < 1, burnt: dev.burnt }),
  };
  return dev;
}

function lock(): Device {
  const stress = new Stress();
  let x = 0;
  let vel = 0;
  let pulled = false;
  const dev: Device = {
    burnt: false,
    stamp(ctx) {
      if (!dev.burnt) ctx.g(0, 1, 1 / 24);
    },
    step(ctx) {
      const v = Math.abs(ctx.v(0, 1));
      const next = !dev.burnt && v > (pulled ? 5 : 8);
      if (next !== pulled) ctx.emit("lockClick");
      pulled = next;
      // Spring-loaded plunger that bounces against its stops.
      vel += (8000 * ((pulled ? 1 : 0) - x) - 70 * vel) * DT;
      x += vel * DT;
      if (x < 0 || x > 1) {
        x = clamp(x);
        vel *= -0.3;
      }
      if (!dev.burnt && stress.hit(v > 20)) {
        dev.burnt = true;
        ctx.emit("overvoltage");
      }
    },
    view: () => ({ bolt: r2(x), pulled, burnt: dev.burnt }),
  };
  return dev;
}

function siren(): Device {
  const stress = new Stress();
  let on = false;
  let phase = 0;
  const dev: Device = {
    burnt: false,
    stamp(ctx) {
      if (!dev.burnt) ctx.g(0, 1, on ? 1 / 60 : 1e-4);
    },
    step(ctx) {
      const v = ctx.v(0, 1);
      on = !dev.burnt && v > 6;
      phase = on ? (phase + DT * 1.6) % 1 : 0;
      if (!dev.burnt && stress.hit(Math.abs(v) > 20)) {
        dev.burnt = true;
        ctx.emit("overvoltage");
      }
    },
    view: () => ({ on, phase: r2(phase), burnt: dev.burnt }),
  };
  return dev;
}

/** Three-pin module (VCC, OUT, GND) with a buffered output. */
function sensor(opts: {
  idleOhms: number;
  minV: number;
  maxV: number;
  out: () => number;
  ohms: number;
  step: (powered: boolean, ctx: Ctx) => void;
  view: () => View;
  action?: Device["action"];
}): Device {
  const stress = new Stress();
  let powered = false;
  const dev: Device = {
    burnt: false,
    stamp(ctx) {
      if (dev.burnt) return;
      ctx.g(0, 2, 1 / opts.idleOhms);
      if (powered) source(ctx, 1, 2, opts.out(), opts.ohms);
      else ctx.g(1, 2, 1e-6);
    },
    step(ctx) {
      const v = ctx.v(0, 2);
      if (!dev.burnt && stress.hit(v > opts.maxV || v < -opts.maxV)) {
        dev.burnt = true;
        ctx.emit("overvoltage");
      }
      powered = !dev.burnt && v > opts.minV;
      opts.step(powered, ctx);
    },
    view: () => ({ ...opts.view(), powered, burnt: dev.burnt }),
    action: opts.action,
  };
  return dev;
}

function pir(): Device {
  let walk = -1;
  let hold = 0;
  return sensor({
    idleOhms: 50000,
    minV: 4.2,
    maxV: 22,
    ohms: 1000,
    out: () => (hold > 0 ? 3.3 : 0),
    step(powered) {
      if (walk >= 0) {
        walk += DT / 3.5;
        if (walk > 1) walk = -1;
      }
      hold = powered ? (walk > 0.15 && walk < 0.85 ? 2 : Math.max(0, hold - DT)) : 0;
    },
    view: () => ({ walk: r3(walk), active: hold > 0 }),
    action(name) {
      if (name === "main") walk = 0;
    },
  });
}

function temp(p: Params): Device {
  return sensor({
    idleOhms: 100000,
    minV: 2.7,
    maxV: 6.5,
    ohms: 100,
    out: () => 0.5 + 0.01 * (p.temp ?? 22),
    step() {},
    view: () => ({ temp: Math.round((p.temp ?? 22) * 10) / 10 }),
  });
}

/** Light-dependent resistor over a 10 kΩ divider: purely passive. */
function ldr(p: Params): Device {
  const ohms = () => 10 ** (5.3 - 2.9 * (p.level ?? 0));
  return {
    burnt: false,
    stamp(ctx) {
      ctx.g(0, 1, 1 / ohms());
      ctx.g(1, 2, 1e-4);
    },
    step() {},
    view: () => ({ level: r2(p.level ?? 0) }),
  };
}

function gas(p: Params): Device {
  let smoke = 0;
  return sensor({
    idleOhms: 33,
    minV: 4.2,
    maxV: 8,
    ohms: 1000,
    out: () => (smoke > 0.4 ? 3.3 : 0),
    step() {
      smoke += ((p.on ? 1 : 0) - smoke) * (DT / 1.5);
    },
    view: () => ({ smoke: r2(smoke), on: !!p.on, alarm: smoke > 0.4 }),
    action(name) {
      if (name === "main") p.on = !p.on;
    },
  });
}

/** Magnetic door contact: closed while the door is shut. `on` means open door. */
function reed(p: Params): Device {
  let angle = p.on ? 1 : 0;
  let vel = 0;
  return {
    burnt: false,
    stamp(ctx) {
      if (angle < 0.08) ctx.g(0, 1, CLOSED);
    },
    step() {
      vel += (60 * ((p.on ? 1 : 0) - angle) - 11 * vel) * DT;
      angle += vel * DT;
      if (angle < 0) {
        angle = 0;
        vel *= -0.35;
      }
    },
    view: () => ({ angle: r3(angle), closed: angle < 0.08 }),
    action(name) {
      if (name === "main") p.on = !p.on;
    },
  };
}

function leak(p: Params): Device {
  let water = p.on ? 1 : 0;
  return {
    burnt: false,
    stamp(ctx) {
      if (water > 0.3) ctx.g(0, 1, 1 / 8000);
    },
    step() {
      water += ((p.on ? 1 : 0) - water) * (DT / 0.5);
    },
    view: () => ({ water: r2(water), on: !!p.on }),
    action(name) {
      if (name === "main") p.on = !p.on;
    },
  };
}

function digits(x: number): string {
  const a = Math.abs(x);
  return x.toFixed(a < 10 ? 3 : a < 100 ? 2 : 1);
}

const OHM_V = 3;
const OHM_R = 10000;

// dmm terminals: 0 COM, 1 V
function dmm(p: Params): Device {
  const meter = new Meter();
  let text = "0.000";
  let unit = "V";
  const amps = () => p.mode === "adc" || p.mode === "aac";
  const dev: Device = {
    burnt: false,
    stamp(ctx) {
      if (amps()) {
        if (!dev.burnt) ctx.g(1, 0, 50);
      } else if (p.mode === "ohm") source(ctx, 1, 0, OHM_V, OHM_R);
      else ctx.g(1, 0, 1e-7);
    },
    step(ctx) {
      if (amps() && !dev.burnt && Math.abs(ctx.cur(1)) > 30) {
        dev.burnt = true;
        ctx.emit("fuseBlown");
      }
      if (!meter.add(amps() ? ctx.cur(1) : ctx.v(1, 0))) return;
      if (p.mode === "ohm") {
        const v = meter.mean;
        const r = (OHM_R * v) / (OHM_V - v);
        if (v > 2.999 || v < -0.001 || meter.rms > 3.01) {
          text = "O.L";
          unit = "Ω";
        } else if (r >= 1000) {
          text = digits(r / 1000);
          unit = "kΩ";
        } else {
          text = r.toFixed(1);
          unit = "Ω";
        }
        return;
      }
      const x = p.mode === "vdc" || p.mode === "adc" ? meter.mean : meter.rms;
      const small = amps() && Math.abs(x) < 1;
      const shown = small ? x * 1000 : x;
      text = small ? shown.toFixed(1) : digits(Math.abs(shown) < 0.0005 ? 0 : shown);
      if (small && Math.abs(shown) < 0.05) text = "0.0";
      unit = small ? "mA" : amps() ? "A" : "V";
    },
    view: () => ({ text: dev.burnt && amps() ? "FUSE" : text, unit, mode: p.mode ?? "vdc", burnt: dev.burnt }),
  };
  return dev;
}

const SCOPE_N = 4096;
/** Screen area of the oscilloscope artwork: 10 × 8 divisions. */
export const SCOPE_SCREEN = { w: 200, h: 120 };

// scope terminals: 0 CH1, 1 CH2, 2 GND
function scope(p: Params): Device {
  const buf = [new Float32Array(SCOPE_N), new Float32Array(SCOPE_N)];
  let head = 0;
  let frozen = true;
  const at = (ch: number, back: number) => buf[ch][(head - 1 - back + SCOPE_N * 2) % SCOPE_N];

  const trace = (ch: number, start: number, span: number, div: number) => {
    const { w, h } = SCOPE_SCREEN;
    const points = Math.min(240, Math.ceil(span));
    let d = "";
    for (let k = 0; k <= points; k++) {
      const pos = start - (k / points) * span;
      const i = Math.floor(pos);
      const f = pos - i;
      const v = at(ch, i) * (1 - f) + at(ch, i + 1) * f;
      const y = clamp(h / 2 - (v / div) * (h / 8), 1, h - 1);
      d += `${k ? "L" : "M"}${((k / points) * w).toFixed(1)} ${y.toFixed(1)}`;
    }
    return d;
  };

  const stats = (ch: number) => {
    let lo = Infinity;
    let hi = -Infinity;
    for (let k = 0; k < 400; k++) {
      const v = at(ch, k);
      if (v < lo) lo = v;
      if (v > hi) hi = v;
    }
    return { lo, hi, pp: hi - lo };
  };

  return {
    burnt: false,
    stamp(ctx) {
      ctx.g(0, 2, 1e-6);
      ctx.g(1, 2, 1e-6);
    },
    step(ctx) {
      buf[0][head] = ctx.v(0, 2);
      buf[1][head] = ctx.v(1, 2);
      head = (head + 1) % SCOPE_N;
      frozen = false;
    },
    view() {
      if (frozen) return { on: false, p1: "", p2: "", m1: "", m2: "", hz: "", tdiv: p.tdiv ?? 5, v1: p.v1div ?? 100, v2: p.v2div ?? 100 };
      const span = ((p.tdiv ?? 5) * 10) / (DT * 1000);
      const s = [stats(0), stats(1)];
      const ch = s[0].pp > 0.05 ? 0 : 1;
      const mid = (s[ch].lo + s[ch].hi) / 2;
      // Trigger on the newest rising edge that leaves a full screen after it.
      let start = span;
      let hz = "";
      if (s[ch].pp > 0.05) {
        let found = -1;
        for (let k = Math.ceil(span); k < SCOPE_N - 2 && k < span + 900; k++) {
          const a = at(ch, k + 1);
          const b = at(ch, k);
          if (a < mid && b >= mid) {
            const edge = k + (b - mid) / (b - a);
            if (found < 0) {
              found = edge;
              start = edge;
            } else {
              hz = (1 / ((edge - found) * DT)).toFixed(1);
              break;
            }
          }
        }
      }
      const pp = (x: number) => (x < 0.01 ? "0" : x.toFixed(x < 10 ? 2 : 0));
      return {
        on: true,
        p1: trace(0, start, span, p.v1div ?? 100),
        p2: trace(1, start, span, p.v2div ?? 100),
        m1: pp(s[0].pp),
        m2: pp(s[1].pp),
        hz,
        tdiv: p.tdiv ?? 5,
        v1: p.v1div ?? 100,
        v2: p.v2div ?? 100,
      };
    },
  };
}

function phone(p: Params, env: Env): Device {
  return {
    ...idle(() => {
      const app = p.app ?? [];
      return { a0: !!app[0], a1: !!app[1], a2: !!app[2], a3: !!app[3], online: env.online };
    }),
    action(name) {
      if (!name.startsWith("app:")) return;
      const k = Number(name.slice(4));
      const app = [0, 1, 2, 3].map((j) => !!p.app?.[j]);
      app[k] = !app[k];
      p.app = app;
    },
  };
}

export function createDevice(type: PartType, p: Params, env: Env): Device {
  switch (type) {
    case "mains": return mains(p);
    case "psu12": return psu(12, 3);
    case "psu5": return psu(5, 2);
    case "battery9": return battery9();
    case "esp32": return esp32(p);
    case "phone": return phone(p, env);
    case "relay": return relay();
    case "dimmer": return dimmer(p);
    case "switch": return toggle(p, (ctx, on) => on && ctx.g(0, 1, CLOSED));
    case "switch3": return toggle(p, (ctx, on) => ctx.g(1, on ? 2 : 0, CLOSED));
    case "button": return button();
    case "resistor": return resistor(p);
    case "led": return led(p);
    case "lamp": return lamp();
    case "ledbulb": return ledbulb();
    case "strip": return strip(p);
    case "fan": return fan();
    case "blind": return blind();
    case "lock": return lock();
    case "siren": return siren();
    case "pir": return pir();
    case "temp": return temp(p);
    case "ldr": return ldr(p);
    case "gas": return gas(p);
    case "reed": return reed(p);
    case "leak": return leak(p);
    case "dmm": return dmm(p);
    case "scope": return scope(p);
  }
}
