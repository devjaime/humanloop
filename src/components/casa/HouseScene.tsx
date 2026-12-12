"use client";

import { memo, type KeyboardEvent, type ReactNode } from "react";
import {
  CATEGORY_COLOR,
  PRODUCT_BY_ID,
  ROOMS,
  ROOM_BY_ID,
  roomSlots,
  type HomeConfig,
  type ProductId,
  type RoomId,
  type RoomRect,
} from "./catalog";
import { DEVICE_ICON } from "./icons";
import { instancesOf, type DeviceInstance } from "./useSmartHome";

// ---------------------------------------------------------------------------
// Isometric projection
// ---------------------------------------------------------------------------

const S = 30;
const CX = Math.cos(Math.PI / 6);
const WALL_H = 2.6;

type P = readonly [number, number];

function iso(x: number, y: number, z = 0): P {
  return [(x - y) * S * CX, (x + y) * S * 0.5 - z * S];
}

function pts(...points: P[]): string {
  return points.map(([a, b]) => `${a.toFixed(1)},${b.toFixed(1)}`).join(" ");
}

function shade(hex: string, f: number): string {
  const n = parseInt(hex.slice(1), 16);
  const c = (v: number) => Math.max(0, Math.min(255, Math.round(v * f)));
  const r = c((n >> 16) & 255);
  const g = c((n >> 8) & 255);
  const b = c(n & 255);
  return `rgb(${r},${g},${b})`;
}

interface BoxProps {
  x: number;
  y: number;
  w: number;
  d: number;
  h: number;
  z0?: number;
  color: string;
  dim: number;
}

/** Axis-aligned iso box showing its top, front-left (y+d) and front-right (x+w) faces. */
function Box({ x, y, w, d, h, z0 = 0, color, dim }: BoxProps) {
  const z1 = z0 + h;
  return (
    <g>
      <polygon
        points={pts(iso(x, y + d, z0), iso(x + w, y + d, z0), iso(x + w, y + d, z1), iso(x, y + d, z1))}
        fill={shade(color, 0.72 * dim)}
      />
      <polygon
        points={pts(iso(x + w, y, z0), iso(x + w, y + d, z0), iso(x + w, y + d, z1), iso(x + w, y, z1))}
        fill={shade(color, 0.55 * dim)}
      />
      <polygon points={pts(iso(x, y, z1), iso(x + w, y, z1), iso(x + w, y + d, z1), iso(x, y + d, z1))} fill={shade(color, dim)} />
    </g>
  );
}

function floorPoly(r: RoomRect, z = 0.01) {
  return pts(iso(r.x, r.y, z), iso(r.x + r.w, r.y, z), iso(r.x + r.w, r.y + r.d, z), iso(r.x, r.y + r.d, z));
}

// ---------------------------------------------------------------------------
// Static scenery
// ---------------------------------------------------------------------------

const FLOOR_COLOR: Record<RoomId, string> = {
  bedroom: "#4a3f86",
  kitchen: "#2f4a7a",
  living: "#423a80",
  entrance: "#3a4476",
  patio: "#1f6b45",
};

interface Furniture {
  room: RoomId;
  x: number;
  y: number;
  w: number;
  d: number;
  h: number;
  z0?: number;
  color: string;
}

