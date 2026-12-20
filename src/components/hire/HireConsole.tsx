"use client";

import { useEffect, useRef, useState } from "react";
import { Banknote, Check, Lock, MapPin, Play, RotateCcw, Star } from "lucide-react";
import { useLanguage } from "@/context/LanguageContext";
import type { Policy } from "@/lib/hire/agent";
import { operatorById } from "@/lib/hire/catalog";
import type { ContractStatus } from "@/lib/hire/types";
import AgentFeed from "./AgentFeed";
import CityMap from "./CityMap";
import ConnectorCard from "./ConnectorCard";
import ConnectPanel from "./ConnectPanel";
import EvidenceStrip from "./EvidenceStrip";
import OperatorAvatar from "./OperatorAvatar";
import OperatorPhone from "./OperatorPhone";
import { clp, fill } from "./format";
import { HIRE_EVENT } from "./launch";
import { useHire } from "./useHire";

const STEPS = ["search", "hire", "travel", "work", "verify", "pay"] as const;

const STEP_OF: Record<ContractStatus, number> = {
  offered: 1,
  declined: 1,
  accepted: 2,
  en_route: 2,
  on_site: 3,
  working: 3,
  delivered: 4,
  redo_requested: 4,
  released: 6,
};

const WITH_EVIDENCE = new Set<ContractStatus>(["working", "delivered", "redo_requested", "released"]);

