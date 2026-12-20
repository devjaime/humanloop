"use client";

import { memo, useCallback, useEffect, useImperativeHandle, useRef, useState, type PointerEvent as RPointerEvent, type Ref } from "react";
import type { labEn } from "@/content/lab.en";
import { PartArt, PartGlow, PartShadow, Terminals, type ArtLabels } from "./art";
import { METER_MODES } from "./art/instruments";
import { LabDefs } from "./art/shared";
import { PART_DEFS, TDIV_VALUES, VDIV_VALUES } from "./engine/parts";
import type { Direction, LabEvent, Part, PartType, TerminalRef, View, Wire } from "./engine/types";
import type { LabSound } from "./sound";
import type { LabStore } from "./store";

const SNAP = 10;
const MIN_Z = 0.25;
const MAX_Z = 3;

interface Camera {
  x: number;
  y: number;
  z: number;
}

interface Point {
  x: number;
  y: number;
}

/** A hanging cable: a damped spring drags its slack behind the endpoints. */
interface Cable {
  ox: number;
  oy: number;
  vx: number;
  vy: number;
  mx: number;
  my: number;
  phase: number;
}

type Gesture =
  | { kind: "pan"; px: number; py: number; cam: Camera }
  | { kind: "part"; part: Part; dx: number; dy: number; px: number; py: number; moved: boolean; action: string }
  | { kind: "knob"; part: Part; param: "level" | "temp"; px: number; py: number; start: number; moved: boolean }
  | { kind: "wire"; px: number; py: number }
  | { kind: "pinch"; dist: number; mid: Point; cam: Camera }
  | null;

interface Draft {
  from: TerminalRef;
  at: Point;
  /** Started with a click: follows the pointer until the next click. */
  sticky: boolean;
}

export interface BenchHandle {
  zoom(factor: number): void;
  fit(): void;
  /** Bench coordinates of the centre of the visible area. */
  center(): Point;
}

const DIRS: Record<Direction, Point> = { u: { x: 0, y: -1 }, d: { x: 0, y: 1 }, l: { x: -1, y: 0 }, r: { x: 1, y: 0 } };

function terminalPoint(parts: Part[], ref: TerminalRef): (Point & { dir: Point }) | null {
  const part = parts.find((p) => p.id === ref.part);
  const t = part && PART_DEFS[part.type].terminals.find((d) => d.id === ref.terminal);
  return part && t ? { x: part.x + t.x, y: part.y + t.y, dir: DIRS[t.dir] } : null;
}

function cablePath(a: Point & { dir: Point }, b: Point & { dir: Point }, o: Point) {
  const len = Math.min(120, Math.max(26, Math.hypot(a.x - b.x, a.y - b.y) * 0.38));
  const n = (x: number) => x.toFixed(1);
  return (
    `M${n(a.x)} ${n(a.y)}C${n(a.x + a.dir.x * len + o.x)} ${n(a.y + a.dir.y * len + o.y)} ` +
    `${n(b.x + b.dir.x * len + o.x)} ${n(b.y + b.dir.y * len + o.y)} ${n(b.x)} ${n(b.y)}`
  );
}

function sameView(a: View, b: View) {
  const keys = Object.keys(b);
  return keys.length === Object.keys(a).length && keys.every((k) => a[k] === b[k]);
}

const PartBody = memo(
  function PartBody({ type, view, labels }: { type: PartType; view: View; labels: ArtLabels }) {
    return <PartArt type={type} v={view} labels={labels} />;
  },
  (a, b) => a.type === b.type && a.labels === b.labels && sameView(a.view, b.view),
);

const next = <T,>(list: readonly T[], current: T) => list[(list.indexOf(current) + 1) % list.length];

interface Props {
  ref?: Ref<BenchHandle>;
  store: LabStore;
  sound: LabSound;
  copy: typeof labEn;
  showCurrent: boolean;
  fullscreen: boolean;
  onEvents(events: LabEvent[]): void;
}

