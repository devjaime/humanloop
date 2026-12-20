"use client";

import { Plus, Trash2, Wrench, X } from "lucide-react";
import type { ReactNode } from "react";
import type { labEn } from "@/content/lab.en";
import { METER_MODES } from "./art/instruments";
import { LIGHT_COLORS } from "./art/shared";
import { RESISTOR_VALUES, TDIV_VALUES, VDIV_VALUES, WIRE_COLORS } from "./engine/parts";
import type { AppId, InputId, OutputId, Params, Part, Rule } from "./engine/types";
import type { LabStore } from "./store";

const SOURCES: Rule["source"][] = ["IN1", "IN2", "IN3", "IN4", "APP1", "APP2", "APP3", "APP4"];
const OUTS: OutputId[] = ["OUT1", "OUT2", "OUT3", "OUT4"];
const COLORS = ["red", "green", "yellow", "blue", "white"] as const;

const field = "rounded-lg border border-white/10 bg-surface px-2 py-1.5 text-xs text-text-primary focus:border-secondary/60 focus:outline-none";
const isApp = (s: InputId | AppId) => s.startsWith("APP");

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1 block text-[11px] text-text-muted">{label}</span>
      {children}
    </label>
  );
}

function Range({ label, value, min, max, step, text, onChange }: { label: string; value: number; min: number; max: number; step: number; text: string; onChange(v: number): void }) {
  return (
    <Field label={`${label}: ${text}`}>
      <input type="range" className="w-full accent-[#00d4ff]" min={min} max={max} step={step} value={value} onChange={(e) => onChange(Number(e.target.value))} />
    </Field>
  );
}

function Choice<T extends string | number>({ label, value, options, text, onChange }: { label: string; value: T; options: readonly T[]; text(v: T): string; onChange(v: T): void }) {
  return (
    <Field label={label}>
      <select className={`${field} w-full`} value={String(value)} onChange={(e) => onChange(options.find((o) => String(o) === e.target.value)!)}>
        {options.map((o) => (
          <option key={String(o)} value={String(o)}>
            {text(o)}
          </option>
        ))}
      </select>
    </Field>
  );
}

function Rules({ rules, copy, onChange }: { rules: Rule[]; copy: typeof labEn; onChange(rules: Rule[]): void }) {
  const t = copy.panel;
  const patch = (i: number, p: Partial<Rule>) => onChange(rules.map((r, k) => (k === i ? { ...r, ...p } : r)));
  return (
    <div>
      <h4 className="mb-2 text-[11px] font-mono uppercase tracking-wider text-text-muted">{t.rules}</h4>
      <ul className="space-y-2">
        {rules.map((r, i) => (
          <li key={i} className="rounded-xl border border-white/10 bg-surface/60 p-2 text-xs text-text-secondary">
            <div className="flex flex-wrap items-center gap-1.5">
              <span>{t.when}</span>
              <select aria-label={t.when} className={field} value={r.source} onChange={(e) => patch(i, { source: e.target.value as Rule["source"] })}>
                {SOURCES.map((s) => (
                  <option key={s}>{s}</option>
                ))}
              </select>
              <select aria-label={`${t.above} / ${t.below}`} className={field} value={r.above ? "1" : "0"} onChange={(e) => patch(i, { above: e.target.value === "1" })}>
                <option value="1">{isApp(r.source) ? t.isOn : t.above}</option>
                <option value="0">{isApp(r.source) ? t.isOff : t.below}</option>
              </select>
              {!isApp(r.source) && (
                <span className="flex items-center gap-1">
                  <input aria-label="V" type="number" step="0.01" min="0" max="3.3" className={`${field} w-[4.2rem]`} value={r.threshold} onChange={(e) => patch(i, { threshold: Number(e.target.value) })} /> V
                </span>
              )}
              <span>{t.then}</span>
              <select aria-label={t.then} className={field} value={r.out} onChange={(e) => patch(i, { out: e.target.value as OutputId })}>
                {OUTS.map((o) => (
                  <option key={o}>{o}</option>
                ))}
              </select>
              <span>{t.hold}</span>
              <input aria-label={t.hold} type="number" step="1" min="0" max="60" className={`${field} w-14`} value={r.hold} onChange={(e) => patch(i, { hold: Math.max(0, Number(e.target.value)) })} />
              <span>{t.seconds}</span>
              <button onClick={() => onChange(rules.filter((_, k) => k !== i))} aria-label={t.removeRule} title={t.removeRule} className="ml-auto text-text-muted hover:text-accent">
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          </li>
        ))}
      </ul>
      <button
        onClick={() => onChange([...rules, { source: "IN1", above: true, threshold: 1.6, out: "OUT1", hold: 0 }])}
        className="mt-2 flex items-center gap-1 text-xs text-secondary hover:brightness-125"
      >
        <Plus className="h-3.5 w-3.5" />
        {t.addRule}
      </button>
    </div>
  );
}