export default function HireConsole() {
  const { language, t } = useLanguage();
  const h = t.hire;
  const { state, start, stop, decide, act, settle } = useHire();
  const [task, setTask] = useState("");
  const [policy, setPolicy] = useState<Policy>({ permissions: { search: "allow", hire: "allow", pay: "allow" }, limit: 70000 });
  const stage = useRef<HTMLDivElement>(null);

  const launch = (text: string) => {
    if (!text.trim()) return;
    setTask(text);
    void start(text, policy, language);
    stage.current?.scrollIntoView({ block: "start" });
  };

  // The skill cards launch their own example from elsewhere in the page.
  const launchExample = useRef((_: number) => {});
  launchExample.current = (index) => launch(h.composer.examples[index].task);
  useEffect(() => {
    const onLaunch = (e: Event) => launchExample.current((e as CustomEvent<number>).detail);
    window.addEventListener(HIRE_EVENT, onLaunch);
    return () => window.removeEventListener(HIRE_EVENT, onLaunch);
  }, []);

  const { contract, candidates, picked, declined, captured, searching, running, feed } = state;
  const touched = feed.length > 0;
  const step = contract ? (state.approval?.kind === "pay" || state.outcome === "held" ? 5 : STEP_OF[contract.status]) : picked ? 1 : touched ? 0 : -1;
  const operator = contract && operatorById(contract.operatorId)!;
  const eta = candidates.find((c) => c.operator_id === contract?.operatorId)?.eta_minutes ?? 0;
  const escrow = !contract ? "none" : contract.status === "released" ? "released" : contract.status === "declined" ? "refunded" : "held";
  const caption = state.approval ? h.approval.title : contract ? fill(h.map[contract.status], { name: operator!.name, eta }) : searching ? h.map.searching : candidates.length ? fill(h.map.comparing, { count: candidates.length }) : h.map.idle;

  return (
    <section id="contratar" className="py-24 relative z-10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="max-w-3xl mb-10">
          <span className="inline-block px-3 py-1 rounded-full bg-surface-card border border-secondary/20 text-xs font-mono text-secondary mb-4">{h.badge}</span>
          <h2 className="text-3xl sm:text-4xl md:text-5xl font-black leading-tight mb-4">
            <span className="text-text-primary">{h.title1} </span>
            <span className="text-secondary">{h.titleHighlight}</span>
          </h2>
          <p className="text-text-secondary text-lg leading-relaxed">{h.subtitle}</p>
        </div>

        <div className="grid lg:grid-cols-12 gap-5 mb-5">
          <form
            className="lg:col-span-7 flex flex-col rounded-2xl border border-secondary/20 bg-surface-card p-5"
            onSubmit={(e) => {
              e.preventDefault();
              launch(task);
            }}
          >
            <label htmlFor="hire-task" className="font-bold text-text-primary mb-3">{h.composer.label}</label>
            <textarea
              id="hire-task"
              value={task}
              maxLength={300}
              rows={3}
              onChange={(e) => setTask(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
                  e.preventDefault();
                  launch(task);
                }
              }}
              placeholder={h.composer.placeholder}
              className="w-full flex-1 resize-none rounded-xl border border-white/15 bg-surface p-4 text-base text-text-primary placeholder:text-text-muted focus:outline-none focus:border-secondary"
            />
            <div className="flex flex-wrap items-center gap-2 mt-4">
              <span className="text-sm text-text-secondary mr-1">{h.composer.examplesLabel}</span>
              {h.composer.examples.map((example) => (
                <button key={example.label} type="button" onClick={() => launch(example.task)} className="px-3 py-1.5 rounded-full border border-white/15 text-sm text-text-primary hover:border-secondary hover:text-secondary transition-colors">
                  {example.label}
                </button>
              ))}
            </div>
            <div className="flex flex-wrap gap-3 mt-5">
              <button type="submit" disabled={!task.trim()} className="flex items-center gap-2 px-6 py-3 rounded-xl bg-secondary text-surface font-bold text-sm hover:brightness-110 disabled:opacity-40">
                <Play className="w-4 h-4 fill-current" /> {h.composer.run}
              </button>
              {touched && (
                <button type="button" onClick={stop} className="flex items-center gap-2 px-5 py-3 rounded-xl border border-white/20 text-text-primary text-sm hover:bg-white/5">
                  <RotateCcw className="w-4 h-4" /> {running ? h.composer.stop : h.composer.again}
                </button>
              )}
            </div>
          </form>
          <div className="lg:col-span-5">
            <ConnectorCard policy={policy} disabled={running} onChange={setPolicy} />
          </div>
        </div>

        <div ref={stage} className="scroll-mt-20">
          <div className="flex flex-wrap items-center gap-x-6 gap-y-3 py-4">
            <ol className="flex flex-1 min-w-full sm:min-w-0 items-center gap-1.5 sm:gap-2">
              {STEPS.map((key, i) => {
                const done = i < step;
                const current = i === step && state.outcome === null;
                return (
                  <li key={key} aria-current={current ? "step" : undefined} className="flex-1">
                    <span className="block h-1 rounded-full bg-white/10 overflow-hidden">
                      <span className={`block h-full rounded-full transition-all duration-700 ${done ? "w-full bg-success" : i === step ? `w-1/2 bg-secondary ${current ? "animate-pulse" : ""}` : "w-0"}`} />
                    </span>
                    <span className={`mt-1.5 flex items-center gap-1 text-[10px] sm:text-sm ${done ? "text-success" : i === step ? "text-secondary font-bold" : "text-text-muted"}`}>
                      {done && <Check className="hidden sm:block w-3.5 h-3.5" strokeWidth={3} />}
                      {h.steps[key]}
                    </span>
                  </li>
                );
              })}
            </ol>
            <p
              key={escrow}
              className={`hire-in flex items-center gap-2 px-4 py-2 rounded-full border text-sm ${
                escrow === "held" ? "border-gold/60 text-gold" : escrow === "released" ? "border-success/60 text-success" : "border-white/15 text-text-secondary"
              }`}
            >
              {escrow === "released" ? <Banknote className="w-4 h-4" /> : <Lock className="w-4 h-4" />}
              {h.escrow[escrow]}
              {contract && <b className="tabular-nums">{clp(contract.price)}</b>}
            </p>
            {state.outcome === "held" && (
              <button onClick={settle} className="hire-in px-4 py-2 rounded-full bg-gold text-surface text-sm font-bold hover:brightness-110">
                {h.escrow.settle}
              </button>
            )}
          </div>

          <div className="grid lg:grid-cols-12 gap-5">
            <div className="order-2 lg:order-1 lg:col-span-4">
              <AgentFeed feed={feed} approval={state.approval} onDecide={decide} />
            </div>

            <div className="order-1 lg:order-2 lg:col-span-5 flex flex-col rounded-2xl border border-secondary/15 bg-surface-card/70 overflow-hidden">
              <CityMap searching={searching} candidates={candidates} declined={declined} comuna={state.comuna} picked={picked} contract={contract} placeLabel={h.map.you} ariaLabel={h.map.aria} />
              <p className={`min-h-11 flex items-center gap-2 px-4 py-2.5 border-y border-secondary/10 text-sm font-bold ${state.approval ? "text-gold" : "text-text-primary"}`} aria-live="polite">
                <MapPin className={`w-4 h-4 shrink-0 ${state.approval ? "" : "text-secondary"}`} />
                {caption}
              </p>
              <div className="p-4 lg:min-h-[180px]">
                {contract && WITH_EVIDENCE.has(contract.status) ? (
                  <EvidenceStrip contract={contract} captured={captured} />
                ) : (
                  <ul className="space-y-1">
                    {candidates.map((c, i) => {
                      const person = operatorById(c.operator_id)!;
                      const out = declined.includes(c.operator_id);
                      const chosen = picked === c.operator_id && !out;
                      return (
                        <li key={c.operator_id} style={{ animationDelay: `${i * 0.14}s` }} className={`hire-in flex items-center gap-3 px-2.5 py-2 rounded-xl border ${chosen ? "border-secondary bg-secondary/10" : "border-transparent"} ${out ? "opacity-40" : ""}`}>
                          <OperatorAvatar look={person.look} className="w-9 h-9" />
                          <span className="min-w-0 flex-1">
                            <span className={`block text-sm font-bold text-text-primary ${out ? "line-through" : ""}`}>{c.name}</span>
                            <span className="block text-xs text-text-secondary truncate">{person.credential[language]}</span>
                          </span>
                          <span className="text-right text-xs text-text-secondary tabular-nums">
                            <span className="flex items-center justify-end gap-1 text-gold"><Star className="w-3 h-3 fill-current" />{c.rating.toFixed(1)}</span>
                            {c.eta_minutes} {h.map.min}
                          </span>
                          <b className={`w-[72px] text-right text-sm tabular-nums ${c.within_budget ? "text-text-primary" : "text-accent-light"}`}>{clp(c.rate_clp)}</b>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>
            </div>

            <div className="order-3 lg:col-span-3">
              <OperatorPhone contract={contract} captured={captured} onAct={act} />
              <p className="mt-3 text-center text-xs leading-snug text-text-secondary"><b className="text-text-primary">{h.phone.title}.</b> {h.phone.hint}</p>
            </div>
          </div>
        </div>

        <div className="mt-12">
          <ConnectPanel policy={policy} />
          <p className="mt-4 text-sm text-text-muted">{h.disclaimer}</p>
        </div>
      </div>
    </section>
  );
}
