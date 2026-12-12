// Structural data for the smart-home configurator. All user-visible copy
// (names, descriptions, labels) lives in src/content/{en,es}.ts under `smartHome`.

export type RoomId = "entrance" | "living" | "kitchen" | "bedroom" | "patio";

export type ProductId =
  | "hub"
  | "bulb"
  | "lightstrip"
  | "switch"
  | "plug"
  | "camIndoor"
  | "camOutdoor"
  | "doorbell"
  | "lock"
  | "motion"
  | "contact"
  | "siren"
  | "smoke"
  | "leak"
  | "climate"
  | "speaker"
  | "blinds";

export type CategoryId = "lighting" | "security" | "safety" | "comfort" | "control";

export type IconName =
  | "hub"
  | "bulb"
  | "strip"
  | "switch"
  | "plug"
  | "camera"
  | "cctv"
  | "doorbell"
  | "lock"
  | "motion"
  | "contact"
  | "siren"
  | "smoke"
  | "leak"
  | "climate"
  | "speaker"
  | "blinds";

export interface Product {
  id: ProductId;
  category: CategoryId;
  icon: IconName;
  /** Reference price in CLP, VAT included. */
  price: number;
  /** Rooms where the product can be installed. */
  rooms: RoomId[];
  /** Room used when the product is added from the catalog. */
  defaultRoom: RoomId;
  /** Height (iso units) at which the device is drawn in the scene. */
  z: number;
  /** Needs a Zigbee/Matter hub to work. */
  needsHub: boolean;
}

const ALL_INDOOR: RoomId[] = ["entrance", "living", "kitchen", "bedroom"];
const ALL: RoomId[] = [...ALL_INDOOR, "patio"];

export const PRODUCTS: Product[] = [
  { id: "hub", category: "control", icon: "hub", price: 49990, rooms: ["living"], defaultRoom: "living", z: 0.9, needsHub: false },
  { id: "speaker", category: "control", icon: "speaker", price: 49990, rooms: ALL_INDOOR, defaultRoom: "living", z: 0.9, needsHub: false },
  { id: "bulb", category: "lighting", icon: "bulb", price: 12990, rooms: ALL, defaultRoom: "living", z: 2.5, needsHub: false },
  { id: "lightstrip", category: "lighting", icon: "strip", price: 24990, rooms: ["living", "bedroom", "kitchen"], defaultRoom: "living", z: 1.6, needsHub: false },
  { id: "switch", category: "lighting", icon: "switch", price: 19990, rooms: ALL_INDOOR, defaultRoom: "entrance", z: 1.3, needsHub: false },
  { id: "plug", category: "comfort", icon: "plug", price: 14990, rooms: ALL_INDOOR, defaultRoom: "living", z: 0.4, needsHub: false },
  { id: "climate", category: "comfort", icon: "climate", price: 22990, rooms: ["living", "bedroom"], defaultRoom: "bedroom", z: 2.0, needsHub: false },
  { id: "blinds", category: "comfort", icon: "blinds", price: 89990, rooms: ["living", "bedroom"], defaultRoom: "bedroom", z: 2.2, needsHub: true },
  { id: "camIndoor", category: "security", icon: "camera", price: 39990, rooms: ALL_INDOOR, defaultRoom: "living", z: 2.2, needsHub: false },
  { id: "camOutdoor", category: "security", icon: "cctv", price: 69990, rooms: ["patio", "entrance"], defaultRoom: "patio", z: 2.4, needsHub: false },
  { id: "doorbell", category: "security", icon: "doorbell", price: 59990, rooms: ["entrance"], defaultRoom: "entrance", z: 1.3, needsHub: false },
  { id: "lock", category: "security", icon: "lock", price: 129990, rooms: ["entrance"], defaultRoom: "entrance", z: 1.0, needsHub: false },
  { id: "motion", category: "security", icon: "motion", price: 16990, rooms: ALL, defaultRoom: "patio", z: 2.0, needsHub: true },
  { id: "contact", category: "security", icon: "contact", price: 11990, rooms: ALL_INDOOR, defaultRoom: "entrance", z: 1.6, needsHub: true },
  { id: "siren", category: "security", icon: "siren", price: 29990, rooms: ALL_INDOOR, defaultRoom: "living", z: 2.3, needsHub: true },
  { id: "smoke", category: "safety", icon: "smoke", price: 24990, rooms: ALL_INDOOR, defaultRoom: "kitchen", z: 2.6, needsHub: true },
  { id: "leak", category: "safety", icon: "leak", price: 14990, rooms: ["kitchen"], defaultRoom: "kitchen", z: 0.15, needsHub: true },
];

