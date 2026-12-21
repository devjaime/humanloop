"use client";

import { BellRing, MapPin, Moon, Navigation, Star } from "lucide-react";
import { useLanguage } from "@/context/LanguageContext";
import { comunaById, operatorById } from "@/lib/hire/catalog";
import type { Contract, OperatorAction } from "@/lib/hire/types";
import EvidenceStrip from "./EvidenceStrip";
import OperatorAvatar from "./OperatorAvatar";
import { clp, fill } from "./format";
import { TIMING } from "./useHire";

interface Props {
  contract: Contract | null;
  captured: number;
  onAct: (action: OperatorAction) => void;
}

function Countdown({ ms }: { ms: number }) {
  return (
    <span className="block h-1 rounded-full bg-white/10 overflow-hidden" aria-hidden="true">
      <span className="hire-countdown block h-full bg-secondary" style={{ animationDuration: `${ms}ms` }} />
    </span>
  );
}

export default function OperatorPhone({ contract, captured, onAct }: Props) {
  const { language, t } = useLanguage();
  const p = t.hire.phone;
  const operator = contract && operatorById(contract.operatorId)!;
  const comuna = contract ? comunaById(contract.comuna)!.name : "";
  const status = contract?.status;
  const ready = status === "working" && captured >= 3;
  const failed = contract?.evidence.find((e) => !e.passed);

  return (
    <div className={`mx-auto w-full max-w-[300px] rounded-[2.2rem] border-4 border-[#2b2f5e] bg-[#0c0c20] p-2 shadow-2xl ${status === "offered" ? "hire-ring" : ""}`}>
      <div className="relative flex flex-col h-[500px] rounded-[1.7rem] overflow-hidden bg-gradient-to-b from-[#191c48] to-[#0d0d24]">
        <span className="absolute top-2 left-1/2 -translate-x-1/2 w-16 h-4 rounded-full bg-black/70" aria-hidden="true" />

        {!contract || !operator ? (
          <div className="m-auto text-center text-text-muted px-6">
            <Moon className="w-7 h-7 mx-auto mb-3" />
            <p className="text-sm">{p.idle}</p>
          </div>
        ) : (
          <div className="flex flex-col h-full px-4 pt-9 pb-4" aria-live="polite">
            <div className="flex items-center gap-3 pb-4">
              <OperatorAvatar look={operator.look} className="w-11 h-11" />
              <div className="min-w-0">
                <p className="text-sm font-bold text-text-primary">{operator.name}</p>
                <p className="text-xs text-text-secondary truncate">{operator.credential[language]}</p>
              </div>
            </div>

            <div key={status} className="hire-in flex flex-col flex-1 min-h-0">
              {status === "offered" && (
                <>
                  <p className="flex items-center gap-2 text-xs font-bold text-secondary mb-3">
                    <BellRing className="w-4 h-4" /> {p.offer}
                  </p>
                  <p className="text-3xl font-black text-text-primary tabular-nums mb-3">{clp(contract.price)}</p>
                  <p className="text-sm text-text-primary leading-snug mb-3 overflow-y-auto hire-scroll">{contract.task}</p>
                  <p className="flex items-center gap-1.5 text-xs text-text-secondary">
                    <MapPin className="w-3.5 h-3.5" /> {comuna}
                  </p>
                  <div className="mt-auto space-y-3">
                    <Countdown ms={TIMING.ring} />
                    <div className="grid grid-cols-2 gap-2">
                      <button onClick={() => onAct({ type: "decline" })} className="py-3 rounded-xl border border-white/20 text-sm font-bold text-text-primary hover:bg-white/10">
                        {p.decline}
                      </button>
                      <button onClick={() => onAct({ type: "accept" })} className="py-3 rounded-xl bg-success text-surface text-sm font-bold hover:brightness-110">
                        {p.accept}
                      </button>
                    </div>
                  </div>
                </>
              )}

              {(status === "accepted" || status === "en_route" || status === "on_site") && (
                <div className="m-auto text-center">
                  <span className="flex items-center justify-center w-20 h-20 mx-auto mb-5 rounded-full bg-secondary/15 text-secondary">
                    {status === "on_site" ? <MapPin className="w-9 h-9" /> : <Navigation className="w-9 h-9" />}
                  </span>
                  <p className="text-base font-bold text-text-primary">{fill(p[status], { comuna })}</p>
                  {status === "en_route" && <div className="mt-5 w-44 mx-auto"><Countdown ms={TIMING.travel} /></div>}
                </div>
              )}

              {(status === "working" || status === "delivered" || status === "redo_requested") && (
                <>
                  <p className="text-sm font-bold text-text-primary mb-3">{status === "working" ? p.working : status === "delivered" ? p.delivered : p.redo}</p>
                  {status === "redo_requested" && failed && <p className="text-sm text-accent-light mb-3">{failed.label[language]}</p>}
                  <EvidenceStrip contract={contract} captured={captured} compact />
                  {ready && (
                    <div className="hire-in mt-auto space-y-2.5">
                      <Countdown ms={TIMING.submit} />
                      <button onClick={() => onAct({ type: "submit", complete: true })} className="w-full py-3 rounded-xl bg-secondary text-surface text-sm font-bold hover:brightness-110">
                        {p.submit}
                      </button>
                      <button onClick={() => onAct({ type: "submit", complete: false })} className="w-full py-2.5 rounded-xl border border-white/20 text-sm text-text-primary hover:bg-white/10">
                        {p.submitBad}
                      </button>
                    </div>
                  )}
                </>
              )}

              {status === "declined" && <p className="m-auto text-center text-sm text-text-secondary">{p.declined}</p>}

              {status === "released" && (
                <div className="m-auto text-center">
                  <p className="text-sm text-text-secondary mb-1">{p.paid}</p>
                  <p className="hire-pop text-4xl font-black text-success tabular-nums">+{clp(contract.price)}</p>
                  <p className="flex justify-center gap-1 mt-5 text-gold" aria-hidden="true">
                    {[0, 1, 2, 3, 4].map((i) => (
                      <Star key={i} className="hire-pop w-5 h-5 fill-current" style={{ animationDelay: `${0.3 + i * 0.12}s` }} />
                    ))}
                  </p>
                  <p className="text-xs text-text-secondary mt-2">{p.stars}</p>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
