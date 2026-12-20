import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { parseBudget, parseTask, runAgent } from "./agent.ts";
import type { ApprovalRequest, Policy, SayKey } from "./agent.ts";
import { COMUNAS, OPERATORS, SERVICES } from "./catalog.ts";
import { MemoryBackend, StatelessBackend, decodeId, encodeId, matchComuna, matchService } from "./engine.ts";
import type { Backend } from "./engine.ts";
import { DEFAULT_GRANT, handleRpc } from "./mcp.ts";
import type { ToolResult } from "./mcp.ts";
import { mintToken, parseGrant, readToken, TOKEN_TTL_SECONDS } from "./token.ts";
import type { Contract, Grant, OperatorAction } from "./types.ts";

// Run with: npm run test:hire

const call = (backend: Backend, name: string, args: unknown, grant: Grant = DEFAULT_GRANT) => {
  const res = handleRpc({ jsonrpc: "2.0", id: 1, method: "tools/call", params: { name, arguments: args } }, { backend, grant, locale: "en" });
  const result = res!.result as ToolResult;
  return { data: result.structuredContent as any, isError: result.isError === true };
};

const offer = { operator_id: "op-marisol", task: "Fix the boiler", comuna: "Ñuñoa", price_clp: 45000 };

describe("catalog", () => {
  it("offers at least two operators per service, all in known comunas", () => {
    for (const s of SERVICES) assert.ok(OPERATORS.filter((o) => o.service === s.id).length >= 2, s.id);
    for (const o of OPERATORS) assert.ok(COMUNAS.some((c) => c.id === o.comuna), o.id);
    assert.equal(new Set(OPERATORS.map((o) => o.id)).size, OPERATORS.length);
  });
});

describe("understanding the request", () => {
  it("finds the service in both languages", () => {
    assert.equal(matchService("Se me rompió el calefont"), "plumbing");
    assert.equal(matchService("My water heater is leaking"), "plumbing");
    assert.equal(matchService("Necesito firmar un contrato en la notaría"), "legal");
    assert.equal(matchService("Retira un paquete y entrégalo"), "logistics");
    assert.equal(matchService("Interpreter for a Mandarin meeting"), "translation");
    assert.equal(matchService("Escríbeme un poema"), null);
  });
  it("finds the comuna with or without accents", () => {
    assert.equal(matchComuna("algo en nunoa hoy")?.id, "nunoa");
    assert.equal(matchComuna("en Peñalolén.")?.id, "penalolen");
    assert.equal(matchComuna("in Santiago")?.id, "santiago");
    assert.equal(matchComuna("Valparaíso"), null);
  });
  it("reads budgets and ignores street numbers", () => {
    assert.equal(parseBudget("tengo $60.000"), 60000);
    assert.equal(parseBudget("máximo 60 lucas"), 60000);
    assert.equal(parseBudget("up to 45k"), 45000);
    assert.equal(parseBudget("$1,5 mil"), 1500);
    assert.equal(parseBudget("presupuesto de 80.000."), 80000);
    assert.equal(parseBudget("Irarrázaval 2401, depto 503"), null);
  });
  it("assumes the city centre when no comuna is named, and says so", () => {
    assert.deepEqual(parseTask("arregla una filtración"), { service: "plumbing", comuna: "Santiago Centro", comunaAssumed: true, budget: null });
  });
});

