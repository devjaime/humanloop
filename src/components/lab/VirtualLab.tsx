"use client";

import { Eraser, Maximize2, Minimize2, Minus, Plus, Power, RotateCcw, Scan, Undo2, Volume2, VolumeX, Zap, type LucideIcon } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { useLanguage } from "@/context/LanguageContext";
import { PartArt } from "./art";
import Bench, { type BenchHandle } from "./Bench";
import { createDevice } from "./engine/devices";
import { CATEGORIES, PART_DEFS, PART_LIST, type PartCategory } from "./engine/parts";
import type { LabEvent, LabEventCode, PartType, View } from "./engine/types";
import Inspector from "./Inspector";
import { PROJECTS, type ProjectId } from "./projects";
import { LabSound } from "./sound";
import { LabStore } from "./store";

type Tab = "guide" | "log";

interface LogEntry {
  key: number;
  code: LabEventCode;
  type: PartType;
  count: number;
}

const FAULTS = new Set<LabEventCode>(["breakerTrip", "ledBurnt", "resistorBurnt", "overvoltage", "psuShort", "fuseBlown", "batteryHot", "brownout"]);
/** Operating a control is its own feedback: logging it would bury the rest. */
const QUIET = new Set<LabEventCode>(["switchClick"]);

const THUMB_VIEWS = Object.fromEntries(
  PART_LIST.map((d) => [d.type, createDevice(d.type, structuredClone(d.defaults), { app: [], online: false, power: false }).view()]),
) as Record<PartType, View>;

function ToolButton({ icon: Icon, label, onClick, pressed, disabled }: { icon: LucideIcon; label: string; onClick(): void; pressed?: boolean; disabled?: boolean }) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      aria-label={label}
      aria-pressed={pressed}
      title={label}
      className={`flex h-9 w-8 items-center justify-center rounded-lg border transition-colors sm:w-9 disabled:opacity-35 ${
        pressed ? "border-secondary/60 bg-secondary/15 text-secondary" : "border-white/10 text-text-secondary hover:border-secondary/40 hover:text-text-primary"
      }`}
    >
      <Icon className="h-4 w-4" />
    </button>
  );
}

