"use client";

import { useEffect, useRef, useState } from "react";
import type { LiveStats, ObserverEvent, ObserverSnapshot } from "./types";

type ExtendedNavigator = Navigator & {
  deviceMemory?: number;
  connection?: { effectiveType?: string };
  userAgentData?: { platform?: string };
  brave?: unknown;
  getBattery?: () => Promise<BatteryLike>;
};

interface BatteryLike extends EventTarget {
  level: number;
  charging: boolean;
}

const IDLE_MS = 20000;

function detectBrowser(ua: string, nav: ExtendedNavigator): string {
  if (nav.brave) return "Brave";
  if (/Edg\//.test(ua)) return "Edge";
  if (/OPR\//.test(ua)) return "Opera";
  if (/Firefox\//.test(ua)) return "Firefox";
  if (/Chrome\//.test(ua)) return "Chrome";
  if (/Safari\//.test(ua)) return "Safari";
  return "un navegador misterioso";
}

function detectOs(ua: string, nav: ExtendedNavigator): string {
  const platform = nav.userAgentData?.platform ?? "";
  if (/iPhone|iPad|iPod/.test(ua)) return "iOS";
  if (/Android/.test(ua) || platform === "Android") return "Android";
  if (/Mac OS X/.test(ua) || platform === "macOS") return "macOS";
  if (/Windows/.test(ua) || platform === "Windows") return "Windows";
  if (/Linux/.test(ua) || platform === "Linux") return "Linux";
  return "un sistema desconocido";
}

function readSnapshot(): ObserverSnapshot {
  const nav = navigator as ExtendedNavigator;
  const ua = nav.userAgent;
  const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone || "desconocida";
  const cityPart = timezone.includes("/") ? timezone.split("/").pop() : null;
  const language = nav.language || "es";
  let languageName = language;
  try {
    languageName = new Intl.DisplayNames(["es"], { type: "language" }).of(language) ?? language;
  } catch {
    // Intl.DisplayNames is not available everywhere; the raw tag is good enough.
  }
  return {
    timezone,
    city: cityPart ? cityPart.replace(/_/g, " ") : null,
    language,
    languageName,
    browser: detectBrowser(ua, nav),
    os: detectOs(ua, nav),
    screenW: window.screen.width,
    screenH: window.screen.height,
    dpr: Math.round(window.devicePixelRatio * 100) / 100,
    cores: nav.hardwareConcurrency || null,
    memory: nav.deviceMemory ?? null,
    darkMode: window.matchMedia("(prefers-color-scheme: dark)").matches,
    touch: window.matchMedia("(pointer: coarse)").matches,
    connection: nav.connection?.effectiveType ?? null,
    battery: null,
  };
}

/**
 * Reads what the browser exposes without asking for permissions.
 * Everything stays in memory on the client: nothing is stored or sent.
 */
export function useObserver(onEvent: (e: ObserverEvent) => void) {
  const [snapshot, setSnapshot] = useState<ObserverSnapshot | null>(null);
  const live = useRef<LiveStats>({
    startedAt: 0,
    mouseMoves: 0,
    clicks: 0,
    mouseX: 0,
    mouseY: 0,
    viewportW: 0,
    viewportH: 0,
    lastActivity: 0,
  });
  const onEventRef = useRef(onEvent);

  useEffect(() => {
    onEventRef.current = onEvent;
  });

  useEffect(() => {
    const now = Date.now();
    const l = live.current;
    l.startedAt = now;
    l.lastActivity = now;
    l.viewportW = window.innerWidth;
    l.viewportH = window.innerHeight;
    l.mouseX = window.innerWidth / 2;
    l.mouseY = window.innerHeight / 2;
    setSnapshot(readSnapshot());

    const nav = navigator as ExtendedNavigator;
    let battery: BatteryLike | null = null;
    const syncBattery = () => {
      if (!battery) return;
      const b = battery;
      setSnapshot((s) => (s ? { ...s, battery: { level: Math.round(b.level * 100), charging: b.charging } } : s));
    };
    nav
      .getBattery?.()
      .then((b) => {
        battery = b;
        syncBattery();
        b.addEventListener("levelchange", syncBattery);
        b.addEventListener("chargingchange", syncBattery);
      })
      .catch(() => {
        // Battery API blocked or unsupported: the script simply skips it.
      });

    const onMove = (e: PointerEvent) => {
      l.mouseMoves += 1;
      l.mouseX = e.clientX;
      l.mouseY = e.clientY;
      l.lastActivity = Date.now();
    };
    const onDown = () => {
      l.clicks += 1;
      l.lastActivity = Date.now();
    };
    const onKey = () => {
      l.lastActivity = Date.now();
    };

    let resizeTimer: ReturnType<typeof setTimeout> | undefined;
    const onResize = () => {
      l.viewportW = window.innerWidth;
      l.viewportH = window.innerHeight;
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(() => {
        onEventRef.current({ type: "resize", w: window.innerWidth, h: window.innerHeight });
      }, 350);
    };

    let hiddenAt = 0;
    const onVisibility = () => {
      if (document.hidden) {
        hiddenAt = Date.now();
        return;
      }
      if (hiddenAt) {
        const seconds = Math.round((Date.now() - hiddenAt) / 1000);
        hiddenAt = 0;
        l.lastActivity = Date.now();
        if (seconds >= 2) onEventRef.current({ type: "return", seconds });
      }
    };

    const onOut = (e: MouseEvent) => {
      if (!e.relatedTarget && e.clientY <= 4) onEventRef.current({ type: "leave" });
    };

    let idleFired = false;
    const idleTimer = setInterval(() => {
      const idle = Date.now() - l.lastActivity > IDLE_MS;
      if (idle && !idleFired && !document.hidden) {
        idleFired = true;
        onEventRef.current({ type: "idle" });
      }
      if (!idle) idleFired = false;
    }, 2000);

    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("pointerdown", onDown, { passive: true });
    window.addEventListener("keydown", onKey);
    window.addEventListener("resize", onResize);
    document.addEventListener("visibilitychange", onVisibility);
    document.addEventListener("mouseout", onOut);

    return () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerdown", onDown);
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("resize", onResize);
      document.removeEventListener("visibilitychange", onVisibility);
      document.removeEventListener("mouseout", onOut);
      clearInterval(idleTimer);
      clearTimeout(resizeTimer);
      if (battery) {
        battery.removeEventListener("levelchange", syncBattery);
        battery.removeEventListener("chargingchange", syncBattery);
      }
    };
  }, []);

  return { snapshot, live };
}
