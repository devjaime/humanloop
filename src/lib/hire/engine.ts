import { COMUNAS, OPERATORS, SERVICES, comunaById, operatorById, serviceById } from "./catalog.ts";
import { HireError } from "./types.ts";
import type { Comuna, Contract, ContractStatus, EvidenceItem, Operator, OperatorAction, ServiceId } from "./types.ts";

export const MAX_PRICE = 1_000_000;
/** Operators turn down offers under this share of their rate. */
const FLOOR = 0.9;

export const normalize = (text: string) =>
  text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");

/** The service a free-text request talks about, or null when nothing matches. */
export function matchService(text: string): ServiceId | null {
  const haystack = normalize(text);
  let best: { id: ServiceId; hits: number; first: number } | null = null;
  for (const service of SERVICES) {
    const positions = service.keywords
      .map((k) => haystack.search(new RegExp(`(^|[^a-z0-9])${k}`)))
      .filter((p) => p >= 0);
    if (!positions.length) continue;
    const hits = positions.length;
    const first = Math.min(...positions);
    if (!best || hits > best.hits || (hits === best.hits && first < best.first)) best = { id: service.id, hits, first };
  }
  return best?.id ?? null;
}

/** Finds a comuna by id or by name inside a longer text. */
export function matchComuna(text: string): Comuna | null {
  const haystack = normalize(text);
  return (
    COMUNAS.find((c) => c.id === haystack.trim()) ??
    COMUNAS.find((c) => new RegExp(`(^|[^a-z])${normalize(c.name)}([^a-z]|$)`).test(haystack)) ??
    (/(^|[^a-z])santiago([^a-z]|$)/.test(haystack) ? comunaById("santiago")! : null)
  );
}

/** City travel time: map units are turned into minutes, never under 6. */
export const etaMinutes = (from: Comuna, to: Comuna) =>
  Math.max(6, Math.round(Math.hypot(from.x - to.x, from.y - to.y) * 0.14 + 5));

export interface Candidate {
  operator: Operator;
  eta: number;
  fit: number;
  withinBudget: boolean;
}

export function searchHumans(input: { service: ServiceId; comuna: Comuna; budget?: number | null }): Candidate[] {
  const pool = OPERATORS.filter((o) => o.service === input.service);
  const cheapest = Math.min(...pool.map((o) => o.rate));
  return pool
    .map((operator) => {
      const eta = etaMinutes(comunaById(operator.comuna)!, input.comuna);
      const withinBudget = !input.budget || operator.rate <= input.budget;
      const quality = (operator.rating - 4) * 45;
      const closeness = Math.max(0, 30 - eta * 0.5);
      const price = (cheapest / operator.rate) * 25;
      const fit = Math.round(Math.min(99, quality + closeness + price) - (withinBudget ? 0 : 25));
      return { operator, eta, withinBudget, fit: Math.max(1, fit) };
    })
    .sort((a, b) => b.fit - a.fit);
}

const NEXT: Record<OperatorAction["type"], { from: ContractStatus[]; to: ContractStatus }> = {
  accept: { from: ["offered"], to: "accepted" },
  decline: { from: ["offered"], to: "declined" },
  depart: { from: ["accepted"], to: "en_route" },
  arrive: { from: ["en_route"], to: "on_site" },
  start: { from: ["on_site"], to: "working" },
  submit: { from: ["working", "redo_requested"], to: "delivered" },
};

function evidenceFor(operatorId: string, complete: boolean): EvidenceItem[] {
  const specs = serviceById(operatorById(operatorId)!.service).evidence;
  return specs.map((spec, i) => ({ ...spec, passed: complete || i < specs.length - 1 }));
}

export function applyOperatorAction(contract: Contract, action: OperatorAction): Contract {
  const rule = NEXT[action.type];
  if (!rule.from.includes(contract.status)) {
    throw new HireError("invalid_transition", `The operator cannot ${action.type} while the contract is ${contract.status}.`);
  }
  const next: Contract = { ...contract, status: rule.to };
  if (action.type === "decline") next.declineReason = offerIsFair(contract) ? "unavailable" : "below_rate";
  if (action.type === "submit") next.evidence = evidenceFor(contract.operatorId, action.complete);
  return next;
}

export const minimumOffer = (operator: Operator) => Math.ceil((operator.rate * FLOOR) / 1000) * 1000;
export const offerIsFair = (c: Contract) => c.price >= minimumOffer(operatorById(c.operatorId)!);

export interface OfferInput {
  operatorId: string;
  comuna: string;
  price: number;
  task: string;
}

/** Where contracts live: browser memory for the console, the id itself for the endpoint. */
export interface Backend {
  create(input: OfferInput): Contract;
  get(id: string): Contract;
  requestRedo(id: string, note: string): Contract;
  release(id: string, rating: number): Contract;
}

function checkOffer(input: OfferInput) {
  const operator = operatorById(input.operatorId);
  if (!operator) throw new HireError("unknown_operator", `No operator "${input.operatorId}". Call search_humans first.`);
  if (!comunaById(input.comuna)) throw new HireError("unknown_comuna", `Unknown comuna "${input.comuna}".`);
  if (!Number.isInteger(input.price) || input.price <= 0 || input.price > MAX_PRICE) {
    throw new HireError("invalid_argument", `price_clp must be a whole number between 1 and ${MAX_PRICE}.`);
  }
}

function checkRedo(contract: Contract) {
  if (contract.status !== "delivered") {
    throw new HireError("invalid_transition", `A redo needs delivered evidence; the contract is ${contract.status}.`);
  }
  if (contract.evidence.every((e) => e.passed)) {
    throw new HireError("invalid_transition", "All evidence passed its checks, so there is nothing to redo.");
  }
}

