"use client";

import { useEffect, useState } from "react";
import { Check, Copy, KeyRound, Zap } from "lucide-react";
import { useLanguage } from "@/context/LanguageContext";
import { grantOf } from "@/lib/hire/agent";
import type { Policy } from "@/lib/hire/agent";
import type { Grant } from "@/lib/hire/types";
import { fill } from "./format";

type Tab = "connector" | "code" | "token";
type Test = { state: "idle" | "busy" | "error" } | { state: "ok"; ms: number; tools: string[] };

function CodeBox({ code }: { code: string }) {
  const { t } = useLanguage();
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard blocked: the text stays selectable.
    }
  };
  return (
    <div className="relative">
      <pre tabIndex={0} className="hire-scroll overflow-x-auto rounded-xl border border-white/10 bg-black/40 p-4 pr-28 text-xs leading-relaxed font-mono text-text-primary">{code}</pre>
      <button onClick={copy} className="absolute top-2.5 right-2.5 flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-surface-card border border-white/15 text-xs text-text-primary hover:border-secondary">
        {copied ? <Check className="w-3.5 h-3.5 text-success" /> : <Copy className="w-3.5 h-3.5" />}
        {copied ? t.hire.connect.copied : t.hire.connect.copy}
      </button>
    </div>
  );
}

export default function ConnectPanel({ policy }: { policy: Policy }) {
  const { language, t } = useLanguage();
  const c = t.hire.connect;
  const [tab, setTab] = useState<Tab>("connector");
  const [origin, setOrigin] = useState("https://humanloop.cl");
  const [token, setToken] = useState<{ value: string; grant: Grant } | null>(null);
  const [minting, setMinting] = useState<"idle" | "busy" | "error">("idle");
  const [test, setTest] = useState<Test>({ state: "idle" });

  useEffect(() => setOrigin(window.location.origin), []);

  const url = `${origin}/api/mcp${language === "es" ? "?lang=es" : ""}`;
  const grant = grantOf(policy);

  const mint = async () => {
    setMinting("busy");
    try {
      const res = await fetch("/api/mcp/token", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(grant) });
      if (!res.ok) throw new Error(String(res.status));
      setToken({ value: (await res.json()).token, grant });
      setMinting("idle");
      setTest({ state: "idle" });
    } catch {
      setMinting("error");
    }
  };

  const runTest = async () => {
    setTest({ state: "busy" });
    const began = performance.now();
    try {
      const res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json, text/event-stream", ...(token && tab !== "connector" && { Authorization: `Bearer ${token.value}` }) },
        body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "tools/list" }),
      });
      const { result } = await res.json();
      setTest({ state: "ok", ms: Math.round(performance.now() - began), tools: result.tools.map((x: { name: string }) => x.name) });
    } catch {
      setTest({ state: "error" });
    }
  };

  const auth = token ? ` \\\n  --header "Authorization: Bearer ${token.value}"` : "";
  const code = {
    connector: url,
    code: `claude mcp add --transport http humanloop "${url}"${auth}`,
    token: `curl -X POST "${url}" \\
  -H "Content-Type: application/json" \\
  -H "Authorization: Bearer ${token?.value ?? "hl_test_..."}" \\
  -d '{"jsonrpc":"2.0","id":1,"method":"tools/call","params":{"name":"search_humans","arguments":{"task":"${language === "es" ? "Gotea el calefont" : "Leaking water heater"}","comuna":"Ñuñoa"}}}'`,
  }[tab];

  return (
    <div className="rounded-2xl border border-secondary/20 bg-primary p-5 sm:p-8">
      <h3 className="text-2xl font-black text-text-primary mb-2">{c.title}</h3>
      <p className="text-text-secondary max-w-2xl mb-6">{c.lead}</p>

      <div role="tablist" aria-label={c.title} className="flex flex-wrap gap-2 mb-5">
        {(["connector", "code", "token"] as const).map((key) => (
          <button
            key={key}
            role="tab"
            aria-selected={tab === key}
            onClick={() => {
              setTab(key);
              setTest({ state: "idle" });
            }}
            className={`px-4 py-2 rounded-lg text-sm transition-colors ${tab === key ? "bg-secondary text-surface font-bold" : "text-text-secondary border border-white/15 hover:text-text-primary"}`}
          >
            {c.tabs[key]}
          </button>
        ))}
      </div>

      <div role="tabpanel" className="space-y-4">
        {tab === "connector" ? (
          <ol className="list-decimal pl-5 space-y-1 text-sm text-text-primary">
            {c.connectorSteps.map((step) => <li key={step}>{step}</li>)}
          </ol>
        ) : (
          <p className="text-sm text-text-primary">{tab === "code" ? c.codeLead : c.tokenLead}</p>
        )}
        <CodeBox code={code} />
        {tab === "connector" && <p className="text-sm text-text-secondary">{c.connectorNote}</p>}

        <div className="flex flex-wrap gap-3">
          {tab !== "connector" && (
            <button onClick={mint} disabled={minting === "busy" || grant.scopes.length === 0} className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-electric text-white text-sm font-bold hover:brightness-110 disabled:opacity-50">
              <KeyRound className="w-4 h-4" />
              {minting === "busy" ? c.generating : token ? c.regenerate : c.generate}
            </button>
          )}
          <button onClick={runTest} disabled={test.state === "busy"} className="flex items-center gap-2 px-4 py-2.5 rounded-xl border border-secondary/50 text-secondary text-sm font-bold hover:bg-secondary/10 disabled:opacity-50">
            <Zap className="w-4 h-4" />
            {test.state === "busy" ? c.testing : c.test}
          </button>
        </div>

        <div aria-live="polite" className="space-y-1.5 text-sm">
          {tab !== "connector" && minting === "error" && <p className="text-accent-light">{c.tokenError}</p>}
          {tab !== "connector" && grant.scopes.length === 0 && <p className="text-text-secondary">{c.noScopes}</p>}
          {tab !== "connector" && token && minting === "idle" && (
            <p className="text-text-secondary">{fill(c.tokenReady, { scopes: token.grant.scopes.map((s) => t.hire.connector.scopes[s].toLowerCase()).join(", "), limit: token.grant.limit })}</p>
          )}
          {test.state === "ok" && <p className="text-success">{fill(c.testOk, { ms: test.ms, count: test.tools.length, tools: test.tools.join(", ") })}</p>}
          {test.state === "error" && <p className="text-accent-light">{c.testError}</p>}
        </div>
      </div>
    </div>
  );
}