export default function VirtualLab() {
  const { t: all } = useLanguage();
  const copy = all.lab;
  const [store] = useState(() => new LabStore());
  const [sound] = useState(() => new LabSound());
  useSyncExternalStore(store.subscribe, store.getVersion, store.getVersion);

  const bench = useRef<BenchHandle>(null);
  const counter = useRef(0);
  const [tab, setTab] = useState<Tab>("guide");
  const [category, setCategory] = useState<PartCategory>("power");
  const [showCurrent, setShowCurrent] = useState(true);
  const [soundOn, setSoundOn] = useState(true);
  const [fullscreen, setFullscreen] = useState(false);
  const [log, setLog] = useState<LogEntry[]>([]);
  const [toast, setToast] = useState<LogEntry | null>(null);

  useEffect(() => () => sound.dispose(), [sound]);

  const selectionId = store.selection?.id;
  useEffect(() => {
    if (selectionId) setTab("guide");
  }, [selectionId]);

  useEffect(() => {
    if (!fullscreen) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setFullscreen(false);
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", onKey);
    };
  }, [fullscreen]);

  useEffect(() => {
    if (!toast) return;
    const id = window.setTimeout(() => setToast(null), 7000);
    return () => window.clearTimeout(id);
  }, [toast]);

  const onEvents = useCallback(
    (events: LabEvent[]) => {
      const shown = events.filter((e) => !QUIET.has(e.code));
      if (!shown.length) return;
      setLog((prev) => {
        const list = [...prev];
        for (const e of shown) {
          // A supply in hiccup mode repeats the same event: count it instead.
          if (list[0]?.code === e.code && list[0].type === e.type) list[0] = { ...list[0], count: list[0].count + 1 };
          else list.unshift({ key: ++counter.current, code: e.code, type: e.type, count: 1 });
        }
        return list.slice(0, 40);
      });
      const fault = shown.find((e) => FAULTS.has(e.code));
      if (fault) {
        setToast({ key: ++counter.current, code: fault.code, type: fault.type, count: 1 });
        // Burnt parts and the tripped lever change what the inspector offers.
        store.notify();
      }
    },
    [store],
  );

  const choose = (id: ProjectId | null) => {
    store.load(id);
    setLog([]);
    setToast(null);
    setTab("guide");
    requestAnimationFrame(() => bench.current?.fit());
  };

  const add = (type: PartType) => {
    const def = PART_DEFS[type];
    const c = bench.current?.center() ?? { x: 300, y: 200 };
    const free = (x: number, y: number) =>
      store.board.parts.every((p) => {
        const o = PART_DEFS[p.type];
        return x + def.w + 10 < p.x || p.x + o.w + 10 < x || y + def.h + 10 < p.y || p.y + o.h + 10 < y;
      });
    // Spiral out from the centre of the view until the part fits.
    let spot = { x: c.x - def.w / 2, y: c.y - def.h / 2 };
    for (let k = 0; k < 160; k++) {
      const x = c.x - def.w / 2 + Math.cos(k * 0.9) * k * 9;
      const y = c.y - def.h / 2 + Math.sin(k * 0.9) * k * 6;
      if (free(x, y)) {
        spot = { x, y };
        break;
      }
    }
    store.addPart(type, spot.x, spot.y);
  };

  const project = store.project ? copy.projects[store.project] : null;
  const on = store.power;
  const items = useMemo(() => PART_LIST.filter((d) => d.category === category), [category]);
  const t = copy.toolbar;

  return (
    <div className={fullscreen ? "fixed inset-0 z-[100] flex flex-col bg-surface" : "flex flex-col overflow-hidden rounded-2xl border border-secondary/20 bg-surface"}>
      {/* Toolbar */}
      <div className="flex flex-wrap items-center gap-2 border-b border-white/10 bg-surface-card/80 p-2.5">
        <button
          onClick={() => {
            sound.unlock();
            store.setPower(!on);
          }}
          aria-pressed={on}
          className={`flex h-9 items-center gap-2 rounded-lg px-4 text-sm font-bold transition-all ${
            on ? "bg-success text-white shadow-[0_0_18px_rgba(16,185,129,0.5)]" : "animate-pulse-glow bg-secondary text-surface"
          }`}
        >
          <Power className="h-4 w-4" />
          {on ? t.powerOff : t.powerOn}
        </button>
        <select
          aria-label={t.project}
          value={store.project ?? ""}
          onChange={(e) => choose((e.target.value || null) as ProjectId | null)}
          className="h-9 min-w-0 flex-1 rounded-lg border border-white/10 bg-surface px-2 text-sm text-text-primary focus:border-secondary/60 focus:outline-none sm:max-w-72"
        >
          {PROJECTS.map((p) => (
            <option key={p.id} value={p.id}>
              {copy.projects[p.id].title}
            </option>
          ))}
          <option value="">{t.empty}</option>
        </select>
        <div className="flex flex-wrap items-center gap-1 sm:ml-auto sm:gap-1.5">
          <ToolButton icon={Undo2} label={t.undo} onClick={() => store.undo()} disabled={!store.canUndo} />
          <ToolButton icon={RotateCcw} label={t.reset} onClick={() => store.repair()} />
          <ToolButton icon={Eraser} label={t.clear} onClick={() => store.clear()} disabled={!store.board.parts.length} />
          <ToolButton icon={Zap} label={t.current} onClick={() => setShowCurrent((v) => !v)} pressed={showCurrent} />
          <ToolButton
            icon={soundOn ? Volume2 : VolumeX}
            label={t.sound}
            pressed={soundOn}
            onClick={() => {
              sound.enabled = !soundOn;
              sound.unlock();
              setSoundOn(!soundOn);
            }}
          />
          <ToolButton icon={Minus} label={t.zoomOut} onClick={() => bench.current?.zoom(1 / 1.25)} />
          <ToolButton icon={Plus} label={t.zoomIn} onClick={() => bench.current?.zoom(1.25)} />
          <ToolButton icon={Scan} label={t.fit} onClick={() => bench.current?.fit()} />
          <ToolButton icon={fullscreen ? Minimize2 : Maximize2} label={fullscreen ? t.exitFullscreen : t.fullscreen} onClick={() => setFullscreen((v) => !v)} />
        </div>
      </div>

      <div className={`grid min-h-0 flex-1 grid-cols-1 lg:grid-cols-[13.5rem_minmax(0,1fr)_18rem] ${fullscreen ? "grid-rows-[minmax(0,1fr)_auto_minmax(0,11rem)] lg:grid-rows-[minmax(0,1fr)]" : "lg:h-[min(42rem,calc(100vh-9rem))] lg:grid-rows-[minmax(0,1fr)]"}`}>
        {/* Component drawer */}
        <div className="order-2 flex min-h-0 min-w-0 flex-col border-y border-white/10 bg-surface-light lg:order-none lg:border-y-0 lg:border-r">
          <div className="lab-scroll flex gap-1 overflow-x-auto p-2 lg:flex-wrap">
            {CATEGORIES.map((c) => (
              <button
                key={c}
                onClick={() => setCategory(c)}
                aria-pressed={category === c}
                className={`shrink-0 rounded-md px-2 py-1 text-[11px] ${category === c ? "bg-secondary text-surface font-bold" : "bg-white/5 text-text-secondary hover:text-text-primary"}`}
              >
                {copy.categories[c]}
              </button>
            ))}
          </div>
          <p className="hidden px-3 pb-1 text-[10px] text-text-muted lg:block">{copy.palette.hint}</p>
          <div className="lab-scroll flex min-h-0 flex-1 gap-2 overflow-x-auto p-2 lg:grid lg:grid-cols-2 lg:content-start lg:overflow-y-auto">
            {items.map((d) => (
              <button
                key={d.type}
                draggable
                onDragStart={(e) => e.dataTransfer.setData("application/x-lab-part", d.type)}
                onClick={() => add(d.type)}
                title={copy.parts[d.type].desc}
                className="flex w-24 shrink-0 cursor-grab flex-col items-center gap-1 rounded-xl border border-white/5 bg-white/[0.03] p-2 transition-colors hover:border-secondary/50 hover:bg-secondary/5 lg:w-auto"
              >
                <svg viewBox={`-8 -8 ${d.w + 16} ${d.h + 16}`} className="pointer-events-none h-14 w-full" aria-hidden>
                  <PartArt type={d.type} v={THUMB_VIEWS[d.type]} labels={copy.phone} />
                </svg>
                <span className="text-center text-[10px] leading-tight text-text-secondary">{copy.parts[d.type].name}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Bench */}
        <div className={`relative order-1 min-h-0 min-w-0 lg:order-none ${fullscreen ? "" : "h-[58vh] lg:h-auto"}`}>
          <Bench ref={bench} store={store} sound={sound} copy={copy} showCurrent={showCurrent} fullscreen={fullscreen} onEvents={onEvents} />
          <div aria-live="polite" className="pointer-events-none absolute left-3 right-3 top-3 flex justify-center">
            {toast && (
              <div key={toast.key} className="pointer-events-auto max-w-md rounded-xl border border-accent/60 bg-black/85 px-4 py-2.5 text-xs text-orange-100 animate-[fade-in-up_0.25s_ease-out]">
                <strong className="block text-accent-light">{copy.parts[toast.type].name}</strong>
                {copy.events[toast.code]}
              </div>
            )}
          </div>
        </div>

        {/* Guide, inspector and log */}
        <div className="order-3 flex min-h-0 min-w-0 flex-col bg-surface-light lg:order-none lg:border-l lg:border-white/10">
          <div role="tablist" className="flex border-b border-white/10">
            {(["guide", "log"] as const).map((id) => (
              <button
                key={id}
                role="tab"
                aria-selected={tab === id}
                onClick={() => setTab(id)}
                className={`flex-1 px-2 py-2.5 text-xs font-semibold ${tab === id ? "border-b-2 border-secondary text-text-primary" : "text-text-muted hover:text-text-secondary"}`}
              >
                {copy.panel[id]}
              </button>
            ))}
          </div>
          <div role="tabpanel" className="min-h-0 flex-1 overflow-y-auto p-4">
            {tab === "guide" && store.selection && (
              <div className="mb-5 rounded-xl border border-secondary/30 bg-surface/70 p-3">
                <Inspector store={store} copy={copy} />
              </div>
            )}
            {tab === "guide" &&
              (project ? (
                <div className="space-y-4">
                  <div>
                    <h3 className="text-base font-black text-text-primary">{project.title}</h3>
                    <p className="mt-1 text-xs text-text-secondary">{project.goal}</p>
                  </div>
                  <div>
                    <h4 className="mb-2 text-[11px] font-mono uppercase tracking-wider text-secondary">{copy.panel.try}</h4>
                    <ol className="space-y-2">
                      {project.steps.map((s, i) => (
                        <li key={s} className="flex gap-2 text-xs leading-relaxed text-text-secondary">
                          <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-secondary/15 text-[10px] font-bold text-secondary">{i + 1}</span>
                          {s}
                        </li>
                      ))}
                    </ol>
                  </div>
                  <div className="rounded-xl border border-white/10 bg-surface/60 p-3">
                    <h4 className="mb-1 text-[11px] font-mono uppercase tracking-wider text-text-muted">{copy.panel.why}</h4>
                    <p className="text-xs leading-relaxed text-text-secondary">{project.why}</p>
                  </div>
                </div>
              ) : (
                <div>
                  <h3 className="text-base font-black text-text-primary">{copy.panel.freeTitle}</h3>
                  <p className="mt-1 text-xs leading-relaxed text-text-secondary">{copy.panel.freeText}</p>
                </div>
              ))}
            {tab === "log" &&
              (log.length ? (
                <ul className="space-y-2">
                  {log.map((e) => (
                    <li key={e.key} className={`border-l-2 pl-2 text-xs leading-relaxed ${FAULTS.has(e.code) ? "border-accent text-orange-200" : "border-secondary/40 text-text-secondary"}`}>
                      <strong className="block text-text-primary">
                        {copy.parts[e.type].name}
                        {e.count > 1 && ` ×${e.count}`}
                      </strong>
                      {copy.events[e.code]}
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-sm text-text-secondary">{copy.panel.noLog}</p>
              ))}
          </div>
        </div>
      </div>
    </div>
  );
}
