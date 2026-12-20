import { serviceById } from "./catalog.ts";
import { matchComuna, matchService, normalize } from "./engine.ts";
import type { ToolName, ToolResult } from "./mcp.ts";
import { SCOPES } from "./types.ts";
import type { ContractStatus, Grant, Locale, Scope, ServiceId } from "./types.ts";

// The demo agent: fixed rules, not a language model. It only reaches the world
// through the MCP tools, like any other client.

export type Permission = "allow" | "ask" | "block";
export interface Policy {
  permissions: Record<Scope, Permission>;
  /** Highest price, in CLP, the agent may commit without asking. */
  limit: number;
}

export interface ParsedTask {
  service: ServiceId | null;
  comuna: string;
  comunaAssumed: boolean;
  budget: number | null;
}

const UNIT = "(k|mil|lucas|thousand)\\b";

function toAmount(digits: string, unit?: string): number {
  if (unit && /^\d{1,3}[.,]\d{1,2}$/.test(digits)) return Math.round(parseFloat(digits.replace(",", ".")) * 1000);
  const value = parseInt(digits.replace(/[.,]/g, ""), 10);
  return unit ? value * 1000 : value;
}

/** Reads "$60.000", "60 mil", "60 lucas", "60k" or "budget 60000". Bare numbers are ignored: they are usually addresses. */
export function parseBudget(text: string): number | null {
  const t = normalize(text);
  const match =
    new RegExp(`\\$\\s*(\\d[\\d.,]*)\\s*${UNIT}`).exec(t) ??
    /\$\s*(\d[\d.,]*)/.exec(t) ??
    new RegExp(`(\\d[\\d.,]*)\\s*${UNIT}`).exec(t) ??
    /(\d[\d.,]*)\s*(?:pesos|clp)\b/.exec(t) ??
    /(?:hasta|maximo|presupuesto|budget|under|max|up to)\D{0,12}(\d[\d.,]*)/.exec(t);
  if (!match) return null;
  const value = toAmount(match[1].replace(/[.,]+$/, ""), match[2]);
  return value > 0 ? value : null;
}

export function parseTask(text: string): ParsedTask {
  const comuna = matchComuna(text);
  return { service: matchService(text), comuna: comuna?.name ?? "Santiago Centro", comunaAssumed: !comuna, budget: parseBudget(text) };
}

export interface CandidateView {
  operator_id: string;
  name: string;
  rating: number;
  eta_minutes: number;
  rate_clp: number;
  within_budget: boolean;
  fit: number;
}

interface ContractView {
  contract_id: string;
  status: ContractStatus;
  reason?: string;
  evidence?: { label: string; check: "passed" | "failed" }[];
}

export type SayKey =
  | "reading"
  | "unmatched"
  | "understood"
  | "assumedComuna"
  | "searchBlocked"
  | "found"
  | "overBudget"
  | "picked"
  | "overLimit"
  | "askHire"
  | "hireBlocked"
  | "userRejected"
  | "offerSent"
  | "declined"
  | "accepted"
  | "arrived"
  | "checking"
  | "evidenceFailed"
  | "evidenceOk"
  | "askPay"
  | "payBlocked"
  | "payRejected"
  | "paid"
  | "nobody";

export interface ApprovalRequest {
  kind: "hire" | "pay";
  operatorId: string;
  price: number;
  reason: "limit" | "ask" | "budget";
}

export type Outcome = "paid" | "unmatched" | "blocked" | "nobody" | "held";

export interface AgentDeps {
  task: string;
  locale: Locale;
  policy: Policy;
  say(key: SayKey, vars?: Record<string, string | number>): void;
  call(tool: ToolName, args: Record<string, unknown>, grant: Grant): Promise<ToolResult>;
  /** Resolves with the visitor's decision. */
  approve(request: ApprovalRequest): Promise<boolean>;
  /** Resolves once the contract reaches one of the statuses. */
  waitFor(contractId: string, statuses: ContractStatus[]): Promise<void>;
  pause(ms: number): Promise<void>;
  onCandidates?(candidates: CandidateView[], comuna: string): void;
  onPick?(candidate: CandidateView): void;
}

export const grantOf = ({ permissions, limit }: Policy): Grant => ({ scopes: SCOPES.filter((s) => permissions[s] !== "block"), limit });

