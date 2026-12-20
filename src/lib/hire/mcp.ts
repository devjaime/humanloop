import { COMUNAS, SERVICES, comunaById, operatorById, serviceById } from "./catalog.ts";
import { MAX_PRICE, matchComuna, matchService, minimumOffer, searchHumans } from "./engine.ts";
import type { Backend } from "./engine.ts";
import { HireError, SERVICE_IDS } from "./types.ts";
import type { Contract, Grant, Locale, Scope, ServiceId } from "./types.ts";

export const PROTOCOL_VERSIONS = ["2025-11-25", "2025-06-18", "2025-03-26", "2024-11-05"];
export const SANDBOX_NOTICE = "Sandbox: operators are demo profiles, nobody is contacted and no money moves.";

/** Permissions of a client that connects with the URL alone. */
export const DEFAULT_GRANT: Grant = { scopes: ["search", "hire", "pay"], limit: 100_000 };

export interface RpcRequest {
  jsonrpc: "2.0";
  id?: string | number | null;
  method: string;
  params?: Record<string, unknown>;
}

export interface ToolResult {
  content: { type: "text"; text: string }[];
  structuredContent?: Record<string, unknown>;
  isError?: boolean;
}

export interface RpcResponse {
  jsonrpc: "2.0";
  id: string | number | null;
  result?: unknown;
  error?: { code: number; message: string };
}

export interface McpContext {
  backend: Backend;
  grant: Grant;
  locale: Locale;
}

type Args = Record<string, unknown>;

interface Tool {
  name: ToolName;
  scope: Scope;
  description: string;
  inputSchema: Record<string, unknown>;
  annotations: { title: string; readOnlyHint: boolean; destructiveHint: boolean; idempotentHint: boolean; openWorldHint: boolean };
  run(args: Args, ctx: McpContext): Record<string, unknown>;
}

export type ToolName = "search_humans" | "hire_human" | "get_contract" | "request_redo" | "release_payment";

const contractId = { type: "string", description: "The contract_id returned by hire_human, copied exactly." };

const annotate = (title: string, readOnly: boolean, idempotent: boolean) => ({
  title,
  readOnlyHint: readOnly,
  destructiveHint: !readOnly,
  idempotentHint: idempotent,
  openWorldHint: true,
});

function text(args: Args, key: string, required = true): string {
  const value = args[key];
  if (value === undefined && !required) return "";
  if (typeof value !== "string" || (required && !value.trim())) throw new HireError("invalid_argument", `${key} must be a non-empty string.`);
  if (value.length > 500) throw new HireError("invalid_argument", `${key} must be at most 500 characters.`);
  return value.trim();
}

function amount(args: Args, key: string): number | null {
  const value = args[key];
  if (value === undefined || value === null) return null;
  if (typeof value !== "number" || !Number.isInteger(value) || value <= 0) throw new HireError("invalid_argument", `${key} must be a positive whole number.`);
  return value;
}

function comunaArg(args: Args) {
  const raw = text(args, "comuna");
  const comuna = matchComuna(raw);
  if (!comuna) throw new HireError("unknown_comuna", `"${raw}" is not covered. Covered: ${COMUNAS.map((c) => c.name).join(", ")}.`);
  return comuna;
}

const ESCROW: Partial<Record<Contract["status"], string>> = { declined: "refunded", released: "released" };

const NEXT_STEP: Record<Contract["status"], string> = {
  offered: "The operator is reading the offer. Call get_contract again in a few seconds.",
  declined: "The operator said no and the escrow was refunded. Hire another operator, or raise the offer.",
  accepted: "The operator accepted and is about to leave. Call get_contract again.",
  en_route: "The operator is on the way. Call get_contract again.",
  on_site: "The operator checked in at the address. Call get_contract again.",
  working: "Work in progress. Call get_contract again.",
  delivered: "Check the evidence, then call release_payment, or request_redo if an item failed.",
  redo_requested: "The operator is redoing the failed item. Call get_contract again.",
  released: "Closed. The receipt_id is the proof of payment.",
};

