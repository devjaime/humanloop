"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { runAgent } from "@/lib/hire/agent";
import type { ApprovalRequest, CandidateView, Outcome, Policy, SayKey } from "@/lib/hire/agent";
import { MemoryBackend, matchComuna } from "@/lib/hire/engine";
import { handleRpc } from "@/lib/hire/mcp";
import type { ToolName, ToolResult } from "@/lib/hire/mcp";
import { HireError } from "@/lib/hire/types";
import type { Contract, Locale, OperatorAction } from "@/lib/hire/types";

/** How long the person takes for each step, in ms. */
export const TIMING = { ring: 10_000, leave: 1_300, travel: 7_000, checkIn: 1_600, capture: 1_500, submit: 9_000, redo: 2_800 };
const CALL_DELAY = 550;

export type FeedEntry =
  | { id: number; type: "say"; key: SayKey; vars?: Record<string, string | number> }
  | { id: number; type: "call"; tool: ToolName; request: unknown; response?: unknown; failed?: boolean };

interface RunState {
  running: boolean;
  searching: boolean;
  feed: FeedEntry[];
  candidates: CandidateView[];
  declined: string[];
  comuna: string | null;
  picked: string | null;
  contract: Contract | null;
  /** Evidence items the person has recorded so far. */
  captured: number;
  approval: ApprovalRequest | null;
  outcome: Outcome | null;
}

const IDLE: RunState = {
  running: false,
  searching: false,
  feed: [],
  candidates: [],
  declined: [],
  comuna: null,
  picked: null,
  contract: null,
  captured: 0,
  approval: null,
  outcome: null,
};

class Stopped extends Error {}

export function useHire() {
  const [state, setState] = useState<RunState>(IDLE);
  const run = useRef({ id: 0, backend: new MemoryBackend(), decide: null as ((ok: boolean) => void) | null });
  const timers = useRef(new Set<ReturnType<typeof setTimeout>>());

  const patch = useCallback((change: Partial<RunState> | ((s: RunState) => Partial<RunState>)) => {
    setState((s) => ({ ...s, ...(typeof change === "function" ? change(s) : change) }));
  }, []);

  const later = useCallback((ms: number, fn: () => void) => {
    const timer = setTimeout(() => {
      timers.current.delete(timer);
      fn();
    }, ms);
    timers.current.add(timer);
  }, []);

  const clearTimers = useCallback(() => {
    timers.current.forEach(clearTimeout);
    timers.current.clear();
  }, []);

  const contractId = useRef<string | null>(null);

  /** A person's action. Late clicks on a step that already passed are ignored. */
  const act = useCallback((action: OperatorAction) => {
    if (!contractId.current) return;
    try {
      run.current.backend.act(contractId.current, action);
    } catch (error) {
      if (!(error instanceof HireError)) throw error;
    }
  }, []);

  /** Moves the person forward by themselves when the visitor does not answer. */
  const onContract = useCallback(
    (contract: Contract) => {
      clearTimers();
      contractId.current = contract.id;
      patch((s) => ({
        contract,
        captured: contract.status === "working" ? 0 : s.captured,
        declined: contract.status === "declined" ? [...s.declined, contract.operatorId] : s.declined,
      }));
      switch (contract.status) {
        case "offered":
          return later(TIMING.ring, () => act({ type: "accept" }));
        case "accepted":
          return later(TIMING.leave, () => act({ type: "depart" }));
        case "en_route":
          return later(TIMING.travel, () => act({ type: "arrive" }));
        case "on_site":
          return later(TIMING.checkIn, () => act({ type: "start" }));
        case "working":
          for (let i = 1; i <= 3; i++) later(TIMING.capture * i, () => patch({ captured: i }));
          return later(TIMING.capture * 3 + TIMING.submit, () => act({ type: "submit", complete: true }));
        case "redo_requested":
          return later(TIMING.redo, () => act({ type: "submit", complete: true }));
      }
    },
    [act, clearTimers, later, patch],
  );

  const stop = useCallback(() => {
    run.current.id++;
    run.current.decide = null;
    contractId.current = null;
    clearTimers();
    setState(IDLE);
  }, [clearTimers]);

  useEffect(
    () => () => {
      run.current.id++;
      clearTimers();
    },
    [clearTimers],
  );

  const start = useCallback(
    async (task: string, policy: Policy, locale: Locale) => {
      stop();
      const id = run.current.id;
      const backend = (run.current.backend = new MemoryBackend());
      backend.subscribe(onContract);
      setState({ ...IDLE, running: true });

      let entry = 0;
      let rpcId = 0;
      const check = () => {
        if (run.current.id !== id) throw new Stopped();
      };
      const pause = async (ms: number) => {
        await new Promise((r) => setTimeout(r, ms));
        check();
      };

      try {
        const outcome = await runAgent({
          task,
          locale,
          policy,
          pause,
          say(key, vars) {
            check();
            patch((s) => ({ feed: [...s.feed, { id: entry++, type: "say", key, vars }] }));
          },
          async call(tool, args, grant) {
            const key = entry++;
            const request = { jsonrpc: "2.0", id: ++rpcId, method: "tools/call", params: { name: tool, arguments: args } };
            patch((s) => ({
              searching: tool === "search_humans",
              comuna: tool === "search_humans" ? (matchComuna(String(args.comuna))?.id ?? null) : s.comuna,
              feed: [...s.feed, { id: key, type: "call", tool, request }],
            }));
            await pause(tool === "search_humans" ? CALL_DELAY * 3 : CALL_DELAY);
            const response = handleRpc(request, { backend, grant, locale })!;
            const result = response.result as ToolResult;
            patch((s) => ({
              searching: false,
              feed: s.feed.map((e) => (e.id === key && e.type === "call" ? { ...e, response: { ...response, result: result.structuredContent }, failed: result.isError } : e)),
            }));
            return result;
          },
          async approve(request) {
            const ok = await new Promise<boolean>((resolve) => {
              run.current.decide = resolve;
              patch({ approval: request });
            });
            check();
            patch({ approval: null });
            return ok;
          },
          async waitFor(contractId, statuses) {
            if (!statuses.includes(backend.get(contractId).status)) {
              await new Promise<void>((resolve) => {
                const off = backend.subscribe((c) => {
                  if (c.id !== contractId || !statuses.includes(c.status)) return;
                  off();
                  resolve();
                });
              });
            }
            check();
          },
          onCandidates: (candidates) => patch({ candidates }),
          onPick: (candidate) => patch({ picked: candidate.operator_id }),
        });
        patch({ running: false, outcome });
      } catch (error) {
        if (!(error instanceof Stopped)) {
          patch({ running: false });
          throw error;
        }
      }
    },
    [onContract, patch, stop],
  );

  const decide = useCallback((ok: boolean) => {
    run.current.decide?.(ok);
    run.current.decide = null;
  }, []);

  /** The visitor pays by hand when the agent may not, or was told not to. */
  const settle = useCallback(() => {
    if (!contractId.current) return;
    run.current.backend.release(contractId.current, 5);
    patch({ outcome: "paid" });
  }, [patch]);

  return { state, start, stop, decide, act, settle };
}