export const PRODUCT_BY_ID: Record<ProductId, Product> = Object.fromEntries(
  PRODUCTS.map((p) => [p.id, p]),
) as Record<ProductId, Product>;

export const CATEGORIES: CategoryId[] = ["lighting", "security", "safety", "comfort", "control"];

export const CATEGORY_COLOR: Record<CategoryId, string> = {
  lighting: "#f59e0b",
  security: "#00d4ff",
  safety: "#ec4899",
  comfort: "#10b981",
  control: "#a78bfa",
};

/** Room footprints on the isometric grid (x grows right-down, y grows left-down). */
export interface RoomRect {
  id: RoomId;
  x: number;
  y: number;
  w: number;
  d: number;
  outdoor?: boolean;
}

export const ROOMS: RoomRect[] = [
  { id: "bedroom", x: 0, y: 0, w: 4, d: 4.5 },
  { id: "kitchen", x: 4, y: 0, w: 6, d: 4.5 },
  { id: "living", x: 0, y: 4.5, w: 6, d: 4.5 },
  { id: "entrance", x: 6, y: 4.5, w: 4, d: 4.5 },
  { id: "patio", x: 0, y: 9, w: 10, d: 3.2, outdoor: true },
];

export const ROOM_BY_ID: Record<RoomId, RoomRect> = Object.fromEntries(
  ROOMS.map((r) => [r.id, r]),
) as Record<RoomId, RoomRect>;

export const ROOM_ORDER: RoomId[] = ["entrance", "living", "kitchen", "bedroom", "patio"];

/** Device slots inside a room, as fractions of its footprint. */
export function roomSlots(room: RoomRect): { x: number; y: number }[] {
  const cols = room.w >= 6 ? 4 : 3;
  const rows = room.d >= 4 ? 3 : 2;
  const slots: { x: number; y: number }[] = [];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      // Zig-zag so consecutive devices spread across the room.
      const cc = r % 2 === 0 ? c : cols - 1 - c;
      slots.push({
        x: room.x + ((cc + 0.5) / cols) * room.w,
        y: room.y + ((r + 0.5) / rows) * room.d,
      });
    }
  }
  return slots;
}

/** Installed quantities per room and product. */
export type HomeConfig = Record<RoomId, Partial<Record<ProductId, number>>>;

export function emptyConfig(): HomeConfig {
  return { entrance: {}, living: {}, kitchen: {}, bedroom: {}, patio: {} };
}

export type PresetId = "starter" | "secure" | "full";

export const PRESETS: Record<PresetId, HomeConfig> = {
  starter: {
    entrance: { switch: 1 },
    living: { bulb: 2, speaker: 1, plug: 1 },
    kitchen: { bulb: 1 },
    bedroom: { bulb: 1 },
    patio: {},
  },
  secure: {
    entrance: { lock: 1, doorbell: 1, contact: 1 },
    living: { hub: 1, camIndoor: 1, siren: 1, bulb: 1 },
    kitchen: { smoke: 1, bulb: 1 },
    bedroom: { bulb: 1 },
    patio: { camOutdoor: 1, motion: 1, bulb: 1 },
  },
  full: {
    entrance: { lock: 1, doorbell: 1, contact: 1, switch: 1 },
    living: { hub: 1, speaker: 1, camIndoor: 1, siren: 1, bulb: 2, lightstrip: 1, climate: 1, blinds: 1 },
    kitchen: { smoke: 1, leak: 1, bulb: 2, plug: 1 },
    bedroom: { bulb: 1, lightstrip: 1, climate: 1, blinds: 1 },
    patio: { camOutdoor: 1, motion: 1, bulb: 2 },
  },
};