export function describeContract(c: Contract, locale: Locale): Record<string, unknown> {
  const operator = operatorById(c.operatorId)!;
  return {
    contract_id: c.id,
    status: c.status,
    operator: { id: operator.id, name: operator.name, credential: operator.credential[locale] },
    comuna: comunaById(c.comuna)!.name,
    price_clp: c.price,
    escrow: ESCROW[c.status] ?? "held",
    ...(c.status === "declined" && {
      reason: c.declineReason,
      ...(c.declineReason === "below_rate" && { minimum_offer_clp: minimumOffer(operator) }),
    }),
    ...(c.evidence.length > 0 && {
      evidence: c.evidence.map((e) => ({ type: e.kind, label: e.label[locale], check: e.passed ? "passed" : "failed" })),
    }),
    ...(c.rating !== undefined && { rating: c.rating }),
    ...(c.receiptId && { receipt_id: c.receiptId }),
    next: NEXT_STEP[c.status],
  };
}

export const TOOLS: Tool[] = [
  {
    name: "search_humans",
    scope: "search",
    description:
      "Find verified people in Santiago, Chile who can do a physical-world task. Returns candidates ranked by fit, with price, rating, credential and travel time. " +
      SANDBOX_NOTICE,
    inputSchema: {
      type: "object",
      properties: {
        task: { type: "string", description: "What has to be done, in plain words (English or Spanish)." },
        comuna: { type: "string", description: `District where the work happens. One of: ${COMUNAS.map((c) => c.name).join(", ")}.` },
        service: { type: "string", enum: [...SERVICE_IDS], description: "Optional. Inferred from the task when omitted." },
        budget_clp: { type: "integer", minimum: 1, description: "Optional maximum price in Chilean pesos." },
      },
      required: ["task", "comuna"],
    },
    annotations: annotate("Search humans", true, true),
    run(args, { locale }) {
      const task = text(args, "task");
      const comuna = comunaArg(args);
      const asked = args.service;
      if (asked !== undefined && !SERVICE_IDS.includes(asked as ServiceId)) throw new HireError("invalid_argument", `service must be one of: ${SERVICE_IDS.join(", ")}.`);
      const service = (asked as ServiceId | undefined) ?? matchService(task);
      if (!service) {
        return { service: null, candidates: [], available_services: SERVICES.map((s) => ({ id: s.id, name: s.name[locale] })), next: "No service matched the task. Pass one of available_services as service." };
      }
      const budget = amount(args, "budget_clp");
      return {
        service,
        service_name: serviceById(service).name[locale],
        comuna: comuna.name,
        candidates: searchHumans({ service, comuna, budget }).map(({ operator, eta, fit, withinBudget }) => ({
          operator_id: operator.id,
          name: operator.name,
          credential: operator.credential[locale],
          rating: operator.rating,
          completed_jobs: operator.jobs,
          base_comuna: comunaById(operator.comuna)!.name,
          eta_minutes: eta,
          rate_clp: operator.rate,
          within_budget: withinBudget,
          fit,
        })),
        next: "Call hire_human with the operator_id and the price you offer.",
      };
    },
  },
  {
    name: "hire_human",
    scope: "hire",
    description:
      "Send a paid offer to one operator. The price is held in escrow until you approve the evidence. The operator is free to decline, so always check get_contract. " +
      SANDBOX_NOTICE,
    inputSchema: {
      type: "object",
      properties: {
        operator_id: { type: "string", description: "operator_id from search_humans." },
        task: { type: "string", description: "Instructions the operator will read before accepting." },
        comuna: { type: "string", description: "District where the work happens." },
        price_clp: { type: "integer", minimum: 1, maximum: MAX_PRICE, description: "Total offered in Chilean pesos." },
      },
      required: ["operator_id", "task", "comuna", "price_clp"],
    },
    annotations: annotate("Hire a human", false, false),
    run(args, { backend, grant, locale }) {
      const price = amount(args, "price_clp");
      if (price === null) throw new HireError("invalid_argument", "price_clp is required.");
      if (price > grant.limit) throw new HireError("limit_exceeded", `This connection may spend up to ${grant.limit} CLP per contract and the offer is ${price}. Ask your user to raise the limit.`);
      const contract = backend.create({ operatorId: text(args, "operator_id"), task: text(args, "task"), comuna: comunaArg(args).id, price });
      return { ...describeContract(contract, locale), notice: SANDBOX_NOTICE };
    },
  },
  {
    name: "get_contract",
    scope: "search",
    description: "Read the live state of a contract: offer, travel, check-in, work, evidence and escrow. Accepts a contract_id or a receipt_id.",
    inputSchema: { type: "object", properties: { contract_id: contractId }, required: ["contract_id"] },
    annotations: annotate("Get contract", true, true),
    run: (args, { backend, locale }) => describeContract(backend.get(text(args, "contract_id")), locale),
  },
  {
    name: "request_redo",
    scope: "hire",
    description: "Send the work back when an evidence item failed its check. The payment stays in escrow.",
    inputSchema: {
      type: "object",
      properties: { contract_id: contractId, note: { type: "string", description: "What has to be corrected." } },
      required: ["contract_id", "note"],
    },
    annotations: annotate("Request redo", false, false),
    run: (args, { backend, locale }) => describeContract(backend.requestRedo(text(args, "contract_id"), text(args, "note")), locale),
  },
  {
    name: "release_payment",
    scope: "pay",
    description: "Approve the evidence, pay the operator from escrow and close the contract. Refused while any evidence item is failing. " + SANDBOX_NOTICE,
    inputSchema: {
      type: "object",
      properties: { contract_id: contractId, rating: { type: "integer", minimum: 1, maximum: 5, description: "Rating for the operator." } },
      required: ["contract_id", "rating"],
    },
    annotations: annotate("Release payment", false, true),
    run(args, { backend, locale }) {
      const rating = amount(args, "rating");
      if (rating === null) throw new HireError("invalid_argument", "rating is required.");
      return { ...describeContract(backend.release(text(args, "contract_id"), rating), locale), notice: SANDBOX_NOTICE };
    },
  },
];