const FURNITURE: Furniture[] = [
  // Bedroom
  { room: "bedroom", x: 0.3, y: 0.5, w: 2.2, d: 3.0, h: 0.5, color: "#7c6cf0" },
  { room: "bedroom", x: 0.3, y: 0.5, w: 2.2, d: 0.7, h: 0.7, color: "#c4b5fd" },
  { room: "bedroom", x: 2.9, y: 0.3, w: 0.7, d: 0.7, h: 0.6, color: "#8b6b4a" },
  // Kitchen
  { room: "kitchen", x: 4.3, y: 0.1, w: 4.4, d: 0.9, h: 1.0, color: "#cbd5e1" },
  { room: "kitchen", x: 8.9, y: 0.1, w: 0.9, d: 0.9, h: 2.1, color: "#e2e8f0" },
  { room: "kitchen", x: 5.6, y: 2.4, w: 2.6, d: 1.1, h: 0.95, color: "#94a3b8" },
  // Living
  { room: "living", x: 0.25, y: 5.6, w: 0.45, d: 2.6, h: 1.1, color: "#0e7490" },
  { room: "living", x: 0.25, y: 5.6, w: 1.0, d: 2.6, h: 0.55, color: "#0891b2" },
  { room: "living", x: 2.1, y: 6.2, w: 1.3, d: 1.4, h: 0.4, color: "#8b6b4a" },
  { room: "living", x: 4.9, y: 5.6, w: 0.55, d: 2.4, h: 0.5, color: "#334155" },
  { room: "living", x: 5.1, y: 5.9, w: 0.12, d: 1.8, h: 1.1, z0: 0.5, color: "#0f172a" },
  // Entrance
  { room: "entrance", x: 9.2, y: 4.9, w: 0.6, d: 1.6, h: 0.9, color: "#8b6b4a" },
  { room: "entrance", x: 6.4, y: 4.9, w: 0.6, d: 0.6, h: 0.5, color: "#166534" },
];

const STARS = Array.from({ length: 36 }, (_, i) => {
  const a = Math.sin(i * 91.7) * 10000;
  const b = Math.sin(i * 47.3) * 10000;
  // Rounded so server and client render identical attributes (Math.sin differs across engines).
  const round = (n: number) => Math.round(n);
  return { x: round(-360 + (a - Math.floor(a)) * 680), y: round(-135 + (b - Math.floor(b)) * 150), r: 0.6 + ((i * 7) % 5) * 0.25 };
});

// ---------------------------------------------------------------------------
// Scene
// ---------------------------------------------------------------------------

export type SceneEvent = "intruder" | "smoke" | "leak";

export interface ActiveEvent {
  kind: SceneEvent;
  detected: boolean;
  alarm: boolean;
  /** Device keys reacting to the event. */
  responders: string[];
  /** Restart key for animations. */
  nonce: number;
}

interface Props {
  config: HomeConfig;
  isOn: (key: string) => boolean;
  night: boolean;
  selectedRoom: RoomId;
  event: ActiveEvent | null;
  roomLabels: Record<RoomId, string>;
  productNames: Record<ProductId, string>;
  ariaLabel: string;
  onSelectRoom: (room: RoomId) => void;
  onToggle: (key: string) => void;
}

const LIGHT_PRODUCTS: ProductId[] = ["bulb", "lightstrip", "switch"];

