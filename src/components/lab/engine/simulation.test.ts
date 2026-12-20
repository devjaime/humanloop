import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { PART_DEFS } from "./parts.ts";
import { Simulation } from "./simulation.ts";
import type { Board, LabEventCode, Params, PartType } from "./types.ts";

// Run with: npm run test:lab

type Spec = [id: string, type: PartType, params?: Params];

/** Builds a running bench from part specs and "part.terminal-part.terminal" wires. */
function bench(parts: Spec[], wires: string[]) {
  const board: Board = {
    parts: parts.map(([id, type, params]) => ({ id, type, x: 0, y: 0, params: { ...structuredClone(PART_DEFS[type].defaults), ...params } })),
    wires: wires.map((w, i) => {
      const [from, to] = w.split(">").map((s) => {
        const [part, terminal] = s.split(".");
        return { part, terminal };
      });
      return { id: `w${i}`, from, to, color: "#000" };
    }),
  };
  const sim = new Simulation();
  sim.setBoard(board);
  const codes: LabEventCode[] = [];
  return {
    sim,
    board,
    codes,
    run(seconds: number) {
      sim.advance(seconds);
      codes.push(...sim.drainEvents().map((e) => e.code));
    },
  };
}

const near = (actual: number, expected: number, tolerance: number) =>
  assert.ok(Math.abs(actual - expected) <= tolerance, `${actual} is not within ${tolerance} of ${expected}`);

describe("DC circuits", () => {
  it("solves a battery, resistor and LED in series", () => {
    const b = bench([["bat", "battery9"], ["r", "resistor", { value: 470 }], ["led", "led", { color: "red" }]], ["bat.+>r.1", "r.2>led.+", "led.->bat.-"]);
    b.run(0.5);
    // (9 − 1.9) / (470 + 10 + 1.5)
    near(b.sim.flows.get("w0")!.dc, 0.01475, 0.0002);
    near(b.sim.flows.get("w2")!.dc, 0.01475, 0.0002);
    assert.ok(Number(b.sim.view("led").glow) > 0.7);
    assert.deepEqual(b.codes, []);
  });

  it("burns an LED wired without a resistor", () => {
    const b = bench([["bat", "battery9"], ["led", "led"]], ["bat.+>led.+", "led.->bat.-"]);
    b.run(0.5);
    assert.equal(b.sim.view("led").burnt, true);
    assert.deepEqual(b.codes, ["ledBurnt"]);
    near(b.sim.flows.get("w0")!.dc, 0, 1e-6);
    b.sim.repair("led");
    assert.equal(b.sim.view("led").burnt, false);
  });

  it("keeps a reversed LED dark", () => {
    const b = bench([["bat", "battery9"], ["r", "resistor"], ["led", "led"]], ["bat.+>r.1", "r.2>led.-", "led.+>bat.-"]);
    b.run(0.5);
    assert.equal(b.sim.view("led").glow, 0);
  });

  it("splits the current between parallel branches", () => {
    const b = bench(
      [["bat", "battery9"], ["r1", "resistor", { value: 1000 }], ["r2", "resistor", { value: 1000 }]],
      ["bat.+>r1.1", "r1.1>r2.1", "r1.2>bat.-", "r2.2>r1.2"],
    );
    b.run(0.1);
    near(b.sim.flows.get("w0")!.dc, 0.01795, 0.0002);
    near(b.sim.flows.get("w1")!.dc, 0.00897, 0.0002);
  });
});