/** Installation: one technical visit plus a per-device fee (CLP, reference). */
export const INSTALL_VISIT = 35000;
export const INSTALL_PER_DEVICE = 7000;

export interface QuoteLine {
  product: Product;
  qty: number;
  subtotal: number;
  /** True when the line was added automatically (e.g. a required hub). */
  auto?: boolean;
}

export interface Quote {
  lines: QuoteLine[];
  devices: number;
  productsTotal: number;
  install: number;
  total: number;
  hubAdded: boolean;
}

export function countOf(config: HomeConfig, id: ProductId): number {
  return ROOM_ORDER.reduce((acc, r) => acc + (config[r][id] ?? 0), 0);
}

export function buildQuote(config: HomeConfig, withInstall: boolean): Quote {
  const totals = new Map<ProductId, number>();
  for (const room of ROOM_ORDER) {
    for (const [id, qty] of Object.entries(config[room]) as [ProductId, number][]) {
      if (qty > 0) totals.set(id, (totals.get(id) ?? 0) + qty);
    }
  }
  const needsHub = [...totals.keys()].some((id) => PRODUCT_BY_ID[id].needsHub);
  const hubAdded = needsHub && !totals.has("hub");

  const lines: QuoteLine[] = PRODUCTS.filter((p) => totals.has(p.id)).map((p) => {
    const qty = totals.get(p.id)!;
    return { product: p, qty, subtotal: qty * p.price };
  });
  if (hubAdded) {
    const hub = PRODUCT_BY_ID.hub;
    lines.unshift({ product: hub, qty: 1, subtotal: hub.price, auto: true });
  }

  const devices = lines.reduce((acc, l) => acc + l.qty, 0);
  const productsTotal = lines.reduce((acc, l) => acc + l.subtotal, 0);
  const install = withInstall && devices > 0 ? INSTALL_VISIT + devices * INSTALL_PER_DEVICE : 0;
  return { lines, devices, productsTotal, install, total: productsTotal + install, hubAdded };
}

/** 0–100 scores used by the "how smart is your home" meters. */
export function homeScores(config: HomeConfig) {
  const has = (id: ProductId, room?: RoomId) =>
    room ? (config[room][id] ?? 0) > 0 : countOf(config, id) > 0;
  const lightRooms = ROOM_ORDER.filter((r) => has("bulb", r) || has("lightstrip", r) || has("switch", r)).length;

  const security =
    (has("lock") ? 20 : 0) +
    (has("doorbell") ? 10 : 0) +
    (has("camOutdoor") ? 20 : 0) +
    (has("camIndoor") ? 10 : 0) +
    (has("motion", "patio") || has("motion", "entrance") ? 15 : has("motion") ? 8 : 0) +
    (has("contact") ? 10 : 0) +
    (has("siren") ? 10 : 0) +
    (has("smoke") ? 5 : 0);

  const comfort =
    lightRooms * 10 +
    (has("climate") ? 15 : 0) +
    (has("blinds") ? 15 : 0) +
    (has("speaker") ? 10 : 0) +
    (has("lightstrip") ? 10 : 0);

  const savings =
    (has("plug") ? 25 : 0) +
    (has("climate") ? 25 : 0) +
    (has("motion") ? 15 : 0) +
    (has("blinds") ? 10 : 0) +
    (has("leak") ? 15 : 0) +
    (has("switch") ? 10 : 0);

  const clamp = (n: number) => Math.max(0, Math.min(100, n));
  return { security: clamp(security), comfort: clamp(comfort), savings: clamp(savings) };
}

export function formatCLP(n: number): string {
  return "$" + Math.round(n).toLocaleString("es-CL");
}