function HouseScene({
  config,
  isOn,
  night,
  selectedRoom,
  event,
  roomLabels,
  productNames,
  ariaLabel,
  onSelectRoom,
  onToggle,
}: Props) {
  const devices = instancesOf(config);

  // Device positions: each room fills its slots in order.
  const placed = new Map<string, { d: DeviceInstance; x: number; y: number; z: number }>();
  const perRoom = new Map<RoomId, number>();
  for (const d of devices) {
    const room = ROOM_BY_ID[d.room];
    const slots = roomSlots(room);
    const i = perRoom.get(d.room) ?? 0;
    perRoom.set(d.room, i + 1);
    const s = slots[i % slots.length];
    placed.set(d.key, { d, x: s.x, y: s.y, z: PRODUCT_BY_ID[d.product].z });
  }

  const litCount = (room: RoomId) =>
    devices.filter((d) => d.room === room && LIGHT_PRODUCTS.includes(d.product) && isOn(d.key)).length;
  const eventLights = event?.kind === "intruder" && event.detected;
  const roomDim = (room: RoomId) => {
    const lit = litCount(room) > 0 || (eventLights && room === "patio");
    if (!night) return 1;
    return lit ? 0.9 : 0.45;
  };

  const locked = devices.some((d) => d.product === "lock" && isOn(d.key));
  const blindsClosed = (room: RoomId) => devices.some((d) => d.room === room && d.product === "blinds" && isOn(d.key));
  const responders = new Set(event?.responders ?? []);
  const alarmOn = Boolean(event?.alarm);

  const wallColor = "#2a2a5e";
  const wallDim = night ? 0.6 : 1;
  const skyTop = night ? "#05051a" : "#1e3a8a";
  const skyBottom = night ? "#141238" : "#4f46e5";
  const windowFill = (room: RoomId) => (blindsClosed(room) ? "#475569" : night ? "#0b1b4a" : "#7dd3fc");

  const sorted = [...placed.values()].sort((a, b) => a.x + a.y - (b.x + b.y));

  const handleKey = (key: string) => (e: KeyboardEvent) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      onToggle(key);
    }
  };

  const floorEffects: ReactNode[] = [];
  const badges: ReactNode[] = [];

  for (const { d, x, y, z } of sorted) {
    const product = PRODUCT_BY_ID[d.product];
    const on = isOn(d.key);
    const color = CATEGORY_COLOR[product.category];
    const [fx, fy] = iso(x, y, 0);
    const [bx, by] = iso(x, y, z);
    const responding = responders.has(d.key);

    // Floor effects (drawn under furniture and badges).
    if (on && (d.product === "bulb" || d.product === "switch")) {
      floorEffects.push(
        <ellipse key={`fx-${d.key}`} cx={fx} cy={fy} rx={night ? 62 : 40} ry={night ? 31 : 20} fill="url(#hl-floor-glow)" opacity={night ? 0.9 : 0.35} />,
      );
    }
    if (on && d.product === "lightstrip") {
      floorEffects.push(
        <ellipse key={`fx-${d.key}`} cx={fx} cy={fy} rx={56} ry={28} fill="url(#hl-strip-glow)" opacity={night ? 0.85 : 0.3} />,
      );
    }
    if (on && (d.product === "camIndoor" || d.product === "camOutdoor" || d.product === "doorbell")) {
      const reach = d.product === "camOutdoor" ? 3 : 2.2;
      floorEffects.push(
        <polygon
          key={`fx-${d.key}`}
          points={pts(iso(x, y, 0.02), iso(x + reach, y + reach * 0.45, 0.02), iso(x + reach * 0.45, y + reach, 0.02))}
          fill={responding ? "#ef4444" : "#00d4ff"}
          opacity={responding ? 0.25 : 0.1}
        />,
      );
    }
    if (on && d.product === "motion") {
      floorEffects.push(
        <ellipse key={`fx-${d.key}`} cx={fx} cy={fy} rx={18} ry={9} fill="none" stroke={responding ? "#ef4444" : "#00d4ff"} strokeWidth={1.2}>
          <animate attributeName="rx" values="10;48" dur={responding ? "0.9s" : "2.4s"} repeatCount="indefinite" />
          <animate attributeName="ry" values="5;24" dur={responding ? "0.9s" : "2.4s"} repeatCount="indefinite" />
          <animate attributeName="opacity" values="0.8;0" dur={responding ? "0.9s" : "2.4s"} repeatCount="indefinite" />
        </ellipse>,
      );
    }

    const Icon = DEVICE_ICON[product.icon];
    const name = productNames[d.product];
    badges.push(
      <g
        key={d.key}
        role="button"
        tabIndex={0}
        aria-label={name}
        aria-pressed={on}
        className="hl-device"
        onClick={(e) => {
          e.stopPropagation();
          onToggle(d.key);
        }}
        onKeyDown={handleKey(d.key)}
      >
        <title>{name}</title>
        <ellipse cx={fx} cy={fy} rx={8} ry={4} fill="#000" opacity={0.35} />
        {z > 0.3 && <line x1={fx} y1={fy} x2={bx} y2={by + 12} stroke={color} strokeOpacity={0.35} strokeDasharray="2 3" />}
        {on && (d.product === "bulb" || d.product === "lightstrip" || d.product === "switch") && (
          <circle cx={bx} cy={by} r={24} fill={d.product === "lightstrip" ? "url(#hl-strip-glow)" : "url(#hl-bulb-glow)"} />
        )}
        {responding && (
          <circle cx={bx} cy={by} r={16} fill="none" stroke="#ef4444" strokeWidth={2}>
            <animate attributeName="r" values="13;24" dur="0.8s" repeatCount="indefinite" />
            <animate attributeName="opacity" values="1;0" dur="0.8s" repeatCount="indefinite" />
          </circle>
        )}
        <circle
          cx={bx}
          cy={by}
          r={12}
          fill={on ? shade(color, 0.35) : "#0a0a1a"}
          stroke={on ? color : "#475569"}
          strokeWidth={1.6}
          filter={on ? "url(#hl-soft-glow)" : undefined}
        />
        <Icon x={bx - 7} y={by - 7} width={14} height={14} color={on ? "#ffffff" : "#64748b"} strokeWidth={2} />
        {on && (d.product === "camIndoor" || d.product === "camOutdoor") && (
          <circle cx={bx + 9} cy={by - 9} r={2.6} fill="#ef4444">
            <animate attributeName="opacity" values="1;0.2;1" dur="1.4s" repeatCount="indefinite" />
          </circle>
        )}
      </g>,
    );
  }

  return (
    <svg
      viewBox="-370 -140 680 520"
      className="w-full h-full select-none"
      role="img"
      aria-label={ariaLabel}
    >
      <defs>
        <linearGradient id="hl-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={skyTop} />
          <stop offset="1" stopColor={skyBottom} />
        </linearGradient>
        <radialGradient id="hl-floor-glow">
          <stop offset="0" stopColor="#fde68a" stopOpacity="0.75" />
          <stop offset="0.6" stopColor="#f59e0b" stopOpacity="0.25" />
          <stop offset="1" stopColor="#f59e0b" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="hl-strip-glow">
          <stop offset="0" stopColor="#f0abfc" stopOpacity="0.7" />
          <stop offset="0.6" stopColor="#a855f7" stopOpacity="0.25" />
          <stop offset="1" stopColor="#7c3aed" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="hl-bulb-glow">
          <stop offset="0" stopColor="#fef3c7" stopOpacity="0.9" />
          <stop offset="1" stopColor="#f59e0b" stopOpacity="0" />
        </radialGradient>
        <filter id="hl-soft-glow" x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="2.5" result="b" />
          <feMerge>
            <feMergeNode in="b" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>

      {/* Sky */}
      <rect x={-370} y={-140} width={680} height={520} fill="url(#hl-sky)" />
      {night ? (
        <>
          {STARS.map((s, i) => (
            <circle key={i} cx={s.x} cy={s.y} r={s.r} fill="#fff" opacity={0.7} />
          ))}
          <circle cx={240} cy={-95} r={16} fill="#e2e8f0" />
          <circle cx={248} cy={-100} r={14} fill={skyTop} />
        </>
      ) : (
        <circle cx={240} cy={-95} r={20} fill="#fde047" opacity={0.95} />
      )}

      {/* Ground slab */}
      <Box x={-0.6} y={-0.6} w={11.2} d={13.6} h={0.5} z0={-0.5} color={night ? "#1e293b" : "#334155"} dim={1} />

      {/* Floors (click to select room) */}
      {ROOMS.map((r) => (
        <polygon
          key={r.id}
          points={floorPoly(r)}
          fill={shade(FLOOR_COLOR[r.id], roomDim(r.id))}
          className="cursor-pointer"
          onClick={() => onSelectRoom(r.id)}
        />
      ))}

      {/* Patio path */}
      {[9.4, 10.3, 11.2, 12.1].map((y) => (
        <polygon
          key={y}
          points={pts(iso(7.7, y, 0.02), iso(8.6, y, 0.02), iso(8.6, y + 0.6, 0.02), iso(7.7, y + 0.6, 0.02))}
          fill={night ? "#334155" : "#94a3b8"}
          pointerEvents="none"
        />
      ))}

      <g pointerEvents="none">{floorEffects}</g>

      {/* Back walls with windows */}
      <g pointerEvents="none">
        <Box x={-0.2} y={-0.2} w={0.2} d={9.2} h={WALL_H} color={wallColor} dim={wallDim} />
        <Box x={0} y={-0.2} w={10} d={0.2} h={WALL_H} color={wallColor} dim={wallDim} />
        {(
          [
            ["bedroom", 1.0, 3.2],
            ["living", 5.4, 8.0],
          ] as const
        ).map(([room, y1, y2]) => (
          <polygon key={room} points={pts(iso(0, y1, 0.9), iso(0, y2, 0.9), iso(0, y2, 2.0), iso(0, y1, 2.0))} fill={windowFill(room)} stroke="#64748b" strokeWidth={1} />
        ))}
        {(
          [
            ["bedroom", 1.2, 3.0],
            ["kitchen", 5.2, 8.2],
          ] as const
        ).map(([room, x1, x2]) => (
          <polygon key={room} points={pts(iso(x1, 0, 1.2), iso(x2, 0, 1.2), iso(x2, 0, 2.1), iso(x1, 0, 2.1))} fill={windowFill(room)} stroke="#64748b" strokeWidth={1} />
        ))}

        {/* Interior partitions (low, so the cutaway stays readable) */}
        <Box x={3.95} y={0} w={0.1} d={4.5} h={0.35} color={wallColor} dim={wallDim} />
        <Box x={0} y={4.45} w={1.8} d={0.1} h={0.35} color={wallColor} dim={wallDim} />
        <Box x={3} y={4.45} w={4.6} d={0.1} h={0.35} color={wallColor} dim={wallDim} />
        <Box x={8.8} y={4.45} w={1.2} d={0.1} h={0.35} color={wallColor} dim={wallDim} />
        <Box x={5.95} y={4.55} w={0.1} d={1.4} h={0.35} color={wallColor} dim={wallDim} />
        <Box x={5.95} y={7.2} w={0.1} d={1.8} h={0.35} color={wallColor} dim={wallDim} />

        {/* Furniture */}
        {FURNITURE.map((f, i) => (
          <Box key={i} {...f} dim={roomDim(f.room)} />
        ))}

        {/* Front curbs and door */}
        <Box x={10} y={-0.2} w={0.2} d={9.2} h={0.35} color={wallColor} dim={wallDim} />
        <Box x={0} y={9} w={7.6} d={0.2} h={0.35} color={wallColor} dim={wallDim} />
        <Box x={8.8} y={9} w={1.4} d={0.2} h={0.35} color={wallColor} dim={wallDim} />
        {locked ? (
          <Box x={7.6} y={9} w={1.2} d={0.12} h={2.0} color="#b45309" dim={roomDim("entrance")} />
        ) : (
          <Box x={7.6} y={7.8} w={0.12} d={1.2} h={2.0} color="#b45309" dim={roomDim("entrance")} />
        )}

        {/* Trees */}
        {[
          [0.8, 11.3],
          [3.6, 11.6],
          [9.6, 10.6],
        ].map(([x, y], i) => {
          const [tx, ty] = iso(x, y, 0);
          return (
            <g key={i}>
              <rect x={tx - 2.5} y={ty - 26} width={5} height={26} fill="#78350f" />
              <circle cx={tx} cy={ty - 38} r={17} fill={night ? "#14532d" : "#16a34a"} />
              <circle cx={tx - 7} cy={ty - 44} r={9} fill={night ? "#166534" : "#22c55e"} />
            </g>
          );
        })}
      </g>

      {/* Selected room outline */}
      <polygon
        points={floorPoly(ROOM_BY_ID[selectedRoom], 0.03)}
        fill="none"
        stroke="#00d4ff"
        strokeWidth={2}
        strokeDasharray="6 5"
        pointerEvents="none"
        className="hl-room-outline"
      />

      {/* Simulated events */}
      {event && <EventLayer key={event.nonce} event={event} />}

      {/* Room labels */}
      <g pointerEvents="none">
        {ROOMS.map((r) => {
          const [lx, ly] = iso(r.x + 0.5, r.y + r.d - 0.4, 0);
          const count = devices.filter((d) => d.room === r.id).length;
          const label = `${roomLabels[r.id]}${count ? ` · ${count}` : ""}`;
          const w = label.length * 5.6 + 14;
          const active = r.id === selectedRoom;
          return (
            <g key={r.id}>
              <rect x={lx - 6} y={ly - 9} width={w} height={16} rx={8} fill={active ? "#00d4ff" : "#0a0a1acc"} />
              <text x={lx + 1} y={ly + 3} fontSize={10} fontFamily="ui-monospace, monospace" fill={active ? "#0a0a1a" : "#e2e8f0"}>
                {label}
              </text>
            </g>
          );
        })}
      </g>

      {/* Devices */}
      <g>{badges}</g>

      {/* Alarm flash */}
      {alarmOn && (
        <rect x={-370} y={-140} width={680} height={520} fill="#ef4444" pointerEvents="none" opacity={0}>
          <animate attributeName="opacity" values="0;0.18;0" dur="0.8s" repeatCount="indefinite" />
        </rect>
      )}
    </svg>
  );
}