describe("mains circuits", () => {
  it("reads 220 V RMS and lights a 60 W filament lamp", () => {
    const b = bench(
      [["m", "mains"], ["sw", "switch", { on: true }], ["lamp", "lamp"], ["v", "dmm", { mode: "vac" }]],
      ["m.L>sw.1", "sw.2>lamp.1", "lamp.2>m.N", "v.V>lamp.1", "v.COM>lamp.2"],
    );
    b.run(1.5);
    near(Number(b.sim.view("v").text), 220, 1.5);
    near(b.sim.flows.get("w0")!.ac, 0.273, 0.02);
    assert.ok(Number(b.sim.view("lamp").glow) > 0.8);
    b.sim.action("sw", "main");
    b.run(1);
    assert.equal(b.sim.view("lamp").glow, 0);
  });

  it("cuts every source with the bench master switch and lets the lamp cool down", () => {
    const b = bench([["m", "mains"], ["lamp", "lamp"]], ["m.L>lamp.1", "lamp.2>m.N"]);
    b.run(1);
    b.sim.env.power = false;
    b.run(0.03);
    const cooling = Number(b.sim.view("lamp").temp);
    assert.ok(cooling > 900 && cooling < 2650);
    b.run(1.5);
    assert.equal(b.sim.view("lamp").glow, 0);
    near(b.sim.flows.get("w0")!.ac, 0, 1e-6);
  });

  it("warms the filament gradually", () => {
    const b = bench([["m", "mains"], ["lamp", "lamp"]], ["m.L>lamp.1", "lamp.2>m.N"]);
    b.run(0.02);
    const early = Number(b.sim.view("lamp").temp);
    b.run(1);
    assert.ok(early > 300 && early < Number(b.sim.view("lamp").temp) - 300);
    near(Number(b.sim.view("lamp").temp), 2700, 120);
  });

  it("trips the breaker on a short circuit and can be reset", () => {
    const b = bench([["m", "mains"]], ["m.L>m.N"]);
    b.run(0.05);
    assert.deepEqual(b.codes, ["breakerTrip"]);
    assert.equal(b.sim.view("m").on, false);
    b.board.wires = [];
    b.sim.setBoard(b.board);
    b.sim.action("m", "main");
    b.run(0.2);
    assert.equal(b.sim.view("m").on, true);
  });

  it("switches a lamp from two three-way switches", () => {
    const b = bench(
      [["m", "mains"], ["a", "switch3"], ["b", "switch3"], ["lamp", "ledbulb"]],
      ["m.L>a.COM", "a.A>b.A", "a.B>b.B", "b.COM>lamp.1", "lamp.2>m.N"],
    );
    const lit = () => {
      b.run(0.6);
      return Number(b.sim.view("lamp").glow) > 0.5;
    };
    assert.equal(lit(), true);
    b.sim.action("a", "main");
    assert.equal(lit(), false);
    b.sim.action("b", "main");
    assert.equal(lit(), true);
  });

  it("dims with phase control", () => {
    const at = (level: number) => {
      const b = bench(
        [["m", "mains"], ["d", "dimmer", { level }], ["lamp", "lamp"], ["v", "dmm", { mode: "vac" }]],
        ["m.L>d.L", "m.N>d.N", "d.OUT>lamp.1", "lamp.2>m.N", "v.V>lamp.1", "v.COM>lamp.2"],
      );
      b.run(1.5);
      return Number(b.sim.view("v").text);
    };
    // Half a half-cycle carries half the power: 220 / √2.
    near(at(0.46), 155, 12);
    near(at(1), 220, 3);
    assert.ok(at(0.2) < 70);
    assert.ok(at(0) < 1);
  });

  it("shows a 50 Hz, 622 Vpp trace on the oscilloscope", () => {
    const b = bench([["m", "mains"], ["s", "scope"]], ["m.L>s.CH1", "m.N>s.GND"]);
    b.run(0.4);
    const v = b.sim.view("s");
    near(Number(v.hz), 50, 0.2);
    near(Number(v.m1), 622, 3);
    assert.ok(String(v.p1).startsWith("M0.0 60.0"), "trace starts at the rising zero crossing");
  });
});