describe("MCP protocol", () => {
  const ctx = { backend: new MemoryBackend(), grant: DEFAULT_GRANT, locale: "en" as const };
  it("negotiates the version and lists the tools the grant allows", () => {
    const init = handleRpc({ jsonrpc: "2.0", id: 0, method: "initialize", params: { protocolVersion: "2025-03-26" } }, ctx);
    assert.equal((init!.result as any).protocolVersion, "2025-03-26");
    const names = (grant: Grant) => (handleRpc({ jsonrpc: "2.0", id: 1, method: "tools/list" }, { ...ctx, grant })!.result as any).tools.map((t: any) => t.name);
    assert.deepEqual(names(DEFAULT_GRANT), ["search_humans", "hire_human", "get_contract", "request_redo", "release_payment"]);
    assert.deepEqual(names({ scopes: ["search"], limit: 1 }), ["search_humans", "get_contract"]);
  });
  it("answers nothing to notifications and errors to what it does not know", () => {
    assert.equal(handleRpc({ jsonrpc: "2.0", method: "notifications/initialized" }, ctx), null);
    assert.equal(handleRpc({ jsonrpc: "2.0", id: 2, method: "nope" }, ctx)!.error!.code, -32601);
    assert.equal(handleRpc({ jsonrpc: "2.0", id: 3, method: "tools/call", params: { name: "nope" } }, ctx)!.error!.code, -32602);
    for (const bad of [null, 4, [], {}]) assert.equal(handleRpc(bad, ctx)!.error!.code, -32600);
  });
  it("rejects bad arguments as tool errors", () => {
    const b = new MemoryBackend();
    for (const [args, code] of [
      [{ ...offer, price_clp: -5 }, "invalid_argument"],
      [{ ...offer, price_clp: 1.5 }, "invalid_argument"],
      [{ ...offer, price_clp: "45000" }, "invalid_argument"],
      [{ ...offer, task: "" }, "invalid_argument"],
      [{ ...offer, operator_id: "op-nobody" }, "unknown_operator"],
      [{ ...offer, comuna: "Tokyo" }, "unknown_comuna"],
      [[], "invalid_argument"],
    ] as const) {
      const r = call(b, "hire_human", args);
      assert.ok(r.isError);
      assert.equal(r.data.error, code);
    }
  });
  it("marks candidates over budget", () => {
    const { data } = call(new MemoryBackend(), "search_humans", { task: "leak", comuna: "Ñuñoa", budget_clp: 40000 });
    assert.deepEqual(data.candidates.filter((c: any) => !c.within_budget).map((c: any) => c.operator_id), ["op-marisol"]);
  });
});

describe("permissions", () => {
  it("enforces scopes and the spending limit on the server side", () => {
    const b = new MemoryBackend();
    assert.equal(call(b, "hire_human", offer, { scopes: ["search"], limit: 90000 }).data.error, "missing_scope");
    assert.equal(call(b, "hire_human", offer, { scopes: ["hire"], limit: 44999 }).data.error, "limit_exceeded");
    assert.equal(call(b, "hire_human", offer, { scopes: ["hire"], limit: 45000 }).isError, false);
  });
  it("round-trips tokens and refuses altered or expired ones", () => {
    const now = 1_800_000_000_000;
    const { token } = mintToken({ scopes: ["search", "hire"], limit: 70000 }, now);
    assert.deepEqual(readToken(token, now), { scopes: ["search", "hire"], limit: 70000 });
    assert.equal(readToken(token.replace("70000", "90000"), now), null);
    assert.equal(readToken(token.replace("sh", "shp"), now), null);
    assert.equal(readToken(token, now + TOKEN_TTL_SECONDS * 1000), null);
    assert.equal(readToken("", now), null);
  });
  it("validates requested grants", () => {
    assert.deepEqual(parseGrant({ scopes: ["pay", "search"], limit: 5 }), { scopes: ["search", "pay"], limit: 5 });
    for (const bad of [null, {}, { scopes: [], limit: 5 }, { scopes: ["root"], limit: 5 }, { scopes: ["pay"], limit: 0 }, { scopes: ["pay"], limit: 2e6 }]) assert.equal(parseGrant(bad), null);
  });
});

