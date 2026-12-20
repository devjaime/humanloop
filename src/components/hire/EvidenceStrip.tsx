"use client";

import { Camera, Check, FileText, Gauge, PenLine, X } from "lucide-react";
import { useLanguage } from "@/context/LanguageContext";
import { operatorById, serviceById } from "@/lib/hire/catalog";
import type { Contract, EvidenceKind } from "@/lib/hire/types";

const ICONS: Record<EvidenceKind, typeof Camera> = { photo: Camera, document: FileText, measure: Gauge, signature: PenLine };

interface Props {
  contract: Contract;
  captured: number;
  /** The agent already compared the evidence with what it asked for. */
  compact?: boolean;
}

export default function EvidenceStrip({ contract, captured, compact }: Props) {
  const { language, t } = useLanguage();
  const specs = serviceById(operatorById(contract.operatorId)!.service).evidence;
  const reviewed = contract.evidence.length > 0;

  return (
    <ul className={compact ? "space-y-2" : "grid grid-cols-3 gap-3"}>
      {specs.map((spec, i) => {
        const Icon = ICONS[spec.kind];
        const item = contract.evidence[i];
        const state = reviewed && item ? (item.passed ? "passed" : "failed") : i < captured ? "captured" : "pending";
        const tone = {
          pending: "border-dashed border-text-muted/40 text-text-muted",
          captured: "border-secondary/50 text-secondary",
          passed: "border-success/60 text-success",
          failed: "border-accent text-accent-light",
        }[state];
        const badge = (state === "passed" || state === "failed") && (
          <span className={`flex items-center justify-center w-5 h-5 rounded-full text-surface ${state === "passed" ? "bg-success" : "bg-accent"}`}>
            {state === "passed" ? <Check className="w-3.5 h-3.5" strokeWidth={3} /> : <X className="w-3.5 h-3.5" strokeWidth={3} />}
          </span>
        );
        return (
          <li
            key={i}
            className={`relative overflow-hidden rounded-xl border bg-surface/60 transition-colors duration-300 ${tone} ${compact ? "flex items-center gap-2.5 px-3 py-2" : "p-3"}`}
            style={reviewed ? { transitionDelay: `${i * 450}ms` } : undefined}
          >
            {state === "captured" && <span key={`flash-${i}`} className="hire-flash absolute inset-0 bg-white pointer-events-none" />}
            <Icon className={`shrink-0 ${compact ? "w-4 h-4" : "w-5 h-5 mb-2"} ${state === "failed" ? "blur-[1.5px]" : ""}`} />
            <span className={`block text-xs leading-snug ${compact ? "flex-1" : ""} ${state === "pending" ? "text-text-muted" : "text-text-primary"}`}>{spec.label[language]}</span>
            {compact ? badge : (
              <span className="mt-2 flex items-center gap-1.5 text-[11px]">
                {badge}
                {t.hire.evidence[state]}
              </span>
            )}
          </li>
        );
      })}
    </ul>
  );
}