describe("power supplies and protections", () => {
  it("delivers 12 V and runs the fan up to speed with inertia", () => {
    const b = bench(
      [["m", "mains"], ["p", "psu12"], ["fan", "fan"], ["v", "dmm"]],
      ["m.L>p.L", "m.N>p.N", "p.+>fan.+", "p.->fan.-", "v.V>p.+", "v.COM>p.-"],
    );
    b.run(0.4);
    const early = Number(b.sim.view("fan").speed);
    b.run(6);
    near(Number(b.sim.view("v").text), 12, 0.1);
    assert.ok(early < 0.6 && Number(b.sim.view("fan").speed) > 0.9);
  });

  it("protects a shorted supply instead of feeding it forever", () => {
    const b = bench([["m", "mains"], ["p", "psu5"]], ["m.L>p.L", "m.N>p.N", "p.+>p.-"]);
    b.run(0.5);
    assert.equal(b.codes[0], "psuShort");
    assert.equal(b.sim.view("p").fault, true);
  });

  it("destroys a 12 V part connected to the mains", () => {
    const b = bench([["m", "mains"], ["fan", "fan"]], ["m.L>fan.+", "m.N>fan.-"]);
    b.run(0.1);
    assert.equal(b.sim.view("fan").burnt, true);
    assert.equal(b.codes[0], "overvoltage");
  });

  it("blows the multimeter fuse when measuring amps across the mains", () => {
    const b = bench([["m", "mains"], ["a", "dmm", { mode: "aac" }]], ["m.L>a.V", "m.N>a.COM"]);
    b.run(0.1);
    assert.ok(b.codes.includes("fuseBlown"));
    assert.equal(b.sim.view("a").text, "FUSE");
  });
});

describe("multimeter", () => {
  it("measures resistance, open and closed circuits", () => {
    const b = bench([["o", "dmm", { mode: "ohm" }], ["r", "resistor", { value: 4700 }]], ["o.V>r.1", "o.COM>r.2"]);
    b.run(0.1);
    assert.equal(b.sim.view("o").text, "4.700");
    assert.equal(b.sim.view("o").unit, "kΩ");
    const open = bench([["o", "dmm", { mode: "ohm" }]], []);
    open.run(0.1);
    assert.equal(open.sim.view("o").text, "O.L");
  });
});