describe("contracts", () => {
  it("keeps the money in escrow until every evidence item passes", () => {
    const b = new MemoryBackend();
    const id = call(b, "hire_human", offer).data.contract_id;
    assert.equal(call(b, "release_payment", { contract_id: id, rating: 5 }).data.error, "invalid_transition");
    for (const type of ["accept", "depart", "arrive", "start"] as const) b.act(id, { type });
    b.act(id, { type: "submit", complete: false });
    assert.equal(call(b, "release_payment", { contract_id: id, rating: 5 }).data.error, "evidence_incomplete");
    assert.equal(call(b, "request_redo", { contract_id: id, note: "blurry" }).data.status, "redo_requested");
    b.act(id, { type: "submit", complete: true });
    assert.equal(call(b, "request_redo", { contract_id: id, note: "x" }).data.error, "invalid_transition");
    const paid = call(b, "release_payment", { contract_id: id, rating: 5 }).data;
    assert.equal(paid.escrow, "released");
    assert.match(paid.receipt_id, /^rcp_/);
    assert.ok(call(b, "release_payment", { contract_id: id, rating: 5 }).isError, "cannot pay twice");
  });
  it("refuses out-of-order operator actions", () => {
    const b = new MemoryBackend();
    const id = call(b, "hire_human", offer).data.contract_id;
    assert.throws(() => b.act(id, { type: "arrive" }));
  });
  it("gives two offers in the same second different ids", () => {
    const b = new MemoryBackend(() => 5000);
    assert.notEqual(call(b, "hire_human", offer).data.contract_id, call(b, "hire_human", offer).data.contract_id);
  });
});

describe("stateless endpoint", () => {
  const clock = { now: 1_800_000_000_000 };
  const b = new StatelessBackend(() => clock.now);
  it("moves the contract with the clock and closes it with a receipt", () => {
    const { contract_id } = call(b, "hire_human", offer).data;
    const at = (s: number) => {
      clock.now = 1_800_000_000_000 + s * 1000;
      return call(b, "get_contract", { contract_id }).data;
    };
    assert.deepEqual([0, 3, 5, 11, 13, 20, 9999].map((s) => at(s).status), ["offered", "accepted", "en_route", "on_site", "working", "delivered", "delivered"]);
    at(10);
    assert.ok(call(b, "release_payment", { contract_id, rating: 5 }).isError);
    at(30);
    const { receipt_id } = call(b, "release_payment", { contract_id, rating: 5 }).data;
    assert.equal(call(b, "get_contract", { contract_id: receipt_id }).data.status, "released");
  });
  it("lets the operator turn down an unfair offer and says the minimum", () => {
    clock.now = 1_800_000_000_000;
    const { contract_id } = call(b, "hire_human", { ...offer, price_clp: 10000 }).data;
    clock.now += 4000;
    const { data } = call(b, "get_contract", { contract_id });
    assert.deepEqual([data.status, data.escrow, data.reason, data.minimum_offer_clp], ["declined", "refunded", "below_rate", 41000]);
  });
  it("rejects mistyped ids", () => {
    const id = encodeId({ operatorId: "op-rosa", comuna: "maipu", price: 18000, at: 1_800_000_000 });
    assert.deepEqual(decodeId(id), { operatorId: "op-rosa", comuna: "maipu", price: 18000, at: 1_800_000_000 });
    assert.equal(decodeId(id.slice(0, -1) + (id.endsWith("a") ? "b" : "a")), null);
    assert.equal(call(b, "get_contract", { contract_id: "ctr_x" }).data.error, "unknown_contract");
  });
});