function checkRelease(contract: Contract, rating: number) {
  if (contract.status !== "delivered") {
    throw new HireError("invalid_transition", `Payment stays in escrow: the contract is ${contract.status}, not delivered.`);
  }
  if (contract.evidence.some((e) => !e.passed)) {
    throw new HireError("evidence_incomplete", "Payment stays in escrow: part of the evidence failed its check. Call request_redo.");
  }
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
    throw new HireError("invalid_argument", "rating must be a whole number from 1 to 5.");
  }
}

/** Contracts held in memory. The human side is driven from outside with `act`. */
export class MemoryBackend implements Backend {
  private contracts = new Map<string, Contract>();
  private listeners = new Set<(c: Contract) => void>();
  private now: () => number;

  constructor(now: () => number = Date.now) {
    this.now = now;
  }

  create(input: OfferInput): Contract {
    checkOffer(input);
    // The count keeps ids unique when two offers go out in the same second.
    const id = encodeId({ ...input, at: Math.floor(this.now() / 1000) + this.contracts.size });
    return this.save({ ...input, id, status: "offered", evidence: [] });
  }

  get(id: string): Contract {
    const found = this.contracts.get(id);
    if (!found) throw new HireError("unknown_contract", `No contract "${id}".`);
    return found;
  }

  act(id: string, action: OperatorAction): Contract {
    return this.save(applyOperatorAction(this.get(id), action));
  }

  requestRedo(id: string, _note: string): Contract {
    const contract = this.get(id);
    checkRedo(contract);
    return this.save({ ...contract, status: "redo_requested" });
  }

  release(id: string, rating: number): Contract {
    const contract = this.get(id);
    checkRelease(contract, rating);
    return this.save({ ...contract, status: "released", rating, receiptId: receiptOf(id) });
  }

  subscribe(listener: (c: Contract) => void): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  private save(contract: Contract): Contract {
    this.contracts.set(contract.id, contract);
    this.listeners.forEach((l) => l(contract));
    return contract;
  }
}

interface IdParts {
  operatorId: string;
  comuna: string;
  price: number;
  at: number;
}

const checksum = (text: string) =>
  [...text].reduce((sum, ch) => (sum * 31 + ch.charCodeAt(0)) % 46_656, 7).toString(36).padStart(3, "0");

export function encodeId({ operatorId, comuna, price, at }: IdParts): string {
  const body = [
    OPERATORS.findIndex((o) => o.id === operatorId).toString(36),
    COMUNAS.findIndex((c) => c.id === comuna).toString(36),
    price.toString(36),
    at.toString(36),
  ].join("-");
  return `ctr_${body}-${checksum(body)}`;
}

export function decodeId(id: string): IdParts | null {
  const match = /^(?:ctr|rcp)_([0-9a-z]+)-([0-9a-z]+)-([0-9a-z]+)-([0-9a-z]+)-([0-9a-z]{3})$/.exec(id);
  if (!match) return null;
  const [, op, com, price, at, check] = match;
  if (checksum([op, com, price, at].join("-")) !== check) return null;
  const operator = OPERATORS[parseInt(op, 36)];
  const comuna = COMUNAS[parseInt(com, 36)];
  if (!operator || !comuna) return null;
  return { operatorId: operator.id, comuna: comuna.id, price: parseInt(price, 36), at: parseInt(at, 36) };
}

const receiptOf = (id: string) => id.replace(/^ctr_/, "rcp_");

/** Seconds after the offer at which the automatic operator takes each step. */
export const AUTO_TIMELINE: { at: number; action: OperatorAction }[] = [
  { at: 3, action: { type: "accept" } },
  { at: 5, action: { type: "depart" } },
  { at: 11, action: { type: "arrive" } },
  { at: 13, action: { type: "start" } },
  { at: 20, action: { type: "submit", complete: true } },
];

/**
 * No storage: the contract id carries the offer and its time, and an automatic
 * operator moves the contract forward with the clock.
 */
export class StatelessBackend implements Backend {
  private now: () => number;

  constructor(now: () => number = Date.now) {
    this.now = now;
  }

  create(input: OfferInput): Contract {
    checkOffer(input);
    const id = encodeId({ ...input, at: Math.floor(this.now() / 1000) });
    return { ...input, id, status: "offered", evidence: [] };
  }

  get(id: string): Contract {
    const parts = decodeId(id);
    if (!parts) throw new HireError("unknown_contract", `No contract "${id}". Copy the contract_id exactly as hire_human returned it.`);
    const { at, ...offer } = parts;
    let contract: Contract = { ...offer, id: id.replace(/^rcp_/, "ctr_"), task: "", status: "offered", evidence: [] };
    const elapsed = this.now() / 1000 - at;
    for (const step of AUTO_TIMELINE) {
      if (elapsed < step.at) break;
      if (step.action.type === "accept" && !offerIsFair(contract)) return applyOperatorAction(contract, { type: "decline" });
      contract = applyOperatorAction(contract, step.action);
    }
    if (id.startsWith("rcp_") && contract.status === "delivered") {
      contract = { ...contract, status: "released", receiptId: id };
    }
    return contract;
  }

  requestRedo(id: string, _note: string): Contract {
    const contract = this.get(id);
    checkRedo(contract);
    return contract;
  }

  release(id: string, rating: number): Contract {
    const contract = this.get(id);
    checkRelease(contract, rating);
    return { ...contract, status: "released", rating, receiptId: receiptOf(contract.id) };
  }
}