export default function Bench({ ref, store, sound, copy, showCurrent, fullscreen, onEvents }: Props) {
  const svg = useRef<SVGSVGElement>(null);
  const size = useRef({ w: 900, h: 560 });
  const cam = useRef<Camera>({ x: 0, y: 0, z: 1 });
  const cables = useRef(new Map<string, Cable>());
  const pointers = useRef(new Map<number, Point>());
  const gesture = useRef<Gesture>(null);
  const draft = useRef<Draft | null>(null);
  const hover = useRef<{ terminal?: TerminalRef; wire?: string }>({});
  const fitted = useRef(false);
  const touched = useRef(false);
  const [, setFrame] = useState(0);

  const fit = useCallback(() => {
    const { parts } = store.board;
    const { w, h } = size.current;
    if (!parts.length) {
      cam.current = { x: 0, y: 0, z: 1 };
      return;
    }
    const x0 = Math.min(...parts.map((p) => p.x)) - 60;
    const y0 = Math.min(...parts.map((p) => p.y)) - 70;
    const x1 = Math.max(...parts.map((p) => p.x + PART_DEFS[p.type].w)) + 60;
    const y1 = Math.max(...parts.map((p) => p.y + PART_DEFS[p.type].h)) + 110;
    const z = Math.min(1.4, Math.max(MIN_Z, Math.min(w / (x1 - x0), h / (y1 - y0))));
    cam.current = { x: (x0 + x1) / 2 - w / z / 2, y: (y0 + y1) / 2 - h / z / 2, z };
  }, [store]);

  const zoomAt = useCallback((factor: number, px: number, py: number) => {
    const c = cam.current;
    const z = Math.min(MAX_Z, Math.max(MIN_Z, c.z * factor));
    cam.current = { x: c.x + px / c.z - px / z, y: c.y + py / c.z - py / z, z };
    touched.current = true;
  }, []);

  useImperativeHandle(ref, () => ({
    zoom: (factor) => zoomAt(factor, size.current.w / 2, size.current.h / 2),
    fit: () => {
      touched.current = false;
      fit();
    },
    center: () => {
      const c = cam.current;
      return { x: c.x + size.current.w / c.z / 2, y: c.y + size.current.h / c.z / 2 };
    },
  }));

  // Follow the container size; keep everything in view until the user moves the camera.
  useEffect(() => {
    const el = svg.current;
    if (!el) return;
    const observer = new ResizeObserver(([entry]) => {
      size.current = { w: entry.contentRect.width || 1, h: entry.contentRect.height || 1 };
      if (!fitted.current || !touched.current) fit();
      fitted.current = true;
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, [fit]);

  useEffect(() => {
    const el = svg.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      // Plain wheel keeps scrolling the page unless the lab takes the full screen.
      if (!e.ctrlKey && !e.metaKey && !fullscreen) return;
      e.preventDefault();
      const r = el.getBoundingClientRect();
      zoomAt(Math.exp(-e.deltaY * (e.ctrlKey ? 0.01 : 0.002)), e.clientX - r.left, e.clientY - r.top);
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, [fullscreen, zoomAt]);

  // Simulation and cable physics, only while the bench is on screen.
  useEffect(() => {
    const el = svg.current;
    if (!el) return;
    let raf = 0;
    let last = 0;
    const loop = (now: number) => {
      raf = requestAnimationFrame(loop);
      const dt = last ? Math.min(0.034, (now - last) / 1000) : 1 / 60;
      last = now;
      store.sim.advance(dt);
      const events = store.sim.drainEvents();
      if (events.length) {
        for (const e of events) sound.play(e.code);
        onEvents(events);
      }
      const { parts, wires } = store.board;
      sound.setSiren(parts.some((p) => p.type === "siren" && store.sim.view(p.id).on === true));
      for (const w of wires) {
        const a = terminalPoint(parts, w.from);
        const b = terminalPoint(parts, w.to);
        if (!a || !b) continue;
        const mx = (a.x + b.x) / 2;
        const my = (a.y + b.y) / 2;
        const rest = 8 + Math.min(22, Math.hypot(a.x - b.x, a.y - b.y) * 0.04);
        let c = cables.current.get(w.id);
        if (!c) {
          c = { ox: 0, oy: rest - 26, vx: 0, vy: 0, mx, my, phase: 0 };
          cables.current.set(w.id, c);
        }
        c.ox -= (mx - c.mx) * 0.7;
        c.oy -= (my - c.my) * 0.7;
        c.mx = mx;
        c.my = my;
        c.vx += (-170 * c.ox - 9 * c.vx) * dt;
        c.vy += (170 * (rest - c.oy) - 9 * c.vy) * dt;
        c.ox += c.vx * dt;
        c.oy += c.vy * dt;
        const flow = store.sim.flows.get(w.id);
        if (flow) {
          const speed = 26 * Math.log10(1 + Math.abs(flow.dc) * 400);
          c.phase -= Math.sign(flow.dc) * speed * dt;
        }
      }
      if (cables.current.size > wires.length) {
        const alive = new Set(wires.map((w) => w.id));
        for (const id of cables.current.keys()) if (!alive.has(id)) cables.current.delete(id);
      }
      setFrame((n) => (n + 1) % 1e9);
    };
    const start = () => {
      if (raf) return;
      last = 0;
      raf = requestAnimationFrame(loop);
    };
    const stop = () => {
      cancelAnimationFrame(raf);
      raf = 0;
      sound.setSiren(false);
    };
    const observer = new IntersectionObserver(([entry]) => (entry.isIntersecting ? start() : stop()));
    observer.observe(el);
    return () => {
      observer.disconnect();
      stop();
    };
  }, [store, sound, onEvents]);

  const local = (e: { clientX: number; clientY: number }): Point => {
    const r = svg.current!.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  };
  const world = (p: Point): Point => ({ x: cam.current.x + p.x / cam.current.z, y: cam.current.y + p.y / cam.current.z });

  const terminalAt = (p: Point, touch: boolean): TerminalRef | undefined => {
    const limit = touch ? Math.max(14, 20 / cam.current.z) : Math.max(11, 9 / cam.current.z);
    let best: TerminalRef | undefined;
    let dist = limit;
    for (const part of store.board.parts) {
      for (const t of PART_DEFS[part.type].terminals) {
        const d = Math.hypot(part.x + t.x - p.x, part.y + t.y - p.y);
        if (d < dist) {
          dist = d;
          best = { part: part.id, terminal: t.id };
        }
      }
    }
    return best;
  };

  const operate = (part: Part, action: string) => {
    const p = part.params;
    if (action === "mode") return store.setParams(part.id, { mode: next(METER_MODES, p.mode ?? "vdc") });
    if (action === "tdiv") return store.setParams(part.id, { tdiv: next(TDIV_VALUES, p.tdiv ?? 5) });
    if (action === "v1div") return store.setParams(part.id, { v1div: next(VDIV_VALUES, p.v1div ?? 100) });
    if (action === "v2div") return store.setParams(part.id, { v2div: next(VDIV_VALUES, p.v2div ?? 100) });
    store.sim.action(part.id, action);
    store.moved();
  };

  const down = (e: RPointerEvent<SVGSVGElement>) => {
    if (e.button !== 0) return;
    sound.unlock();
    svg.current?.focus({ preventScroll: true });
    const p = local(e);
    pointers.current.set(e.pointerId, p);
    svg.current?.setPointerCapture(e.pointerId);

    if (pointers.current.size === 2) {
      const [a, b] = [...pointers.current.values()];
      draft.current = null;
      gesture.current = { kind: "pinch", dist: Math.hypot(a.x - b.x, a.y - b.y), mid: { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }, cam: { ...cam.current } };
      return;
    }

    const at = world(p);
    const terminal = terminalAt(at, e.pointerType === "touch");
    if (draft.current) {
      if (terminal) store.addWire(draft.current.from, terminal);
      draft.current = null;
      gesture.current = null;
      return;
    }
    if (terminal) {
      draft.current = { from: terminal, at, sticky: false };
      gesture.current = { kind: "wire", px: p.x, py: p.y };
      return;
    }

    const target = e.target as Element;
    const wire = target.closest("[data-wire]")?.getAttribute("data-wire");
    if (wire) {
      store.select({ kind: "wire", id: wire });
      gesture.current = null;
      return;
    }
    const part = store.board.parts.find((q) => q.id === target.closest("[data-part]")?.getAttribute("data-part"));
    if (!part) {
      if (store.selection) store.select(null);
      gesture.current = { kind: "pan", px: p.x, py: p.y, cam: { ...cam.current } };
      return;
    }
    if (store.selection?.id !== part.id) store.select({ kind: "part", id: part.id });
    const knob = target.closest("[data-knob]")?.getAttribute("data-knob");
    if (knob === "level" || knob === "temp") {
      gesture.current = { kind: "knob", part, param: knob, px: p.x, py: p.y, start: part.params[knob] ?? 0, moved: false };
      return;
    }
    if (part.type === "button") store.sim.action(part.id, "press");
    gesture.current = {
      kind: "part",
      part,
      dx: at.x - part.x,
      dy: at.y - part.y,
      px: p.x,
      py: p.y,
      moved: false,
      action: target.closest("[data-action]")?.getAttribute("data-action") ?? "main",
    };
  };

  const move = (e: RPointerEvent<SVGSVGElement>) => {
    const p = local(e);
    if (pointers.current.has(e.pointerId)) pointers.current.set(e.pointerId, p);
    const at = world(p);
    const g = gesture.current;

    if (draft.current) draft.current.at = at;
    hover.current = {
      terminal: terminalAt(at, false),
      wire: (e.target as Element).closest?.("[data-wire]")?.getAttribute("data-wire") ?? undefined,
    };
    if (!g) return;

    if (g.kind === "pan") {
      if (Math.hypot(p.x - g.px, p.y - g.py) > 3) touched.current = true;
      cam.current = { ...g.cam, x: g.cam.x - (p.x - g.px) / g.cam.z, y: g.cam.y - (p.y - g.py) / g.cam.z };
    } else if (g.kind === "pinch" && pointers.current.size === 2) {
      const [a, b] = [...pointers.current.values()];
      const z = Math.min(MAX_Z, Math.max(MIN_Z, (g.cam.z * Math.hypot(a.x - b.x, a.y - b.y)) / Math.max(1, g.dist)));
      const mid = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
      cam.current = { x: g.cam.x + g.mid.x / g.cam.z - mid.x / z, y: g.cam.y + g.mid.y / g.cam.z - mid.y / z, z };
      touched.current = true;
    } else if (g.kind === "knob") {
      if (!g.moved) store.checkpoint();
      g.moved = true;
      // Vertical for dials and thermometer, horizontal for the light slider.
      const dx = (p.x - g.px) / cam.current.z;
      const dy = (g.py - p.y) / cam.current.z;
      if (g.param === "temp") store.setParams(g.part.id, { temp: Math.round(Math.min(50, Math.max(-5, g.start + (dy * 55) / 62))) });
      else {
        const delta = g.part.type === "ldr" ? dx / 64 : (dy + dx) / 130;
        store.setParams(g.part.id, { level: Math.round(Math.min(1, Math.max(0, g.start + delta)) * 100) / 100 });
      }
    } else if (g.kind === "part") {
      if (!g.moved && Math.hypot(p.x - g.px, p.y - g.py) < 5) return;
      if (!g.moved) store.checkpoint();
      g.moved = true;
      g.part.x = Math.round((at.x - g.dx) / SNAP) * SNAP;
      g.part.y = Math.round((at.y - g.dy) / SNAP) * SNAP;
    }
  };

  const up = (e: RPointerEvent<SVGSVGElement>, cancelled = false) => {
    const p = local(e);
    pointers.current.delete(e.pointerId);
    const g = gesture.current;
    gesture.current = null;
    if (!g) return;
    if (g.kind === "wire" && draft.current) {
      const terminal = cancelled ? undefined : terminalAt(world(p), e.pointerType === "touch");
      const from = draft.current.from;
      const still = Math.hypot(p.x - g.px, p.y - g.py) < 6;
      if (still && !cancelled) {
        draft.current.sticky = true;
        return;
      }
      if (terminal) store.addWire(from, terminal);
      draft.current = null;
    } else if (g.kind === "part") {
      if (g.part.type === "button") store.sim.action(g.part.id, "release");
      if (g.moved) store.moved();
      else if (!cancelled && g.part.type !== "button") operate(g.part, g.action);
    }
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Delete" || e.key === "Backspace") {
      e.preventDefault();
      store.removeSelection();
    } else if (e.key === "Escape" && draft.current) {
      e.stopPropagation();
      draft.current = null;
    } else if (e.key.toLowerCase() === "z" && (e.ctrlKey || e.metaKey)) {
      e.preventDefault();
      store.undo();
    }
  };

  const onDrop = (e: React.DragEvent) => {
    const type = e.dataTransfer.getData("application/x-lab-part") as PartType;
    if (!(type in PART_DEFS)) return;
    e.preventDefault();
    const at = world(local(e));
    const def = PART_DEFS[type];
    store.addPart(type, at.x - def.w / 2, at.y - def.h / 2);
  };

  const { parts, wires } = store.board;
  const { x, y, z } = cam.current;
  const { w, h } = size.current;
  const views = new Map(parts.map((p) => [p.id, store.sim.view(p.id)]));
  const selected = store.selection;
  const d = draft.current;
  const origin = d && terminalPoint(parts, d.from);
  const hovered = hover.current.terminal;
  const ring = hovered && terminalPoint(parts, hovered);
  const pulse = (store.sim.time * 2) % 1;

  const name = (ref: TerminalRef) => {
    const part = parts.find((p) => p.id === ref.part);
    return part ? `${copy.parts[part.type].name} · ${ref.terminal}` : "";
  };
  const amps = (wire: Wire) => {
    const flow = store.sim.flows.get(wire.id) ?? { dc: 0, ac: 0 };
    const isAc = flow.ac > Math.abs(flow.dc);
    const a = isAc ? flow.ac : Math.abs(flow.dc);
    if (a < 0.0001) return copy.bench.noCurrent;
    return `${a < 1 ? `${(a * 1000).toFixed(a < 0.01 ? 1 : 0)} mA` : `${a.toFixed(2)} A`} ${isAc ? "~" : "⎓"}`;
  };
  const infoWire = wires.find((q) => q.id === (hover.current.wire ?? (selected?.kind === "wire" ? selected.id : "")));
  const status = d
    ? copy.bench.wiring
    : hovered
      ? name(hovered)
      : infoWire
        ? `${copy.bench.wire}: ${amps(infoWire)}`
        : copy.bench.idle;

  return (
    <div className="relative h-full w-full overflow-hidden" onDragOver={(e) => e.preventDefault()} onDrop={onDrop}>
      <svg
        ref={svg}
        viewBox={`${x} ${y} ${w / z} ${h / z}`}
        className="block h-full w-full select-none outline-none"
        style={{ touchAction: "none", cursor: d || hovered ? "crosshair" : "default" }}
        tabIndex={0}
        role="application"
        aria-label={copy.bench.aria}
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={up}
        onPointerCancel={(e) => up(e, true)}
        onKeyDown={onKeyDown}
      >
        <LabDefs />
        <rect x={x} y={y} width={w / z} height={h / z} fill="url(#lab-mat)" />

        {parts.map((p) => {
          const def = PART_DEFS[p.type];
          const isSelected = selected?.kind === "part" && selected.id === p.id;
          return (
            <g key={p.id} data-part={p.id} transform={`translate(${p.x} ${p.y})`} style={{ cursor: "grab" }}>
              <PartShadow type={p.type} />
              {isSelected && (
                <rect x="-9" y="-9" width={def.w + 18} height={def.h + 18} rx="14" fill="none" stroke="#00d4ff" strokeWidth={1.6 / z} strokeDasharray="6 4" />
              )}
              <PartBody type={p.type} view={views.get(p.id)!} labels={copy.phone} />
              <Terminals type={p.type} terminals={def.terminals} />
            </g>
          );
        })}

        {wires.map((wire) => {
          const a = terminalPoint(parts, wire.from);
          const b = terminalPoint(parts, wire.to);
          if (!a || !b) return null;
          const c = cables.current.get(wire.id);
          const path = cablePath(a, b, { x: c?.ox ?? 0, y: c?.oy ?? 0 });
          const flow = store.sim.flows.get(wire.id);
          const isSelected = selected?.kind === "wire" && selected.id === wire.id;
          const isAc = !!flow && flow.ac > Math.abs(flow.dc);
          const level = flow ? Math.max(flow.ac, Math.abs(flow.dc)) : 0;
          return (
            <g key={wire.id}>
              <path d={path} fill="none" stroke="#000" strokeOpacity="0.3" strokeWidth="5" transform="translate(3 6)" strokeLinecap="round" />
              {isSelected && <path d={path} fill="none" stroke="#00d4ff" strokeWidth="9" opacity="0.55" strokeLinecap="round" />}
              <path d={path} fill="none" stroke="#0b0d12" strokeOpacity="0.65" strokeWidth="5.6" strokeLinecap="round" />
              <path d={path} fill="none" stroke={wire.color} strokeWidth="4.2" strokeLinecap="round" />
              <path d={path} fill="none" stroke="#fff" strokeOpacity="0.32" strokeWidth="1.1" transform="translate(-0.6 -1.1)" strokeLinecap="round" />
              {showCurrent && level > 0.0005 && (
                <path
                  d={path}
                  fill="none"
                  stroke={isAc ? "#fb923c" : wire.color === "#f1f5f9" ? "#dc2626" : "#ffffff"}
                  strokeWidth="2.6"
                  strokeLinecap="round"
                  strokeDasharray="1 13"
                  strokeDashoffset={isAc ? Math.sin(store.sim.time * 14) * 5 : c?.phase}
                  opacity={Math.min(1, 0.45 + level)}
                />
              )}
              <circle cx={a.x} cy={a.y} r="3.4" fill={wire.color} stroke="#0b0d12" strokeWidth="0.8" />
              <circle cx={b.x} cy={b.y} r="3.4" fill={wire.color} stroke="#0b0d12" strokeWidth="0.8" />
              <path data-wire={wire.id} d={path} fill="none" stroke="transparent" strokeWidth={Math.max(9, 8 / z)} style={{ cursor: "pointer" }} />
            </g>
          );
        })}

        <g pointerEvents="none" style={{ mixBlendMode: "screen" }}>
          {parts.map((p) => (
            <g key={p.id} transform={`translate(${p.x} ${p.y})`}>
              <PartGlow type={p.type} v={views.get(p.id)!} />
            </g>
          ))}
        </g>

        <g pointerEvents="none">
          {d &&
            parts.flatMap((p) =>
              PART_DEFS[p.type].terminals.map((t) => (
                <circle key={`${p.id}.${t.id}`} cx={p.x + t.x} cy={p.y + t.y} r={7 + pulse * 5} fill="none" stroke="#00d4ff" strokeWidth="1.2" opacity={1 - pulse} />
              )),
            )}
          {d && origin && (
            <path d={`M${origin.x} ${origin.y}Q${(origin.x + d.at.x) / 2} ${Math.max(origin.y, d.at.y) + 36} ${d.at.x} ${d.at.y}`} fill="none" stroke="#00d4ff" strokeWidth="3.4" strokeLinecap="round" strokeDasharray="7 5" />
          )}
          {ring && <circle cx={ring.x} cy={ring.y} r="10" fill="none" stroke="#fff" strokeWidth="2" />}
        </g>
      </svg>

      {!parts.length && (
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center px-6">
          <p className="text-lg font-bold text-text-primary">{copy.bench.emptyTitle}</p>
          <p className="text-sm text-text-secondary">{copy.bench.emptyHint}</p>
        </div>
      )}
      <div className="pointer-events-none absolute bottom-2 left-2 max-w-[calc(100%-1rem)] rounded-lg bg-black/60 px-2.5 py-1 font-mono text-[11px] text-white/85">{status}</div>
    </div>
  );
}