const asResult = (data: Record<string, unknown>, isError = false): ToolResult => ({
  content: [{ type: "text", text: JSON.stringify(data) }],
  structuredContent: data,
  ...(isError && { isError: true }),
});

function callTool(params: Record<string, unknown>, ctx: McpContext): ToolResult | null {
  const tool = TOOLS.find((t) => t.name === params.name);
  if (!tool) return null;
  const args = params.arguments ?? {};
  try {
    if (!ctx.grant.scopes.includes(tool.scope)) throw new HireError("missing_scope", `This connection does not have the "${tool.scope}" permission. Ask your user to grant it.`);
    if (typeof args !== "object" || Array.isArray(args)) throw new HireError("invalid_argument", "arguments must be an object.");
    return asResult(tool.run(args as Args, ctx));
  } catch (error) {
    if (error instanceof HireError) return asResult({ error: error.code, message: error.message }, true);
    throw error;
  }
}

/** Handles one JSON-RPC message. Returns null for notifications. */
export function handleRpc(message: unknown, ctx: McpContext): RpcResponse | null {
  const fail = (id: RpcResponse["id"], code: number, msg: string): RpcResponse => ({ jsonrpc: "2.0", id, error: { code, message: msg } });
  if (typeof message !== "object" || message === null || Array.isArray(message)) return fail(null, -32600, "Invalid request");
  const { jsonrpc, id, method, params } = message as RpcRequest;
  if (jsonrpc !== "2.0" || typeof method !== "string") return fail(null, -32600, "Invalid request");
  if (id === undefined || id === null) return null;
  const ok = (result: unknown): RpcResponse => ({ jsonrpc: "2.0", id, result });

  switch (method) {
    case "initialize": {
      const asked = params?.protocolVersion;
      return ok({
        protocolVersion: PROTOCOL_VERSIONS.includes(asked as string) ? asked : PROTOCOL_VERSIONS[0],
        capabilities: { tools: {} },
        serverInfo: { name: "humanloop", title: "HumanLoop", version: "1.0.0" },
        instructions:
          "Hire people for tasks in the physical world: search_humans, hire_human, poll get_contract until it is delivered, check the evidence, then release_payment. " + SANDBOX_NOTICE,
      });
    }
    case "ping":
      return ok({});
    case "tools/list":
      return ok({
        tools: TOOLS.filter((t) => ctx.grant.scopes.includes(t.scope)).map(({ name, description, inputSchema, annotations }) => ({ name, title: annotations.title, description, inputSchema, annotations })),
      });
    case "tools/call": {
      const result = callTool(params ?? {}, ctx);
      return result ? ok(result) : fail(id, -32602, `Unknown tool: ${String(params?.name)}`);
    }
    default:
      return fail(id, -32601, `Method not found: ${method}`);
  }
}
