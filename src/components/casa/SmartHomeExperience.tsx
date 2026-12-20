"use client";

import dynamic from "next/dynamic";
import { useEffect, useMemo, useState } from "react";
import {
  CloudFog,
  Droplets,
  Eraser,
  EyeOff,
  Film,
  House,
  LogOut,
  Moon,
  ShieldCheck,
  Sun,
  UserCheck,
  UserRound,
  X,
  type LucideIcon,
} from "lucide-react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { useLanguage } from "@/context/LanguageContext";
import {
  PRODUCT_BY_ID,
  buildQuote,
  homeScores,
  type PresetId,
  type ProductId,
  type RoomId,
} from "./catalog";
import HouseScene, { type ActiveEvent, type SceneEvent } from "./HouseScene";
import ProductCatalog from "./ProductCatalog";
import QuotePanel from "./QuotePanel";
import RoomPanel from "./RoomPanel";
import VideoTutorials from "./VideoTutorials";
import { instancesOf, useSmartHome, type SceneId } from "./useSmartHome";

function LabLoading() {
  const { t } = useLanguage();
  return (
    <div className="flex h-[42rem] items-center justify-center rounded-2xl border border-secondary/20 bg-surface-light text-sm text-text-muted">
      {t.lab.loading}
    </div>
  );
}

// Client-only: the bench restores its state from localStorage and draws with live measurements.
const VirtualLab = dynamic(() => import("@/components/lab/VirtualLab"), { ssr: false, loading: LabLoading });

type Tone = "info" | "alert" | "success" | "danger";

interface LogStep {
  text: string;
  tone: Tone;
}

interface EventRun extends ActiveEvent {
  steps: LogStep[];
  fix: { room: RoomId; product: ProductId; label: string } | null;
}

const SCENES: { id: SceneId; icon: LucideIcon }[] = [
  { id: "home", icon: House },
  { id: "night", icon: Moon },
  { id: "away", icon: LogOut },
  { id: "movie", icon: Film },
];

const EVENTS: { id: SceneEvent; icon: LucideIcon }[] = [
  { id: "intruder", icon: UserRound },
  { id: "smoke", icon: CloudFog },
  { id: "leak", icon: Droplets },
];

const PRESET_IDS: PresetId[] = ["starter", "secure", "full"];

const STEP_MS = 1100;

const TONE_CLASS: Record<Tone, string> = {
  info: "border-secondary/30 text-text-primary",
  alert: "border-red-500/50 text-red-200",
  success: "border-success/50 text-emerald-200",
  danger: "border-accent/60 text-orange-200",
};