function EventLayer({ event }: { event: ActiveEvent }) {
  if (event.kind === "intruder") {
    const [ax, ay] = iso(0.6, 11.6, 0);
    const [bx, by] = iso(6.8, 10.2, 0);
    return (
      <g pointerEvents="none">
        <g>
          <animateMotion dur="4.5s" fill="freeze" path={`M ${ax} ${ay} L ${bx} ${by}`} />
          <ellipse cx={0} cy={0} rx={7} ry={3.5} fill="#000" opacity={0.4} />
          <rect x={-5} y={-30} width={10} height={24} rx={4} fill="#0f172a" stroke={event.detected ? "#ef4444" : "#64748b"} strokeWidth={1.5} />
          <circle cx={0} cy={-36} r={5.5} fill="#0f172a" stroke={event.detected ? "#ef4444" : "#64748b"} strokeWidth={1.5} />
        </g>
      </g>
    );
  }
  if (event.kind === "smoke") {
    return (
      <g pointerEvents="none">
        {[0, 1, 2, 3, 4, 5].map((i) => {
          const [sx, sy] = iso(6.6 + (i % 3) * 0.5, 1.2 + (i % 2) * 0.6, 1.0);
          return (
            <circle key={i} cx={sx} cy={sy} r={10} fill="#cbd5e1" opacity={0}>
              <animate attributeName="cy" values={`${sy};${sy - 70}`} dur="3s" begin={`${i * 0.45}s`} repeatCount="indefinite" />
              <animate attributeName="r" values="6;22" dur="3s" begin={`${i * 0.45}s`} repeatCount="indefinite" />
              <animate attributeName="opacity" values="0.7;0" dur="3s" begin={`${i * 0.45}s`} repeatCount="indefinite" />
            </circle>
          );
        })}
      </g>
    );
  }
  const [px, py] = iso(5.2, 1.4, 0.02);
  return (
    <g pointerEvents="none">
      <ellipse cx={px} cy={py} rx={4} ry={2} fill="#38bdf8" opacity={0.75}>
        <animate attributeName="rx" values="4;46" dur="4s" fill="freeze" />
        <animate attributeName="ry" values="2;23" dur="4s" fill="freeze" />
      </ellipse>
      {[0, 1, 2].map((i) => {
        const [dx, dy] = iso(4.9, 0.7, 1.0);
        return (
          <circle key={i} cx={dx} cy={dy} r={2} fill="#7dd3fc">
            <animate attributeName="cy" values={`${dy};${dy + 30}`} dur="0.9s" begin={`${i * 0.3}s`} repeatCount="indefinite" />
          </circle>
        );
      })}
    </g>
  );
}

export default memo(HouseScene);