function Controls({ part, copy, set }: { part: Part; copy: typeof labEn; set(p: Params): void }) {
  const t = copy.panel;
  const p = part.params;
  switch (part.type) {
    case "resistor":
      return <Choice label={t.value} value={p.value ?? 220} options={RESISTOR_VALUES} text={(v) => (v >= 1000 ? `${v / 1000} kΩ` : `${v} Ω`)} onChange={(value) => set({ value })} />;
    case "led":
    case "strip":
      return (
        <Field label={t.color}>
          <span className="flex gap-2">
            {COLORS.map((c) => (
              <button
                key={c}
                onClick={() => set({ color: c })}
                aria-label={copy.colors[c]}
                aria-pressed={p.color === c}
                title={copy.colors[c]}
                className={`h-7 w-7 rounded-full border-2 ${p.color === c ? "border-white" : "border-white/15"}`}
                style={{ backgroundColor: LIGHT_COLORS[c] }}
              />
            ))}
          </span>
        </Field>
      );
    case "dimmer":
    case "ldr":
      return <Range label={part.type === "ldr" ? t.light : t.level} value={p.level ?? 0} min={0} max={1} step={0.01} text={`${Math.round((p.level ?? 0) * 100)}%`} onChange={(level) => set({ level })} />;
    case "temp":
      return <Range label={t.temp} value={p.temp ?? 22} min={-5} max={50} step={1} text={`${p.temp ?? 22} °C`} onChange={(temp) => set({ temp })} />;
    case "dmm":
      return <Choice label={t.mode} value={p.mode ?? "vdc"} options={METER_MODES} text={(m) => copy.modes[m]} onChange={(mode) => set({ mode })} />;
    case "scope":
      return (
        <div className="space-y-2">
          <Choice label={t.tdiv} value={p.tdiv ?? 5} options={TDIV_VALUES} text={(v) => `${v} ms`} onChange={(tdiv) => set({ tdiv })} />
          <Choice label={t.v1div} value={p.v1div ?? 100} options={VDIV_VALUES} text={(v) => `${v} V`} onChange={(v1div) => set({ v1div })} />
          <Choice label={t.v2div} value={p.v2div ?? 100} options={VDIV_VALUES} text={(v) => `${v} V`} onChange={(v2div) => set({ v2div })} />
        </div>
      );
    case "esp32":
      return <Rules rules={p.rules ?? []} copy={copy} onChange={(rules) => set({ rules })} />;
    default:
      return null;
  }
}

export default function Inspector({ store, copy }: { store: LabStore; copy: typeof labEn }) {
  const t = copy.panel;
  const s = store.selection;
  const wire = s?.kind === "wire" ? store.board.wires.find((w) => w.id === s.id) : undefined;
  const part = s?.kind === "part" ? store.board.parts.find((p) => p.id === s.id) : undefined;

  const remove = (
    <button onClick={() => store.removeSelection()} className="flex items-center gap-1.5 rounded-lg border border-white/10 px-3 py-1.5 text-xs text-text-secondary hover:border-accent/50 hover:text-accent">
      <Trash2 className="h-3.5 w-3.5" />
      {t.remove}
    </button>
  );

  if (wire) {
    return (
      <div className="space-y-4">
        <h3 className="text-sm font-bold text-text-primary">{copy.bench.wire}</h3>
        <Field label={t.wireColor}>
          <span className="flex flex-wrap gap-2">
            {WIRE_COLORS.map((c) => (
              <button key={c} onClick={() => store.setWireColor(wire.id, c)} aria-label={c} aria-pressed={wire.color === c} className={`h-7 w-7 rounded-full border-2 ${wire.color === c ? "border-secondary" : "border-white/20"}`} style={{ backgroundColor: c }} />
            ))}
          </span>
        </Field>
        {remove}
      </div>
    );
  }
  if (!part) return null;

  const info = copy.parts[part.type];
  const action = copy.actions[part.type as keyof typeof copy.actions] as string | undefined;
  const burnt = store.sim.view(part.id).burnt === true;
  return (
    <div className="space-y-4">
      <div>
        <h3 className="text-sm font-bold text-text-primary">{info.name}</h3>
        <p className="font-mono text-[11px] text-secondary">{info.spec}</p>
        <p className="mt-2 text-xs leading-relaxed text-text-secondary">{info.desc}</p>
      </div>
      {burnt && (
        <button onClick={() => store.repair(part.id)} className="flex w-full items-center justify-center gap-2 rounded-lg bg-accent px-3 py-2 text-xs font-bold text-white hover:brightness-110">
          <Wrench className="h-3.5 w-3.5" />
          {t.replace}
        </button>
      )}
      <Controls part={part} copy={copy} set={(p) => {
          store.checkpoint(`${part.id}:${Object.keys(p).join()}`);
          store.setParams(part.id, p);
        }} />
      <div className="flex flex-wrap gap-2">
        {action && (
          <button
            onClick={() => {
              store.sim.action(part.id, "main");
              store.moved();
            }}
            className="rounded-lg border border-secondary/40 bg-secondary/10 px-3 py-1.5 text-xs font-semibold text-secondary hover:bg-secondary/20"
          >
            {action}
          </button>
        )}
        {remove}
      </div>
    </div>
  );
}