describe("agent", () => {
  const open: Policy = { permissions: { search: "allow", hire: "allow", pay: "allow" }, limit: 60000 };

  /** Runs the agent against an operator that answers each status from a script. */
  async function run(task: string, policy: Policy, script: { refuse?: string[]; firstEvidenceFails?: boolean; approve?: (r: ApprovalRequest) => boolean } = {}) {
    const backend = new MemoryBackend();
    const said: SayKey[] = [];
    const calls: string[] = [];
    const approvals: ApprovalRequest[] = [];
    let submissions = 0;
    let last: Contract | undefined;
    const reply = (c: Contract): OperatorAction | null => {
      switch (c.status) {
        case "offered": return { type: script.refuse?.includes(c.operatorId) ? "decline" : "accept" };
        case "accepted": return { type: "depart" };
        case "en_route": return { type: "arrive" };
        case "on_site": return { type: "start" };
        case "working":
        case "redo_requested": return { type: "submit", complete: !(script.firstEvidenceFails && submissions++ === 0) };
        default: return null;
      }
    };
    const outcome = await runAgent({
      task, policy, locale: "es",
      say: (k) => said.push(k),
      call: async (name, args, grant) => {
        calls.push(name);
        return handleRpc({ jsonrpc: "2.0", id: 1, method: "tools/call", params: { name, arguments: args } }, { backend, grant, locale: "es" })!.result as ToolResult;
      },
      approve: async (r) => (approvals.push(r), script.approve?.(r) ?? true),
      waitFor: async (id, statuses) => {
        for (last = backend.get(id); !statuses.includes(last.status); last = backend.act(id, reply(last)!));
      },
      pause: async () => {},
    });
    return { outcome, said, calls, approvals, last };
  }

  it("hires, verifies and pays without asking inside its limit", async () => {
    const r = await run("Calefont roto en Ñuñoa, hasta $60.000", open);
    assert.equal(r.outcome, "paid");
    assert.equal(r.approvals.length, 0);
    assert.deepEqual(r.calls, ["search_humans", "hire_human", "get_contract", "get_contract", "get_contract", "release_payment"]);
  });
  it("goes to the next person when someone declines", async () => {
    const r = await run("Calefont roto en Ñuñoa", open, { refuse: ["op-marisol"] });
    assert.equal(r.outcome, "paid");
    assert.notEqual(r.last!.operatorId, "op-marisol");
    assert.ok(r.said.includes("declined"));
  });
  it("gives up when everybody declines", async () => {
    assert.equal((await run("calefont", open, { refuse: ["op-marisol", "op-hector", "op-franco"] })).outcome, "nobody");
  });
  it("sends incomplete work back before paying", async () => {
    const r = await run("Calefont roto en Ñuñoa", open, { firstEvidenceFails: true });
    assert.equal(r.outcome, "paid");
    assert.ok(r.calls.indexOf("request_redo") < r.calls.indexOf("release_payment"));
  });
  it("asks above the limit and respects a no", async () => {
    const yes = await run("Fotógrafo en Vitacura", open);
    assert.equal(yes.approvals[0].reason, "limit");
    assert.equal(yes.outcome, "paid");
    const no = await run("Fotógrafo en Vitacura", open, { approve: () => false });
    assert.equal(no.outcome, "nobody");
    assert.ok(!no.calls.includes("hire_human"));
  });
  it("asks before going over the budget", async () => {
    const r = await run("Calefont en Ñuñoa, hasta $10.000", open);
    assert.deepEqual([r.approvals[0].reason, r.approvals[0].price], ["budget", 32000]);
  });
  it("obeys ask and block permissions", async () => {
    const ask = await run("calefont", { ...open, permissions: { search: "allow", hire: "ask", pay: "ask" } });
    assert.deepEqual(ask.approvals.map((a) => a.kind), ["hire", "pay"]);
    const pay = await run("calefont", { ...open, permissions: { ...open.permissions, pay: "block" } });
    assert.equal(pay.outcome, "held");
    assert.ok(!pay.calls.includes("release_payment"));
    assert.equal((await run("calefont", { ...open, permissions: { ...open.permissions, hire: "block" } })).outcome, "blocked");
    assert.deepEqual((await run("calefont", { ...open, permissions: { ...open.permissions, search: "block" } })).calls, []);
  });
  it("does not call anything when it does not understand", async () => {
    const r = await run("Escríbeme un poema", open);
    assert.deepEqual([r.outcome, r.calls.length], ["unmatched", 0]);
  });
});