describe("smart-home automation", () => {
  const CONTROLLER: Spec[] = [["m", "mains"], ["p", "psu5"], ["c", "esp32"]];
  const POWER = ["m.L>p.L", "m.N>p.N", "p.+>c.5V", "p.->c.GND"];

  it("turns a mains lamp on with motion and off after the hold time", () => {
    const b = bench(
      [
        ["m", "mains"],
        ["p", "psu5"],
        ["c", "esp32", { rules: [{ source: "IN1", above: true, threshold: 1.6, out: "OUT1", hold: 3 }] }],
        ["pir", "pir"],
        ["k", "relay"],
        ["lamp", "ledbulb"],
      ],
      [
        ...POWER,
        "p.+>pir.VCC", "p.->pir.GND", "pir.OUT>c.IN1",
        "p.+>k.VCC", "p.->k.GND", "c.OUT1>k.IN",
        "m.L>k.COM", "k.NO>lamp.1", "lamp.2>m.N",
      ],
    );
    b.run(2);
    assert.equal(b.sim.view("c").ready, true);
    assert.equal(b.sim.view("lamp").glow, 0);
    b.sim.action("pir", "main");
    b.run(1.5);
    assert.ok(Number(b.sim.view("lamp").glow) > 0.9);
    b.run(10);
    assert.equal(b.sim.view("lamp").glow, 0);
    assert.deepEqual(b.codes, ["boot", "relayClick", "relayClick"]);
  });

  it("reports a brownout only when the supply is lost, not when the bench is switched off", () => {
    const b = bench(CONTROLLER, POWER);
    b.run(1.5);
    b.sim.env.power = false;
    b.run(0.5);
    assert.equal(b.sim.view("c").power, false);
    assert.deepEqual(b.codes, ["boot"]);
    b.sim.env.power = true;
    b.run(1.5);
    b.sim.action("m", "main");
    b.run(0.5);
    assert.deepEqual(b.codes, ["boot", "boot", "switchClick", "brownout"]);
  });

  it("drives outputs from the phone app", () => {
    const b = bench([...CONTROLLER, ["tel", "phone"]], POWER);
    b.run(1.5);
    assert.equal(b.sim.view("tel").online, true);
    b.sim.action("tel", "app:1");
    b.run(0.1);
    assert.equal(b.sim.view("c").o1, true);
    assert.equal(b.sim.view("c").o0, false);
  });

  it("reads passive and analog sensors within the 3.3 V range", () => {
    const b = bench(
      [...CONTROLLER, ["door", "reed"], ["water", "leak"], ["t", "temp", { temp: 30 }], ["l", "ldr", { level: 1 }]],
      [
        ...POWER,
        "c.3V3>door.1", "door.2>c.IN1",
        "c.3V3>water.1", "water.2>c.IN2",
        "c.3V3>t.VCC", "c.GND>t.GND", "t.OUT>c.IN3",
        "c.3V3>l.VCC", "c.GND>l.GND", "l.OUT>c.IN4",
      ],
    );
    b.run(1.5);
    near(Number(b.sim.view("c").i0), 3.3, 0.05);
    near(Number(b.sim.view("c").i1), 0, 0.01);
    near(Number(b.sim.view("c").i2), 0.8, 0.02);
    assert.ok(Number(b.sim.view("c").i3) > 2.8);
    b.sim.action("door", "main");
    b.sim.action("water", "main");
    b.run(2);
    near(Number(b.sim.view("c").i0), 0, 0.05);
    assert.ok(Number(b.sim.view("c").i1) > 2);
  });

  it("burns the controller when a pin gets more than 3.3 V", () => {
    const b = bench(CONTROLLER, [...POWER, "p.+>c.IN1"]);
    b.run(1);
    assert.equal(b.sim.view("c").burnt, true);
  });

  it("moves the blind both ways through two relays and stops at the limits", () => {
    const b = bench(
      [
        ["m", "mains"], ["p", "psu5"], ["q", "psu12"], ["c", "esp32"], ["tel", "phone"],
        ["up", "relay"], ["down", "relay"], ["blind", "blind"],
      ],
      [
        ...POWER,
        "m.L>q.L", "m.N>q.N",
        "p.+>up.VCC", "p.->up.GND", "c.OUT1>up.IN",
        "p.+>down.VCC", "p.->down.GND", "c.OUT2>down.IN",
        "q.+>up.NO", "q.->up.NC", "q.+>down.NO", "q.->down.NC",
        "up.COM>blind.A", "down.COM>blind.B",
      ],
    );
    b.run(1.5);
    b.sim.action("tel", "app:0");
    b.run(7);
    assert.equal(b.sim.view("blind").pos, 1);
    near(b.sim.flows.get("w16")!.dc, 0, 1e-3);
    b.sim.action("tel", "app:0");
    b.sim.action("tel", "app:1");
    b.run(7);
    assert.equal(b.sim.view("blind").pos, 0);
  });
});

describe("performance", () => {
  it("simulates a large bench faster than real time", () => {
    const parts: Spec[] = [["m", "mains"]];
    const wires: string[] = [];
    for (let k = 0; k < 8; k++) {
      parts.push([`p${k}`, "psu5"], [`c${k}`, "esp32"], [`r${k}`, "relay"], [`l${k}`, "lamp"]);
      wires.push(`m.L>p${k}.L`, `m.N>p${k}.N`, `p${k}.+>c${k}.5V`, `p${k}.->c${k}.GND`, `p${k}.+>r${k}.VCC`, `p${k}.->r${k}.GND`);
      wires.push(`c${k}.OUT1>r${k}.IN`, `m.L>r${k}.COM`, `r${k}.NC>l${k}.1`, `l${k}.2>m.N`);
    }
    const b = bench(parts, wires);
    const t0 = performance.now();
    b.run(1);
    const ms = performance.now() - t0;
    assert.ok(ms < 900, `1 s of simulation took ${ms.toFixed(0)} ms`);
  });
});
