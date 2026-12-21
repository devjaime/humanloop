"use client";

import { Plug } from "lucide-react";
import { useLanguage } from "@/context/LanguageContext";
import type { Permission, Policy } from "@/lib/hire/agent";
import { SCOPES } from "@/lib/hire/types";
import type { Scope } from "@/lib/hire/types";
import { clp } from "./format";

// Searching commits nothing, so there is nothing to ask about.
const OPTIONS: Record<Scope, Permission[]> = {
  search: ["allow", "block"],
  hire: ["allow", "ask", "block"],
  pay: ["allow", "ask", "block"],
};

const TONE: Record<Permission, string> = {
  allow: "peer-checked:bg-success peer-checked:text-surface",
  ask: "peer-checked:bg-gold peer-checked:text-surface",
  block: "peer-checked:bg-text-muted peer-checked:text-white",
};

interface Props {
  policy: Policy;
  disabled: boolean;
  onChange: (policy: Policy) => void;
}

export default function ConnectorCard({ policy, disabled, onChange }: Props) {
  const { t } = useLanguage();
  const c = t.hire.connector;

  return (
    <fieldset disabled={disabled} className="rounded-2xl border border-electric/30 bg-surface-card p-5 disabled:opacity-60 transition-opacity">
      <legend className="sr-only">{c.title}</legend>
      <div className="flex items-center gap-3 mb-1.5">
        <span className="flex items-center justify-center w-8 h-8 rounded-lg bg-gradient-to-br from-secondary to-electric"><Plug className="w-4 h-4 text-white" /></span>
        <p className="font-bold text-text-primary">{c.title}</p>
        <span className="ml-auto flex items-center gap-1.5 text-xs text-success"><span className="w-1.5 h-1.5 rounded-full bg-success" />{c.connected}</span>
      </div>
      <p className="text-sm text-text-secondary mb-4">{c.lead}</p>

      <div className="space-y-2.5">
        {SCOPES.map((scope) => (
          <div key={scope} role="radiogroup" aria-label={c.scopes[scope]} className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1.5">
            <span className="text-sm text-text-primary">{c.scopes[scope]}</span>
            <span className="inline-flex rounded-lg bg-surface p-0.5">
              {OPTIONS[scope].map((permission) => (
                <label key={permission} className="cursor-pointer">
                  <input
                    type="radio"
                    name={`hire-${scope}`}
                    className="peer sr-only"
                    checked={policy.permissions[scope] === permission}
                    onChange={() => onChange({ ...policy, permissions: { ...policy.permissions, [scope]: permission } })}
                  />
                  <span className={`block px-2.5 py-1 rounded-md text-xs font-medium text-text-secondary transition-colors peer-focus-visible:outline-2 peer-focus-visible:outline-secondary ${TONE[permission]}`}>{c.permissions[permission]}</span>
                </label>
              ))}
            </span>
          </div>
        ))}
      </div>

      <label className="block mt-4 pt-4 border-t border-white/10">
        <span className="flex justify-between gap-3 text-sm text-text-primary mb-2">
          {c.limit} <b className="tabular-nums text-secondary">{clp(policy.limit)}</b>
        </span>
        <input type="range" min={10000} max={150000} step={5000} value={policy.limit} onChange={(e) => onChange({ ...policy, limit: Number(e.target.value) })} className="w-full accent-secondary" aria-valuetext={clp(policy.limit)} />
      </label>
    </fieldset>
  );
}
