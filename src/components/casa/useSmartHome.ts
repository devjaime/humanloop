"use client";

import { useEffect, useReducer, useRef } from "react";
import {
  PRESETS,
  PRODUCT_BY_ID,
  ROOM_BY_ID,
  ROOM_ORDER,
  roomSlots,
  emptyConfig,
  type HomeConfig,
  type PresetId,
  type ProductId,
  type RoomId,
} from "./catalog";

export type SceneId = "home" | "night" | "away" | "movie";

export interface DeviceInstance {
  key: string;
  room: RoomId;
  product: ProductId;
  index: number;
}

export interface SmartHomeState {
  config: HomeConfig;
  /** On/off (or locked/armed/closed) per device instance key. Missing = on. */
  on: Record<string, boolean>;
  night: boolean;
  selectedRoom: RoomId;
  withInstall: boolean;
  lastScene: SceneId | null;
}

type Action =
  | { type: "add"; room: RoomId; product: ProductId }
  | { type: "remove"; room: RoomId; product: ProductId }
  | { type: "toggle"; key: string }
  | { type: "setOn"; keys: string[]; value: boolean }
  | { type: "night"; value: boolean }
  | { type: "select"; room: RoomId }
  | { type: "preset"; id: PresetId }
  | { type: "clear" }
  | { type: "scene"; id: SceneId }
  | { type: "install"; value: boolean }
  | { type: "hydrate"; config: HomeConfig; withInstall: boolean };

const STORAGE_KEY = "hl-smarthome-v1";
const MAX_PER_ROOM = 6;

export function deviceKey(room: RoomId, product: ProductId, index: number) {
  return `${room}:${product}:${index}`;
}

export function instancesOf(config: HomeConfig): DeviceInstance[] {
  const out: DeviceInstance[] = [];
  for (const room of ROOM_ORDER) {
    for (const [product, qty] of Object.entries(config[room]) as [ProductId, number][]) {
      for (let i = 0; i < qty; i++) out.push({ key: deviceKey(room, product, i), room, product, index: i });
    }
  }
  return out;
}

const LIGHTS: ProductId[] = ["bulb", "lightstrip", "switch"];

/** Target state per device for each scene; undefined keeps the current value. */
function sceneRule(scene: SceneId, room: RoomId, product: ProductId): boolean | undefined {
  const isLight = LIGHTS.includes(product);
  switch (scene) {
    case "home":
      if (isLight) return true;
      if (product === "lock") return false;
      if (product === "camIndoor" || product === "siren") return false;
      if (product === "blinds") return false;
      return true;
    case "night":
      if (isLight) return room === "patio" || (room === "entrance" && product === "switch");
      if (product === "speaker" || product === "plug") return false;
      return true;
    case "away":
      if (isLight || product === "climate" || product === "speaker" || product === "plug") return false;
      return true;
    case "movie":
      if (isLight) return room === "living" && product === "lightstrip";
      if (product === "camIndoor") return false;
      return true;
  }
}

function reducer(state: SmartHomeState, action: Action): SmartHomeState {
  switch (action.type) {
    case "add": {
      const p = PRODUCT_BY_ID[action.product];
      if (!p.rooms.includes(action.room)) return state;
      const current = state.config[action.room][action.product] ?? 0;
      const roomTotal = Object.values(state.config[action.room]).reduce((a, b) => a + (b ?? 0), 0);
      if (roomTotal >= roomSlots(ROOM_BY_ID[action.room]).length || current >= MAX_PER_ROOM) return state;
      const config = { ...state.config, [action.room]: { ...state.config[action.room], [action.product]: current + 1 } };
      return { ...state, config, selectedRoom: action.room };
    }
    case "remove": {
      const current = state.config[action.room][action.product] ?? 0;
      if (current <= 0) return state;
      const roomCfg = { ...state.config[action.room] };
      if (current === 1) delete roomCfg[action.product];
      else roomCfg[action.product] = current - 1;
      const on = { ...state.on };
      delete on[deviceKey(action.room, action.product, current - 1)];
      return { ...state, config: { ...state.config, [action.room]: roomCfg }, on };
    }
    case "toggle":
      return { ...state, on: { ...state.on, [action.key]: !(state.on[action.key] ?? true) }, lastScene: null };
    case "setOn": {
      const on = { ...state.on };
      for (const k of action.keys) on[k] = action.value;
      return { ...state, on };
    }
    case "night":
      return { ...state, night: action.value };
    case "select":
      return { ...state, selectedRoom: action.room };
    case "preset":
      return { ...state, config: structuredClone(PRESETS[action.id]), on: {}, lastScene: null };
    case "clear":
      return { ...state, config: emptyConfig(), on: {}, lastScene: null };
    case "scene": {
      const on = { ...state.on };
      for (const d of instancesOf(state.config)) {
        const v = sceneRule(action.id, d.room, d.product);
        if (v !== undefined) on[d.key] = v;
      }
      const night = action.id === "night" || action.id === "movie" ? true : state.night;
      return { ...state, on, night, lastScene: action.id };
    }
    case "install":
      return { ...state, withInstall: action.value };
    case "hydrate":
      return { ...state, config: action.config, withInstall: action.withInstall };
  }
}

const initialState: SmartHomeState = {
  config: structuredClone(PRESETS.secure),
  on: {},
  night: true,
  selectedRoom: "living",
  withInstall: true,
  lastScene: null,
};

function isValidConfig(value: unknown): value is HomeConfig {
  if (!value || typeof value !== "object") return false;
  return ROOM_ORDER.every((room) => {
    const r = (value as Record<string, unknown>)[room];
    if (!r || typeof r !== "object") return false;
    return Object.entries(r as Record<string, unknown>).every(
      ([id, qty]) =>
        id in PRODUCT_BY_ID &&
        typeof qty === "number" &&
        Number.isInteger(qty) &&
        qty >= 0 &&
        qty <= MAX_PER_ROOM &&
        PRODUCT_BY_ID[id as ProductId].rooms.includes(room),
    );
  });
}

export function useSmartHome() {
  const [state, dispatch] = useReducer(reducer, initialState);
  const hydrated = useRef(false);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as { config?: unknown; withInstall?: unknown };
        if (isValidConfig(parsed.config)) {
          dispatch({ type: "hydrate", config: parsed.config, withInstall: parsed.withInstall !== false });
        }
      }
    } catch {
      // Corrupt or unavailable storage: keep the default preset.
    }
    hydrated.current = true;
  }, []);

  useEffect(() => {
    if (!hydrated.current) return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify({ config: state.config, withInstall: state.withInstall }));
    } catch {
      // Storage full or blocked: persistence is best-effort.
    }
  }, [state.config, state.withInstall]);

  const isOn = (key: string) => state.on[key] ?? true;

  return { state, dispatch, isOn };
}
