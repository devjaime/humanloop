"use client";

import { useEffect, useRef } from "react";
import { Bot, ChevronRight, LoaderCircle, Wrench } from "lucide-react";
import { useLanguage } from "@/context/LanguageContext";
import type { ApprovalRequest } from "@/lib/hire/agent";
import { operatorById } from "@/lib/hire/catalog";
import { fill } from "./format";
import type { FeedEntry } from "./useHire";

interface Props {
  feed: FeedEntry[];
  approval: ApprovalRequest | null;
  onDecide: (ok: boolean) => void;
}

const Json = ({ label, value }: { label: string; value: unknown }) => (
  <div>
    <p className="text-[11px] text-text-muted mb-1">{label}</p>
    <pre tabIndex={0} className="hire-scroll max-h-52 overflow-auto rounded-lg bg-black/40 p-2.5 text-[11px] leading-relaxed font-mono text-text-secondary">{JSON.stringify(value, null, 2)}</pre>
  </div>
);

export default function AgentFeed({ feed, approval, onDecide }: Props) {
  const { t } = useLanguage();
  const f = t.hire.feed;
  const box = useRef<HTMLDivElement>(null);

  // Scrolls the list itself: scrollIntoView would move the whole page.
  useEffect(() => {
    box.current?.scrollTo({ top: box.current.scrollHeight, behavior: "smooth" });
  }, [feed.length, approval]);

  return (
    <div className="flex flex-col h-[560px] rounded-2xl border border-secondary/15 bg-surface-card/70 overflow-hidden">
      <p className="flex items-center gap-2 px-4 py-3 border-b border-secondary/10 text-sm font-bold text-text-primary">
        <Bot className="w-4 h-4 text-electric-light" /> {f.title}
      </p>

      <div ref={box} role="log" aria-label={f.title} className="hire-scroll flex-1 overflow-y-auto px-4 py-4 space-y-3">
        {feed.length === 0 && <p className="text-sm text-text-muted">{f.idle}</p>}
        {feed.map((e) =>
          e.type === "say" ? (
            <p key={e.id} className="hire-in text-sm leading-relaxed text-text-primary">{fill(f.say[e.key], e.vars)}</p>
          ) : (
            <details key={e.id} className="hire-in group rounded-xl border border-electric/30 bg-electric/10">
              <summary className="flex items-center gap-2 px-3 py-2.5 cursor-pointer list-none [&::-webkit-details-marker]:hidden">
                {e.response ? <Wrench className={`w-3.5 h-3.5 ${e.failed ? "text-accent" : "text-success"}`} /> : <LoaderCircle className="w-3.5 h-3.5 text-secondary animate-spin" />}
                <code className="text-xs font-mono text-electric-light">{e.tool}</code>
                {!e.response && <span className="text-xs text-text-muted">{f.running}</span>}
                <ChevronRight className="w-3.5 h-3.5 ml-auto text-text-muted transition-transform group-open:rotate-90" />
              </summary>
              <div className="px-3 pb-3 space-y-2.5">
                <Json label={f.request} value={e.request} />
                {e.response !== undefined && <Json label={f.response} value={e.response} />}
              </div>
            </details>
          ),
        )}
      </div>

      {approval && (
        <div role="alertdialog" aria-labelledby="hire-approval" className="hire-in m-3 p-4 rounded-xl border border-gold/60 bg-gold/10">
          <p className="text-xs font-bold text-gold mb-1">{t.hire.approval.title}</p>
          <p id="hire-approval" className="text-sm font-bold text-text-primary mb-3">
            {fill(t.hire.approval[approval.kind], { price: approval.price, name: operatorById(approval.operatorId)!.name })}
          </p>
          <div className="grid grid-cols-2 gap-2">
            <button onClick={() => onDecide(false)} className="py-2.5 rounded-lg border border-white/20 text-sm font-bold text-text-primary hover:bg-white/10">{t.hire.approval.no}</button>
            <button onClick={() => onDecide(true)} className="py-2.5 rounded-lg bg-gold text-surface text-sm font-bold hover:brightness-110">{t.hire.approval.yes}</button>
          </div>
        </div>
      )}
      <p className="px-4 py-2.5 border-t border-secondary/10 text-[11px] leading-snug text-text-muted">{f.demoNote}</p>
    </div>
  );
}
