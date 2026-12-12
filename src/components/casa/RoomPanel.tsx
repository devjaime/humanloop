"use client";

import { Minus, Plus } from "lucide-react";
import type { content } from "@/content/en";
import { CATEGORY_COLOR, PRODUCTS, ROOM_ORDER, formatCLP, type HomeConfig, type ProductId, type RoomId } from "./catalog";
import { DEVICE_ICON } from "./icons";

type SH = typeof content.smartHome;

interface Props {
  t: SH;
  config: HomeConfig;
  selectedRoom: RoomId;
  onSelectRoom: (room: RoomId) => void;
  onAdd: (room: RoomId, product: ProductId) => void;
  onRemove: (room: RoomId, product: ProductId) => void;
}

export default function RoomPanel({ t, config, selectedRoom, onSelectRoom, onAdd, onRemove }: Props) {
  const available = PRODUCTS.filter((p) => p.rooms.includes(selectedRoom));
  const roomCount = (room: RoomId) => Object.values(config[room]).reduce((a, b) => a + (b ?? 0), 0);

  return (
    <div className="rounded-2xl border border-secondary/15 bg-surface-card/60 p-5">
      <div className="flex flex-wrap gap-2 mb-5" role="tablist" aria-label={t.sim.roomTitle}>
        {ROOM_ORDER.map((room) => {
          const active = room === selectedRoom;
          const n = roomCount(room);
          return (
            <button
              key={room}
              role="tab"
              aria-selected={active}
              onClick={() => onSelectRoom(room)}
              className={`px-3 py-1.5 rounded-full text-xs font-mono transition-all border ${
                active
                  ? "bg-secondary text-surface border-secondary"
                  : "border-secondary/20 text-text-secondary hover:border-secondary/50 hover:text-text-primary"
              }`}
            >
              {t.rooms[room]}
              {n > 0 && <span className={`ml-1.5 ${active ? "text-surface/70" : "text-secondary"}`}>{n}</span>}
            </button>
          );
        })}
      </div>

      <h3 className="text-sm font-semibold text-text-primary mb-1">
        {t.sim.roomTitle} <span className="text-secondary">{t.rooms[selectedRoom]}</span>
      </h3>
      <p className="text-xs text-text-muted mb-4">{t.sim.roomHint}</p>

      <ul className="space-y-2">
        {available.map((p) => {
          const Icon = DEVICE_ICON[p.icon];
          const qty = config[selectedRoom][p.id] ?? 0;
          const color = CATEGORY_COLOR[p.category];
          const name = t.products[p.id].name;
          return (
            <li
              key={p.id}
              className={`flex items-center gap-3 rounded-xl border px-3 py-2 transition-colors ${
                qty > 0 ? "border-secondary/30 bg-secondary/5" : "border-white/5 bg-surface/40"
              }`}
            >
              <span
                className="w-8 h-8 shrink-0 rounded-lg flex items-center justify-center"
                style={{ backgroundColor: `${color}22`, color }}
              >
                <Icon className="w-4 h-4" />
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-xs font-medium text-text-primary truncate">{name}</p>
                <p className="text-[11px] font-mono text-text-muted">{formatCLP(p.price)}</p>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  onClick={() => onRemove(selectedRoom, p.id)}
                  disabled={qty === 0}
                  aria-label={`${t.sim.remove} ${name}`}
                  className="w-7 h-7 rounded-lg border border-white/10 flex items-center justify-center text-text-secondary hover:text-text-primary hover:border-secondary/40 disabled:opacity-30 disabled:cursor-not-allowed"
                >
                  <Minus className="w-3.5 h-3.5" />
                </button>
                <span className="w-5 text-center text-xs font-mono text-text-primary" aria-live="polite">
                  {qty}
                </span>
                <button
                  onClick={() => onAdd(selectedRoom, p.id)}
                  aria-label={`${t.sim.add} ${name}`}
                  className="w-7 h-7 rounded-lg bg-secondary/15 border border-secondary/30 flex items-center justify-center text-secondary hover:bg-secondary/25"
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
