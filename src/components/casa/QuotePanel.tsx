"use client";

import { useState } from "react";
import { Check, Copy, Mail, MessageCircle } from "lucide-react";
import type { content } from "@/content/en";
import { ROOM_ORDER, formatCLP, type HomeConfig, type Quote } from "./catalog";

type SH = typeof content.smartHome;

interface Props {
  t: SH;
  quote: Quote;
  config: HomeConfig;
  withInstall: boolean;
  onInstallChange: (value: boolean) => void;
}

// Business WhatsApp that receives quotes; NEXT_PUBLIC_QUOTE_WHATSAPP overrides it per environment.
const DEFAULT_WHATSAPP = "56949288019";
const WHATSAPP_NUMBER = (process.env.NEXT_PUBLIC_QUOTE_WHATSAPP || DEFAULT_WHATSAPP).replace(/\D/g, "");
const QUOTE_EMAIL = process.env.NEXT_PUBLIC_QUOTE_EMAIL ?? "";

export function buildQuoteMessage(t: SH, quote: Quote, config: HomeConfig, withInstall: boolean, name: string, area: string): string {
  const q = t.quote;
  const lines: string[] = [`*${q.messageTitle}*`];
  if (name.trim()) lines.push(`${q.messageFrom}: ${name.trim()}`);
  if (area.trim()) lines.push(`${q.messageArea}: ${area.trim()}`);
  lines.push("", `${q.products}:`);
  for (const l of quote.lines) {
    lines.push(`• ${l.qty} × ${t.products[l.product.id].name} — ${formatCLP(l.subtotal)}`);
  }
  const rooms = ROOM_ORDER.map((r) => [r, Object.values(config[r]).reduce((a, b) => a + (b ?? 0), 0)] as const)
    .filter(([, n]) => n > 0)
    .map(([r, n]) => `${t.rooms[r]} (${n})`)
    .join(", ");
  if (rooms) lines.push("", `${q.messageRoom}: ${rooms}`);
  lines.push(`${q.messageInstall}: ${withInstall ? formatCLP(quote.install) : q.no}`);
  lines.push("", `*${q.messageTotal}: ${formatCLP(quote.total)}*`, "", t.refNote, q.messageFooter);
  return lines.join("\n");
}

export default function QuotePanel({ t, quote, config, withInstall, onInstallChange }: Props) {
  const q = t.quote;
  const [name, setName] = useState("");
  const [area, setArea] = useState("");
  const [copied, setCopied] = useState(false);
  const empty = quote.lines.length === 0;

  const message = () => buildQuoteMessage(t, quote, config, withInstall, name, area);
  const whatsappHref = () => `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(message())}`;
  const mailHref = () =>
    `mailto:${QUOTE_EMAIL}?subject=${encodeURIComponent(q.messageTitle)}&body=${encodeURIComponent(message().replace(/\*/g, ""))}`;

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(message().replace(/\*/g, ""));
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div id="cotizacion" className="rounded-2xl border border-accent/25 bg-gradient-to-b from-surface-card/80 to-surface/80 p-5 scroll-mt-24">
      <div className="flex items-baseline justify-between mb-1">
        <h3 className="text-lg font-bold text-text-primary">{q.title}</h3>
        <span className="text-xs font-mono text-text-muted">
          {quote.devices} {t.sim.devices}
        </span>
      </div>
      <p className="text-xs text-text-muted mb-4">{q.subtitle}</p>

      {empty ? (
        <p className="text-sm text-text-secondary py-6 text-center border border-dashed border-white/10 rounded-xl">{q.empty}</p>
      ) : (
        <ul className="space-y-1.5 max-h-64 overflow-y-auto pr-1 mb-4">
          {quote.lines.map((l) => (
            <li key={l.product.id} className="flex items-start justify-between gap-3 text-xs">
              <span className="text-text-secondary">
                <span className="font-mono text-secondary">{l.qty}×</span> {t.products[l.product.id].name}
                {l.auto && <span className="block text-[10px] text-gold">{q.autoHub}</span>}
              </span>
              <span className="font-mono text-text-primary whitespace-nowrap">{formatCLP(l.subtotal)}</span>
            </li>
          ))}
        </ul>
      )}

      <label className="flex items-start gap-3 rounded-xl border border-white/10 bg-surface/50 p-3 mb-4 cursor-pointer">
        <input
          type="checkbox"
          checked={withInstall}
          onChange={(e) => onInstallChange(e.target.checked)}
          className="mt-0.5 accent-[#00d4ff]"
        />
        <span className="flex-1">
          <span className="flex justify-between text-xs text-text-primary">
            {q.install}
            <span className="font-mono">{formatCLP(quote.install)}</span>
          </span>
          <span className="block text-[11px] text-text-muted">{q.installNote}</span>
        </span>
      </label>

      <div className="flex items-baseline justify-between border-t border-white/10 pt-3 mb-4">
        <span className="text-sm text-text-secondary">{q.total}</span>
        <span className="text-2xl font-black text-text-primary font-mono">{formatCLP(quote.total)}</span>
      </div>

      <div className="grid grid-cols-2 gap-2 mb-3">
        <label className="text-[11px] text-text-muted">
          {q.name}
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder={q.namePlaceholder}
            maxLength={60}
            className="mt-1 w-full rounded-lg bg-surface border border-white/10 px-2.5 py-1.5 text-xs text-text-primary placeholder:text-text-muted/60 focus:outline-none focus:border-secondary/50"
          />
        </label>
        <label className="text-[11px] text-text-muted">
          {q.area}
          <input
            value={area}
            onChange={(e) => setArea(e.target.value)}
            placeholder={q.areaPlaceholder}
            maxLength={60}
            className="mt-1 w-full rounded-lg bg-surface border border-white/10 px-2.5 py-1.5 text-xs text-text-primary placeholder:text-text-muted/60 focus:outline-none focus:border-secondary/50"
          />
        </label>
      </div>

      <a
        href={empty ? undefined : whatsappHref()}
        target="_blank"
        rel="noopener noreferrer"
        aria-disabled={empty}
        className={`flex items-center justify-center gap-2 w-full rounded-xl py-3 text-sm font-bold transition-all ${
          empty
            ? "bg-white/5 text-text-muted pointer-events-none"
            : "bg-[#25D366] text-[#052e16] hover:brightness-110 shadow-lg shadow-[#25D366]/20"
        }`}
      >
        <MessageCircle className="w-4 h-4" />
        {q.whatsapp}
      </a>
      <div className="grid grid-cols-2 gap-2 mt-2">
        <button
          onClick={copy}
          disabled={empty}
          className="flex items-center justify-center gap-1.5 rounded-xl border border-white/10 py-2 text-xs text-text-secondary hover:text-text-primary hover:border-secondary/40 disabled:opacity-40"
        >
          {copied ? <Check className="w-3.5 h-3.5 text-success" /> : <Copy className="w-3.5 h-3.5" />}
          {copied ? q.copied : q.copy}
        </button>
        <a
          href={empty ? undefined : mailHref()}
          aria-disabled={empty}
          className={`flex items-center justify-center gap-1.5 rounded-xl border border-white/10 py-2 text-xs text-text-secondary hover:text-text-primary hover:border-secondary/40 ${
            empty ? "opacity-40 pointer-events-none" : ""
          }`}
        >
          <Mail className="w-3.5 h-3.5" />
          {q.email}
        </a>
      </div>
      <p className="text-[10px] text-text-muted mt-3 leading-relaxed">{t.refNote}</p>
    </div>
  );
}
