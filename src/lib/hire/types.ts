export type Locale = "en" | "es";
export type Localized = Record<Locale, string>;

/** Same order as the skill cards in the landing (t.skills.items). */
export const SERVICE_IDS = [
  "presence",
  "legal",
  "logistics",
  "plumbing",
  "electrical",
  "errands",
  "translation",
  "visual",
] as const;
export type ServiceId = (typeof SERVICE_IDS)[number];

export type EvidenceKind = "photo" | "document" | "measure" | "signature";

export interface EvidenceSpec {
  kind: EvidenceKind;
  label: Localized;
}

export interface Service {
  id: ServiceId;
  name: Localized;
  role: Localized;
  keywords: string[];
  evidence: EvidenceSpec[];
}

export interface Comuna {
  id: string;
  name: string;
  /** Position on the 640 x 420 city map. */
  x: number;
  y: number;
}

export interface AvatarLook {
  skin: string;
  hair: string;
  style: "short" | "long" | "bun" | "curly" | "bald";
  gear: "helmet" | "cap" | "glasses" | "headset" | "none";
  shirt: string;
  beard?: boolean;
}

export interface Operator {
  id: string;
  name: string;
  service: ServiceId;
  comuna: string;
  rate: number;
  rating: number;
  jobs: number;
  credential: Localized;
  look: AvatarLook;
}

export type ContractStatus =
  | "offered"
  | "declined"
  | "accepted"
  | "en_route"
  | "on_site"
  | "working"
  | "delivered"
  | "redo_requested"
  | "released";

export interface EvidenceItem extends EvidenceSpec {
  passed: boolean;
}

export interface Contract {
  id: string;
  operatorId: string;
  comuna: string;
  price: number;
  task: string;
  status: ContractStatus;
  declineReason?: "below_rate" | "unavailable";
  evidence: EvidenceItem[];
  rating?: number;
  receiptId?: string;
}

/** What the human does. The agent has no access to these actions. */
export type OperatorAction =
  | { type: "accept" }
  | { type: "decline" }
  | { type: "depart" }
  | { type: "arrive" }
  | { type: "start" }
  | { type: "submit"; complete: boolean };

export const SCOPES = ["search", "hire", "pay"] as const;
export type Scope = (typeof SCOPES)[number];

/** What a connected agent may do, and the most it may spend on one contract. */
export interface Grant {
  scopes: Scope[];
  limit: number;
}

export type HireErrorCode =
  | "missing_scope"
  | "limit_exceeded"
  | "unknown_operator"
  | "unknown_comuna"
  | "unknown_contract"
  | "invalid_argument"
  | "invalid_transition"
  | "evidence_incomplete";

export class HireError extends Error {
  code: HireErrorCode;
  constructor(code: HireErrorCode, message: string) {
    super(message);
    this.name = "HireError";
    this.code = code;
  }
}