export default function SmartHomeExperience() {
  const { t: all } = useLanguage();
  const t = all.smartHome;
  const { state, dispatch, isOn } = useSmartHome();
  const [event, setEvent] = useState<EventRun | null>(null);
  const [shown, setShown] = useState(0);
  const [rerun, setRerun] = useState<SceneEvent | null>(null);
  const [sceneFlash, setSceneFlash] = useState(false);

  const quote = useMemo(() => buildQuote(state.config, state.withInstall), [state.config, state.withInstall]);
  const scores = useMemo(() => homeScores(state.config), [state.config]);
  const devices = useMemo(() => instancesOf(state.config), [state.config]);

  // Reveal the event timeline step by step, then stop the alarm flash.
  useEffect(() => {
    if (!event) return;
    if (shown < event.steps.length) {
      const id = window.setTimeout(() => setShown((n) => n + 1), shown === 0 ? 400 : STEP_MS);
      return () => window.clearTimeout(id);
    }
    if (event.alarm) {
      const id = window.setTimeout(() => setEvent((e) => (e ? { ...e, alarm: false } : e)), 2500);
      return () => window.clearTimeout(id);
    }
  }, [event, shown]);

  useEffect(() => {
    if (!sceneFlash) return;
    const id = window.setTimeout(() => setSceneFlash(false), 1600);
    return () => window.clearTimeout(id);
  }, [sceneFlash]);

  const productNames = useMemo(
    () => Object.fromEntries(Object.entries(t.products).map(([id, p]) => [id, p.name])) as Record<ProductId, string>,
    [t.products],
  );

  const runEvent = (kind: SceneEvent) => {
    const e = t.sim.events;
    const active = (product: ProductId, rooms?: RoomId[]) =>
      devices.filter((d) => d.product === product && (!rooms || rooms.includes(d.room)) && isOn(d.key));
    const steps: LogStep[] = [];
    const responders: string[] = [];
    let detected = false;
    let alarm = false;
    let fix: EventRun["fix"] = null;

    const sirens = active("siren");

    if (kind === "intruder") {
      const motion = [...active("motion", ["patio", "entrance"]), ...active("doorbell")];
      const cams = active("camOutdoor");
      const patioLights = devices.filter((d) => d.room === "patio" && d.product === "bulb");
      detected = motion.length > 0 || cams.length > 0;
      if (detected) {
        if (motion.length) steps.push({ text: e.intruder.motion, tone: "alert" });
        if (cams.length) steps.push({ text: e.intruder.camera, tone: "alert" });
        if (patioLights.length) {
          steps.push({ text: e.intruder.lights, tone: "info" });
          dispatch({ type: "setOn", keys: patioLights.map((d) => d.key), value: true });
        }
        if (sirens.length) steps.push({ text: e.intruder.siren, tone: "alert" });
        steps.push({ text: e.intruder.notify, tone: "info" }, { text: e.intruder.operator, tone: "success" });
        responders.push(...motion.map((d) => d.key), ...cams.map((d) => d.key), ...patioLights.map((d) => d.key), ...sirens.map((d) => d.key));
      } else {
        steps.push({ text: e.intruder.missed, tone: "danger" });
        fix = { room: "patio", product: "camOutdoor", label: e.intruder.fix };
      }
    } else if (kind === "smoke") {
      const smoke = active("smoke");
      detected = smoke.length > 0;
      if (detected) {
        steps.push({ text: e.smoke.detected, tone: "alert" });
        if (sirens.length) steps.push({ text: e.smoke.siren, tone: "alert" });
        steps.push({ text: e.smoke.notify, tone: "info" }, { text: e.smoke.operator, tone: "success" });
        responders.push(...smoke.map((d) => d.key), ...sirens.map((d) => d.key));
      } else {
        steps.push({ text: e.smoke.missed, tone: "danger" });
        fix = { room: "kitchen", product: "smoke", label: e.smoke.fix };
      }
    } else {
      const leak = active("leak");
      detected = leak.length > 0;
      if (detected) {
        steps.push({ text: e.leak.detected, tone: "alert" }, { text: e.leak.notify, tone: "info" }, { text: e.leak.saved, tone: "success" });
        responders.push(...leak.map((d) => d.key));
      } else {
        steps.push({ text: e.leak.missed, tone: "danger" });
        fix = { room: "kitchen", product: "leak", label: e.leak.fix };
      }
    }

    alarm = detected && sirens.length > 0;
    setShown(0);
    setEvent({ kind, detected, alarm, responders, nonce: Date.now(), steps, fix });
  };

  // After "add it" from a missed event, replay the same event with the new device.
  useEffect(() => {
    if (!rerun) return;
    runEvent(rerun);
    setRerun(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rerun, state.config]);

  const applyFix = () => {
    if (!event?.fix) return;
    dispatch({ type: "add", room: event.fix.room, product: event.fix.product });
    setRerun(event.kind);
  };

  const addFromCatalog = (product: ProductId) => {
    dispatch({ type: "add", room: PRODUCT_BY_ID[product].defaultRoom, product });
  };

  return (
    <main className="min-h-screen bg-surface">
      <Navbar />

      {/* Hero */}
      <section className="relative pt-28 pb-10 px-4 overflow-hidden">
        <div className="absolute inset-0 pointer-events-none">
          <div className="absolute -top-20 left-1/4 w-[28rem] h-[28rem] rounded-full bg-secondary/10 blur-3xl" />
          <div className="absolute top-10 right-10 w-80 h-80 rounded-full bg-accent/10 blur-3xl" />
        </div>
        <div className="relative max-w-7xl mx-auto">
          <a href="/" className="text-sm text-secondary font-mono mb-6 inline-block">
            ← {t.back}
          </a>
          <div>
            <span className="inline-block px-4 py-1.5 rounded-full bg-secondary/10 border border-secondary/30 text-secondary text-xs font-mono tracking-[0.2em] mb-5">
              {t.badge}
            </span>
          </div>
          <h1 className="text-4xl sm:text-6xl font-black leading-tight mb-5 max-w-4xl">
            <span className="text-text-primary">{t.title1} </span>
            <span className="bg-gradient-to-r from-secondary via-electric-light to-accent bg-clip-text text-transparent">
              {t.titleHighlight}
            </span>
          </h1>
          <p className="text-lg text-text-secondary max-w-3xl mb-8">{t.lead}</p>
          <div className="flex flex-wrap gap-3">
            <a href="#configurador" className="px-6 py-3 rounded-xl bg-secondary text-surface font-bold text-sm hover:brightness-110">
              {t.ctaConfigure}
            </a>
            <a href="#laboratorio" className="px-6 py-3 rounded-xl border border-secondary/50 text-secondary font-bold text-sm hover:bg-secondary/10">
              {all.lab.cta}
            </a>
            <a href="#tutoriales" className="px-6 py-3 rounded-xl border border-white/15 text-text-primary text-sm hover:border-secondary/50">
              {t.ctaVideos}
            </a>
            <a href="#tienda" className="px-6 py-3 rounded-xl border border-white/15 text-text-primary text-sm hover:border-secondary/50">
              {t.ctaCatalog}
            </a>
          </div>
        </div>
      </section>

      {/* Configurator */}
      <section id="configurador" className="px-4 pb-20 scroll-mt-20">
        <div className="max-w-7xl mx-auto">
          <div className="flex flex-wrap items-end justify-between gap-4 mb-5">
            <div>
              <span className="text-[11px] font-mono tracking-[0.2em] text-secondary">{t.sim.badge}</span>
              <h2 className="text-2xl sm:text-3xl font-black text-text-primary">{t.sim.title}</h2>
              <p className="text-sm text-text-secondary">{t.sim.subtitle}</p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs text-text-muted mr-1">{t.sim.presets}</span>
              {PRESET_IDS.map((id) => (
                <button
                  key={id}
                  onClick={() => {
                    setEvent(null);
                    dispatch({ type: "preset", id });
                  }}
                  className="px-3 py-1.5 rounded-lg border border-white/10 text-xs text-text-secondary hover:text-text-primary hover:border-secondary/40"
                >
                  {t.sim.presetNames[id]}
                </button>
              ))}
              <button
                onClick={() => {
                  setEvent(null);
                  dispatch({ type: "clear" });
                }}
                className="flex items-center gap-1 px-3 py-1.5 rounded-lg border border-white/10 text-xs text-text-muted hover:text-accent hover:border-accent/40"
              >
                <Eraser className="w-3.5 h-3.5" />
                {t.sim.clear}
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            {/* Left: scene + controls */}
            <div className="lg:col-span-8 space-y-5">
              <div className="relative rounded-2xl border border-secondary/15 overflow-hidden bg-primary aspect-[680/520]">
                <HouseScene
                  config={state.config}
                  isOn={isOn}
                  night={state.night}
                  selectedRoom={state.selectedRoom}
                  event={event}
                  roomLabels={t.rooms}
                  productNames={productNames}
                  ariaLabel={t.sim.sceneAria}
                  onSelectRoom={(room) => dispatch({ type: "select", room })}
                  onToggle={(key) => dispatch({ type: "toggle", key })}
                />

                {/* Day / night */}
                <div className="absolute top-3 left-3 flex rounded-full bg-black/50 backdrop-blur p-1 text-xs">
                  {[
                    { value: false, icon: Sun, label: t.sim.day },
                    { value: true, icon: Moon, label: t.sim.night },
                  ].map(({ value, icon: Icon, label }) => (
                    <button
                      key={label}
                      onClick={() => dispatch({ type: "night", value })}
                      aria-pressed={state.night === value}
                      className={`flex items-center gap-1 px-3 py-1 rounded-full transition-colors ${
                        state.night === value ? "bg-white text-surface" : "text-white/70 hover:text-white"
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5" />
                      {label}
                    </button>
                  ))}
                </div>

                {sceneFlash && state.lastScene && (
                  <div className="absolute top-3 right-3 px-3 py-1.5 rounded-full bg-secondary text-surface text-xs font-bold animate-[fade-in-up_0.3s_ease-out]">
                    {t.sim.sceneDone}: {t.sim.scenes[state.lastScene]}
                  </div>
                )}

                {/* Event timeline */}
                {event && (
                  <div className="absolute left-3 right-3 bottom-3 sm:right-auto sm:max-w-sm rounded-xl bg-black/70 backdrop-blur border border-white/10 p-3" aria-live="polite">
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-[11px] font-mono tracking-wider text-white/60 uppercase">
                        {t.sim.events[event.kind].label}
                      </span>
                      <button onClick={() => setEvent(null)} aria-label={t.sim.close} className="text-white/50 hover:text-white">
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                    <ol className="space-y-1.5">
                      {event.steps.slice(0, shown).map((s, i) => (
                        <li key={i} className={`text-xs border-l-2 pl-2 animate-[fade-in-up_0.35s_ease-out] ${TONE_CLASS[s.tone]}`}>
                          {s.tone === "success" && <UserCheck className="inline w-3.5 h-3.5 mr-1 -mt-0.5" />}
                          {s.text}
                        </li>
                      ))}
                    </ol>
                    {event.fix && shown >= event.steps.length && (
                      <button
                        onClick={applyFix}
                        className="mt-3 w-full rounded-lg bg-accent px-3 py-2 text-xs font-bold text-white hover:brightness-110"
                      >
                        {event.fix.label} → {t.sim.addFix} ({t.products[event.fix.product].name})
                      </button>
                    )}
                  </div>
                )}
              </div>

              <div className="grid sm:grid-cols-2 gap-5">
                <div className="rounded-2xl border border-white/5 bg-surface-card/60 p-4">
                  <h3 className="text-xs font-mono tracking-wider text-text-muted uppercase mb-3">{t.sim.scenesTitle}</h3>
                  <div className="grid grid-cols-2 gap-2">
                    {SCENES.map(({ id, icon: Icon }) => (
                      <button
                        key={id}
                        onClick={() => {
                          dispatch({ type: "scene", id });
                          setSceneFlash(true);
                        }}
                        className={`flex items-center gap-2 rounded-xl border px-3 py-2.5 text-xs text-left transition-all ${
                          state.lastScene === id
                            ? "border-secondary/60 bg-secondary/10 text-text-primary"
                            : "border-white/10 text-text-secondary hover:text-text-primary hover:border-secondary/40"
                        }`}
                      >
                        <Icon className="w-4 h-4 text-secondary shrink-0" />
                        {t.sim.scenes[id]}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="rounded-2xl border border-white/5 bg-surface-card/60 p-4">
                  <h3 className="text-xs font-mono tracking-wider text-text-muted uppercase mb-3">{t.sim.eventsTitle}</h3>
                  <div className="grid gap-2">
                    {EVENTS.map(({ id, icon: Icon }) => (
                      <button
                        key={id}
                        onClick={() => runEvent(id)}
                        className="flex items-center gap-2 rounded-xl border border-white/10 px-3 py-2 text-xs text-text-secondary hover:text-text-primary hover:border-red-500/50 transition-all"
                      >
                        <Icon className="w-4 h-4 text-red-400 shrink-0" />
                        {t.sim.events[id].label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="rounded-2xl border border-white/5 bg-surface-card/60 p-4">
                <h3 className="text-xs font-mono tracking-wider text-text-muted uppercase mb-3">{t.sim.scores.title}</h3>
                <div className="grid sm:grid-cols-3 gap-4">
                  {(
                    [
                      ["security", "#00d4ff"],
                      ["comfort", "#a78bfa"],
                      ["savings", "#10b981"],
                    ] as const
                  ).map(([key, color]) => (
                    <div key={key}>
                      <div className="flex justify-between text-xs mb-1.5">
                        <span className="text-text-secondary">{t.sim.scores[key]}</span>
                        <span className="font-mono text-text-primary">{scores[key]}%</span>
                      </div>
                      <div className="h-2 rounded-full bg-white/5 overflow-hidden" role="progressbar" aria-valuenow={scores[key]} aria-valuemin={0} aria-valuemax={100} aria-label={t.sim.scores[key]}>
                        <div className="h-full rounded-full transition-all duration-500" style={{ width: `${scores[key]}%`, backgroundColor: color }} />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Right: room devices + quote */}
            <div className="lg:col-span-4 space-y-5">
              <RoomPanel
                t={t}
                config={state.config}
                selectedRoom={state.selectedRoom}
                onSelectRoom={(room) => dispatch({ type: "select", room })}
                onAdd={(room, product) => dispatch({ type: "add", room, product })}
                onRemove={(room, product) => dispatch({ type: "remove", room, product })}
              />
              <QuotePanel
                t={t}
                quote={quote}
                config={state.config}
                withInstall={state.withInstall}
                onInstallChange={(value) => dispatch({ type: "install", value })}
              />
            </div>
          </div>
        </div>
      </section>

      {/* Virtual electronics lab */}
      <section id="laboratorio" className="px-4 pb-20 scroll-mt-20">
        <div className="max-w-[100rem] mx-auto">
          <span className="text-[11px] font-mono tracking-[0.2em] text-secondary">{all.lab.badge}</span>
          <h2 className="text-2xl sm:text-3xl font-black text-text-primary">{all.lab.title}</h2>
          <p className="text-sm text-text-secondary max-w-3xl mb-5">{all.lab.subtitle}</p>
          <VirtualLab />
          <p className="mt-3 text-xs text-text-muted max-w-4xl">{all.lab.safety}</p>
        </div>
      </section>

      {/* Human in the loop */}
      <section className="px-4 pb-6">
        <div className="max-w-7xl mx-auto rounded-3xl border border-secondary/15 bg-gradient-to-br from-surface-card to-primary p-8">
          <span className="text-[11px] font-mono tracking-[0.2em] text-secondary">{t.hitl.badge}</span>
          <h2 className="text-2xl sm:text-3xl font-black text-text-primary mt-1 mb-6">{t.hitl.title}</h2>
          <div className="grid md:grid-cols-3 gap-5">
            {t.hitl.items.map((item, i) => {
              const Icon = [UserCheck, ShieldCheck, EyeOff][i] ?? UserCheck;
              return (
                <div key={item.title} className="rounded-2xl bg-surface/50 border border-white/5 p-5">
                  <Icon className="w-6 h-6 text-secondary mb-3" />
                  <h3 className="text-sm font-bold text-text-primary mb-1.5">{item.title}</h3>
                  <p className="text-xs text-text-secondary leading-relaxed">{item.desc}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      <VideoTutorials t={t} />
      <ProductCatalog t={t} config={state.config} onAdd={addFromCatalog} />
      <Footer />
    </main>
  );
}