export async function runAgent(deps: AgentDeps): Promise<Outcome> {
  const { task, locale, policy, say, approve, waitFor, pause } = deps;
  const { permissions, limit } = policy;
  const grant = grantOf(policy);

  async function call<T>(tool: ToolName, args: Record<string, unknown>, as: Grant = grant): Promise<T> {
    const result = await deps.call(tool, args, as);
    if (result.isError) throw new Error(String(result.structuredContent?.message ?? "Tool call failed"));
    return result.structuredContent as T;
  }

  say("reading");
  await pause(900);
  const parsed = parseTask(task);
  if (!parsed.service) {
    say("unmatched");
    return "unmatched";
  }
  say("understood", { service: serviceById(parsed.service).name[locale], comuna: parsed.comuna });
  if (parsed.comunaAssumed) say("assumedComuna", { comuna: parsed.comuna });
  if (permissions.search === "block") {
    say("searchBlocked");
    return "blocked";
  }
  await pause(700);

  const { candidates } = await call<{ candidates: CandidateView[] }>("search_humans", {
    task,
    comuna: parsed.comuna,
    service: parsed.service,
    ...(parsed.budget && { budget_clp: parsed.budget }),
  });
  deps.onCandidates?.(candidates, parsed.comuna);
  say("found", { count: candidates.length });
  await pause(1600);

  if (permissions.hire === "block") {
    say("hireBlocked");
    return "blocked";
  }

  let queue = candidates.filter((c) => c.within_budget);
  const overBudget = queue.length === 0;
  if (overBudget) {
    const cheapest = [...candidates].sort((a, b) => a.rate_clp - b.rate_clp)[0];
    say("overBudget", { budget: parsed.budget ?? 0, name: cheapest.name, price: cheapest.rate_clp });
    queue = [cheapest];
  }

  for (const candidate of queue) {
    const price = candidate.rate_clp;
    deps.onPick?.(candidate);
    say("picked", { name: candidate.name, rating: candidate.rating, eta: candidate.eta_minutes, price });
    await pause(1200);

    const reason = overBudget ? "budget" : price > limit ? "limit" : permissions.hire === "ask" ? "ask" : null;
    if (reason) {
      if (reason === "limit") say("overLimit", { price, limit });
      if (reason === "ask") say("askHire", { name: candidate.name, price });
      if (!(await approve({ kind: "hire", operatorId: candidate.operator_id, price, reason }))) {
        say("userRejected");
        continue;
      }
    }

    // An approval raises the limit for this one offer only.
    const offer = await call<ContractView>(
      "hire_human",
      { operator_id: candidate.operator_id, task, comuna: parsed.comuna, price_clp: price },
      reason ? { ...grant, limit: Math.max(limit, price) } : grant,
    );
    const id = offer.contract_id;
    const read = () => call<ContractView>("get_contract", { contract_id: id });
    say("offerSent", { name: candidate.name, price });

    await waitFor(id, ["accepted", "declined"]);
    if ((await read()).status === "declined") {
      say("declined", { name: candidate.name });
      await pause(900);
      continue;
    }
    say("accepted", { name: candidate.name, eta: candidate.eta_minutes });

    await waitFor(id, ["on_site"]);
    await read();
    say("arrived", { name: candidate.name, comuna: parsed.comuna });

    for (;;) {
      await waitFor(id, ["delivered"]);
      const { evidence = [] } = await read();
      say("checking", { count: evidence.length });
      await pause(1800);
      const failed = evidence.filter((e) => e.check === "failed");
      if (!failed.length) break;
      const label = failed.map((e) => e.label).join(", ");
      say("evidenceFailed", { label });
      await call("request_redo", { contract_id: id, note: label });
    }
    say("evidenceOk");

    if (permissions.pay === "block") {
      say("payBlocked", { price });
      return "held";
    }
    if (permissions.pay === "ask") {
      say("askPay", { name: candidate.name, price });
      if (!(await approve({ kind: "pay", operatorId: candidate.operator_id, price, reason: "ask" }))) {
        say("payRejected");
        return "held";
      }
    }
    await call("release_payment", { contract_id: id, rating: 5 });
    say("paid", { name: candidate.name, price });
    return "paid";
  }

  say("nobody");
  return "nobody";
}
