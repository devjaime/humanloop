"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { FastForward, Pause, Play, SkipForward, Volume2, VolumeX } from "lucide-react";
import Agent from "./Agent";
import BootScreen from "./BootScreen";
import EndingScreen from "./EndingScreen";
import ObserverPanel from "./ObserverPanel";
import WorldCanvas from "./WorldCanvas";
import { useLanguage } from "@/context/LanguageContext";
import { UI, type Lang } from "./i18n";
import { ACTS, ASIDES, ROMAN, buildScript } from "./script";
import { createSynth } from "./synth";
import { useObserver } from "./useObserver";
import type {
  ChoiceOption,
  Mood,
  ObserverEvent,
  RevealKey,
  ScriptCtx,
  Step,
  Text,
  Who,
  WorldMode,
} from "./types";

interface ActiveLine {
  who: Who;
  kind: "say" | "think";
  full: string;
  hold: boolean;
}

interface Aside {
  id: number;
  who: Who;
  text: string;
}

const NAMES: Record<Who, string> = { ada: "ADA", nova: "NOVA" };
const SPEEDS = [1, 1.5, 2];

const pick = <T,>(list: T[]) => list[Math.floor(Math.random() * list.length)];

function Simulation({ onRestart, skipBoot }: { onRestart: () => void; skipBoot: boolean }) {
  const { language, setLanguage } = useLanguage();
  const [lang, setLang] = useState<Lang>(language);
  const langRef = useRef<Lang>(language);
  const ui = UI[lang];

  useEffect(() => {
    langRef.current = language;
    setLang(language);
  }, [language]);

  const synthRef = useRef<ReturnType<typeof createSynth> | null>(null);
  if (!synthRef.current) synthRef.current = createSynth();
  const synth = synthRef.current;

  const stepsRef = useRef<Step[]>([]);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const fxTimers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const nameRef = useRef<string | null>(null);
  const speedRef = useRef(1);
  const facingRef = useRef(false);
  const asideGate = useRef(0);

  const [started, setStarted] = useState(false);
  const [pc, setPc] = useState({ i: -1, n: 0 });
  const [active, setActive] = useState<ActiveLine | null>(null);
  const [typed, setTyped] = useState(0);
  const [lines, setLines] = useState<Record<Who, { kind: "say" | "think"; text: string } | null>>({
    ada: null,
    nova: null,
  });
  const [moods, setMoods] = useState<Record<Who, Mood>>({ ada: "neutral", nova: "neutral" });
  const [aside, setAside] = useState<Aside | null>(null);
  const [actCard, setActCard] = useState<{ n: number; title: string; id: number } | null>(null);
  const [actNow, setActNow] = useState(0);
  const [world, setWorld] = useState<WorldMode>("sunset");
  const [stability, setStability] = useState(100);
  const [glitch, setGlitch] = useState(0);
  const [birds, setBirds] = useState<{ id: number; tag: boolean }[]>([]);
  const [novaPose, setNovaPose] = useState<"home" | "edge" | "hit">("home");
  const [wallFlash, setWallFlash] = useState(false);
  const [facing, setFacing] = useState(false);
  const [panel, setPanel] = useState(false);
  const [revealed, setRevealed] = useState<RevealKey[]>([]);
  const [choice, setChoice] = useState<ChoiceOption[] | null>(null);
  const [askName, setAskName] = useState(false);
  const [nameDraft, setNameDraft] = useState("");
  const [zoomed, setZoomed] = useState(false);
  const [off, setOff] = useState(false);
  const [ended, setEnded] = useState(false);
  const [muted, setMuted] = useState(false);
  const [auto, setAuto] = useState(true);
  const [speed, setSpeed] = useState(1);
  const [pokes, setPokes] = useState<Record<Who, number>>({ ada: 0, nova: 0 });

  const later = useCallback((ms: number, fn: () => void) => {
    fxTimers.current.push(setTimeout(fn, ms));
  }, []);

  const showAside = useCallback(
    (who: Who, text: string, force = false) => {
      const now = Date.now();
      if (!force && now - asideGate.current < 5000) return;
      asideGate.current = now;
      setAside({ id: now, who, text });
      synth.blip(who);
      later(3800, () => setAside((a) => (a && a.id === now ? null : a)));
    },
    [later, synth],
  );

  const onObserverEvent = useCallback(
    (e: ObserverEvent) => {
      if (!facingRef.current) return;
      const asides = ASIDES[langRef.current];
      if (e.type === "resize") {
        const line = pick(asides.resize);
        showAside(line.who, line.text);
      } else if (e.type === "return") {
        const line = asides.returnAway(e.seconds);
        showAside(line.who, line.text, true);
      } else if (e.type === "leave") {
        const line = pick(asides.leave);
        showAside(line.who, line.text);
      } else if (e.type === "idle") {
        const line = pick(asides.idle);
        showAside(line.who, line.text);
      }
    },
    [showAside],
  );

  const { snapshot, live } = useObserver(onObserverEvent);

  const clearTimer = () => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  };

  const goto = useCallback((i: number) => {
    clearTimer();
    setPc((p) => ({ i, n: p.n + 1 }));
  }, []);

  const next = useCallback(() => {
    clearTimer();
    setPc((p) => ({ i: p.i + 1, n: p.n + 1 }));
  }, []);

  const triggerGlitch = useCallback(
    (level: 1 | 2) => {
      setGlitch(level);
      synth.glitch(level);
      later(level === 2 ? 1400 : 650, () => setGlitch(0));
    },
    [later, synth],
  );

  const buildCtx = useCallback(
    (): ScriptCtx | null => (snapshot ? { obs: snapshot, live: live.current, name: nameRef.current } : null),
    [snapshot, live],
  );

  const resolve = (text: Text, ctx: ScriptCtx) => (typeof text === "function" ? text(ctx) : text);

  const runFx = useCallback(
    (step: Extract<Step, { t: "fx" }>) => {
      switch (step.fx) {
        case "bird":
          setBirds((b) => [...b, { id: Date.now(), tag: step.arg === "tag" }]);
          later(900, () => synth.chirp());
          later(4600, () => setBirds((b) => b.slice(1)));
          break;
        case "glitch":
          triggerGlitch(1);
          break;
        case "bigGlitch":
          triggerGlitch(2);
          break;
        case "stability":
          setStability(Number(step.arg));
          break;
        case "world":
          setWorld(step.arg as WorldMode);
          synth.whoosh();
          break;
        case "walkEdge":
          setMoods((m) => ({ ...m, nova: "happy", ada: "worried" }));
          setNovaPose("edge");
          later(1300, () => {
            setNovaPose("hit");
            setWallFlash(true);
            setMoods((m) => ({ ...m, nova: "glitch" }));
            triggerGlitch(1);
            synth.thud();
          });
          later(1900, () => {
            setNovaPose("home");
            setWallFlash(false);
          });
          break;
        case "faceUser":
          facingRef.current = true;
          setFacing(true);
          setLines({ ada: null, nova: null });
          setMoods({ ada: "surprised", nova: "surprised" });
          triggerGlitch(1);
          synth.drone(true);
          break;
        case "panel":
          setPanel(true);
          break;
        case "reveal":
          setRevealed((r) => (r.includes(step.arg as RevealKey) ? r : [...r, step.arg as RevealKey]));
          break;
        case "zoomOut":
          setZoomed(true);
          synth.whoosh();
          break;
        case "shutdown":
          setOff(true);
          synth.drone(false);
          synth.powerDown();
          break;
      }
    },
    [later, synth, triggerGlitch],
  );

  // Step executor: runs once per program-counter move.
  useEffect(() => {
    if (!started) return;
    const step = stepsRef.current[pc.i];
    const ctx = buildCtx();
    if (!step || !ctx) return;
    const schedule = (ms: number) => {
      clearTimer();
      timerRef.current = setTimeout(next, ms / speedRef.current);
    };

    switch (step.t) {
      case "act":
        setActive(null);
        setLines({ ada: null, nova: null });
        setActNow(step.n);
        setActCard({ n: step.n, title: step.title, id: pc.n });
        synth.whoosh();
        schedule(2700);
        break;
      case "say":
      case "think": {
        const text = resolve(step.text, ctx);
        if (step.t === "say") setMoods((m) => ({ ...m, [step.who]: step.mood ?? "neutral" }));
        setActive({ who: step.who, kind: step.t, full: text, hold: false });
        setTyped(0);
        setLines((l) => ({ ...l, [step.who]: { kind: step.t, text } }));
        break;
      }
      case "choice":
      case "ask-name": {
        const text = resolve(step.text, ctx);
        setMoods((m) => ({ ...m, [step.who]: "neutral" }));
        setActive({ who: step.who, kind: "say", full: text, hold: true });
        setTyped(0);
        setLines((l) => ({ ...l, [step.who]: { kind: "say", text } }));
        break;
      }
      case "fx":
        setActive(null);
        runFx(step);
        schedule(step.wait ?? 700);
        break;
      case "if": {
        const branch = step.when(ctx) ? step.then : [];
        stepsRef.current.splice(pc.i, 1, ...branch);
        goto(pc.i);
        break;
      }
      case "end":
        setEnded(true);
        break;
    }
    // Only the program counter drives the executor.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pc.n, started]);

  // Typewriter + auto advance.
  useEffect(() => {
    if (!active) return;
    if (typed >= active.full.length) {
      clearTimer();
      if (active.hold) {
        const step = stepsRef.current[pc.i];
        if (step?.t === "choice") setChoice(step.options);
        if (step?.t === "ask-name") setAskName(true);
        return;
      }
      if (auto) {
        const ms = (active.kind === "think" ? 1300 : 1000) + active.full.length * 38;
        timerRef.current = setTimeout(next, ms / speedRef.current);
      }
      return;
    }
    const id = setTimeout(
      () => {
        setTyped((t) => t + 1);
        if (typed % 2 === 0 && active.full[typed] !== " ") synth.blip(active.who);
      },
      (active.kind === "think" ? 34 : 24) / speedRef.current,
    );
    return () => clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active, typed, auto]);

  const advance = useCallback(() => {
    if (!started || ended || off || choice || askName) return;
    if (active && typed < active.full.length) {
      setTyped(active.full.length);
      return;
    }
    const step = stepsRef.current[pc.i];
    if (step && (step.t === "say" || step.t === "think")) next();
  }, [started, ended, off, choice, askName, active, typed, pc.i, next]);

  useEffect(() => {
    if (!started) return;
    const onKey = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement | null)?.tagName === "INPUT") return;
      if (e.key === " " || e.key === "Enter" || e.key === "ArrowRight") {
        e.preventDefault();
        advance();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [started, advance]);

  useEffect(() => {
    const timers = fxTimers.current;
    return () => {
      clearTimer();
      timers.forEach(clearTimeout);
      synthRef.current?.dispose();
    };
  }, []);

  const start = useCallback(() => {
    stepsRef.current = buildScript(langRef.current);
    synth.unlock();
    synth.boot();
    setStarted(true);
    goto(0);
  }, [goto, synth]);

  useEffect(() => {
    if (skipBoot && snapshot && !started) start();
  }, [skipBoot, snapshot, started, start]);

  const choose = (opt: ChoiceOption) => {
    synth.select();
    setChoice(null);
    setActive(null);
    stepsRef.current.splice(pc.i + 1, 0, ...opt.reply);
    next();
  };

  const submitName = (skip: boolean) => {
    const clean = nameDraft.replace(/\s+/g, " ").trim().slice(0, 24);
    nameRef.current = skip || !clean ? null : clean;
    synth.select();
    setAskName(false);
    setActive(null);
    next();
  };

  const poke = (who: Who) => {
    if (!started || off) return;
    setPokes((p) => ({ ...p, [who]: p[who] + 1 }));
    const asides = ASIDES[langRef.current];
    const list = facingRef.current ? asides.pokeAfter[who] : asides.pokeBefore[who];
    showAside(who, pick(list), true);
  };

  const skip = () => {
    clearTimer();
    setActive(null);
    setChoice(null);
    setAskName(false);
    setOff(true);
    synth.drone(false);
    synth.powerDown();
    later(1500, () => setEnded(true));
  };

  const toggleMute = () => {
    const m = !muted;
    setMuted(m);
    synth.setMuted(m);
  };

  const toggleAuto = () => {
    setAuto(!auto);
  };

  const cycleSpeed = () => {
    const s = SPEEDS[(SPEEDS.indexOf(speed) + 1) % SPEEDS.length];
    speedRef.current = s;
    setSpeed(s);
  };

  if (!snapshot) return <div className="sim-root" />;

  if (ended) {
    return (
      <div className="sim-root">
        <EndingScreen snapshot={snapshot} live={live.current} name={nameRef.current} ui={ui} lang={lang} onRestart={onRestart} />
      </div>
    );
  }

  if (!started) {
    return (
      <div className="sim-root">
        <BootScreen
          ui={ui}
          lang={lang}
          onLang={(l) => {
            langRef.current = l;
            setLang(l);
            setLanguage(l);
          }}
          onStart={start}
        />
      </div>
    );
  }

  const stabilityTone = stability > 70 ? "ok" : stability > 35 ? "warn" : "bad";

  const renderAgent = (who: Who) => {
    const isActive = active?.who === who;
    const line = lines[who];
    const text = isActive && active ? active.full.slice(0, typed) : line?.text;
    const kind = isActive && active ? active.kind : line?.kind;
    const typing = isActive && active ? typed < active.full.length : false;
    const poseClass = who === "nova" ? `pose-${novaPose}` : "";
    return (
      <div className={`sim-agent sim-agent--${who} ${poseClass}`}>
        {text && (
          <div
            key={`${who}-${kind}-${line?.text}`}
            className={`sim-bubble sim-bubble--${kind} ${isActive ? "is-active" : "is-faded"}`}
          >
            <span className="sim-bubble__who">
              {NAMES[who]} {kind === "think" ? ui.thinks : ""}
            </span>
            <span className="sim-bubble__text">
              {text}
              {typing && <span className="sim-caret" />}
            </span>
          </div>
        )}
        {aside?.who === who && (
          <div key={aside.id} className="sim-aside">
            {aside.text}
          </div>
        )}
        <button
          type="button"
          className="sim-agent__hit"
          onClick={(e) => {
            e.stopPropagation();
            poke(who);
          }}
          aria-label={`${ui.poke} ${NAMES[who]}`}
        >
          <div key={pokes[who]} className={pokes[who] ? "sim-poke" : ""}>
            <Agent
              who={who}
              mood={moods[who]}
              talking={isActive && active?.kind === "say" && typing}
              thinking={isActive && active?.kind === "think"}
              facingUser={facing}
              glitching={glitch > 0 || (who === "nova" && novaPose === "hit")}
              liveRef={live}
              label={ui.agentLabel[who]}
            />
          </div>
        </button>
        <div className="sim-tag">
          <span>{NAMES[who]}</span>
          <small>{ui.roles[who]}</small>
        </div>
      </div>
    );
  };

  const subtitle = zoomed && active ? active : null;

  return (
    <div
      className={`sim-root ${glitch ? `glitch-${glitch}` : ""} ${facing ? "is-facing" : ""} ${zoomed ? "is-zoomed" : ""} ${off ? "is-off" : ""} ${choice || askName ? "has-prompt" : ""}`}
      onClick={advance}
    >
      <div className="sim-universe">
        <div className="sim-room" aria-hidden="true">
          <div className="sim-room__frame">
            <span>{ui.room.label}</span>
            <span>{ui.room.running}</span>
          </div>
          <p className="sim-room__caption">{ui.room.caption}</p>
        </div>

        <div className="sim-frame">
          <div className="sim-chrome" aria-hidden="true">
            <span className="sim-chrome__dots">
              <i />
              <i />
              <i />
            </span>
            <span className="sim-chrome__url">humanloop.cl/simulacion</span>
          </div>
          <WorldCanvas mode={world} />
          {birds.map((b) => (
            <div key={b.id} className="sim-bird" aria-hidden="true">
              <div className="sim-bird__bob">
                <svg viewBox="0 0 60 30" width="54" height="27">
                  <path className="sim-wing sim-wing--l" d="M30 16 Q18 2 2 8 Q16 10 30 18Z" fill="#1a0b26" />
                  <path className="sim-wing sim-wing--r" d="M30 16 Q42 2 58 8 Q44 10 30 18Z" fill="#1a0b26" />
                  <ellipse cx="30" cy="17" rx="6" ry="3" fill="#1a0b26" />
                </svg>
                {b.tag && <span className="sim-bird__tag">{ui.birdTag}</span>}
              </div>
            </div>
          ))}
          <div className={`sim-wall ${wallFlash ? "is-on" : ""}`} aria-hidden="true" />
          <div className="sim-stage">
            {renderAgent("ada")}
            {renderAgent("nova")}
          </div>
          <div className="sim-scan" aria-hidden="true" />
          <div className="sim-vignette" aria-hidden="true" />
        </div>
      </div>

      {glitch > 0 && <div className="sim-glitch-bars" aria-hidden="true" />}

      {actCard && (
        <div key={actCard.id} className="sim-act" aria-live="polite">
          <p className="sim-act__n">
            {ui.act} {ROMAN[actCard.n]}
          </p>
          <h2 className="sim-glitch-text" data-text={actCard.title}>
            {actCard.title}
          </h2>
        </div>
      )}

      <header className="sim-hud" onClick={(e) => e.stopPropagation()}>
        <div className="sim-hud__brand">
          <span className="sim-hud__dot" />
          <div>
            <p className="sim-hud__title">SIM_7.3</p>
            <p className="sim-hud__sub">
              {ui.hud.sub}
              {facing ? ui.hud.observers : ""}
            </p>
          </div>
          <div className={`sim-meter sim-meter--${stabilityTone}`}>
            <span>
              {ui.hud.stability} {stability}%
            </span>
            <div className="sim-meter__bar">
              <i style={{ width: `${stability}%` }} />
            </div>
          </div>
        </div>
        <div className="sim-hud__controls">
          <button type="button" className="sim-icon-btn" onClick={toggleMute} aria-label={muted ? ui.hud.unmute : ui.hud.mute}>
            {muted ? <VolumeX size={16} /> : <Volume2 size={16} />}
          </button>
          <button type="button" className="sim-icon-btn" onClick={toggleAuto} aria-label={auto ? ui.hud.pauseAuto : ui.hud.playAuto}>
            {auto ? <Pause size={16} /> : <Play size={16} />}
            <span>{auto ? ui.hud.auto : ui.hud.manual}</span>
          </button>
          <button type="button" className="sim-icon-btn" onClick={cycleSpeed} aria-label={ui.hud.speed}>
            <FastForward size={16} />
            <span>{speed}x</span>
          </button>
          <button type="button" className="sim-icon-btn" onClick={skip} aria-label={ui.hud.skipAria}>
            <SkipForward size={16} />
            <span>{ui.hud.skip}</span>
          </button>
        </div>
      </header>

      {panel && <ObserverPanel revealed={revealed} snapshot={snapshot} liveRef={live} ui={ui} lang={lang} />}

      {subtitle && (
        <div className="sim-subtitle">
          <b className={`is-${subtitle.who}`}>{NAMES[subtitle.who]}</b>
          <span className={subtitle.kind === "think" ? "is-think" : ""}>{subtitle.full.slice(0, typed)}</span>
        </div>
      )}

      {choice && (
        <div className="sim-choice" onClick={(e) => e.stopPropagation()}>
          {choice.map((opt) => (
            <button key={opt.label} type="button" className="sim-btn sim-btn--choice" onClick={() => choose(opt)}>
              {opt.label}
            </button>
          ))}
        </div>
      )}

      {askName && (
        <form
          className="sim-choice sim-choice--name"
          onClick={(e) => e.stopPropagation()}
          onSubmit={(e) => {
            e.preventDefault();
            submitName(false);
          }}
        >
          <label className="sim-choice__label" htmlFor="sim-name">
            {ui.name.label}
          </label>
          <div className="sim-choice__row">
            <input
              id="sim-name"
              className="sim-input"
              autoFocus
              autoComplete="off"
              maxLength={24}
              value={nameDraft}
              onChange={(e) => setNameDraft(e.target.value)}
              placeholder={ui.name.placeholder}
            />
            <button type="submit" className="sim-btn sim-btn--primary sim-btn--sm">
              <span>{ui.name.submit}</span>
            </button>
          </div>
          <button type="button" className="sim-link" onClick={() => submitName(true)}>
            {ui.name.skip}
          </button>
        </form>
      )}

      <footer className="sim-progress" aria-hidden="true">
        {ACTS[lang].map((a) => (
          <div key={a.n} className={`sim-progress__seg ${a.n < actNow ? "is-done" : a.n === actNow ? "is-now" : ""}`}>
            <i />
            <span>{a.title}</span>
          </div>
        ))}
        <p className="sim-progress__hint">{ui.progressHint}</p>
      </footer>
    </div>
  );
}

export default function SimulationExperience() {
  const [run, setRun] = useState(0);
  return <Simulation key={run} skipBoot={run > 0} onRestart={() => setRun((r) => r + 1)} />;
}
