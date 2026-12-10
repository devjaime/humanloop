"use client";

import { useEffect, useState, type RefObject } from "react";
import type { Lang, UIStrings } from "./i18n";
import { currentTime } from "./script";
import type { LiveStats, ObserverSnapshot, RevealKey } from "./types";

interface Row {
  key: string;
  value: string;
}

export function observerRows(
  group: RevealKey,
  obs: ObserverSnapshot,
  live: LiveStats,
  ui: UIStrings,
  lang: Lang,
): Row[] {
  const k = ui.panel.keys;
  const seconds = Math.max(0, Math.round((Date.now() - live.startedAt) / 1000));
  const n = (v: number) => v.toLocaleString(lang);
  switch (group) {
    case "cursor":
      return obs.touch
        ? [
            { key: k.taps, value: n(live.clicks) },
            { key: k.timeHere, value: `${seconds} s` },
          ]
        : [
            { key: k.cursorMoves, value: n(live.mouseMoves) },
            { key: k.cursorPos, value: `${Math.round(live.mouseX)}, ${Math.round(live.mouseY)}` },
            { key: k.clicks, value: n(live.clicks) },
            { key: k.timeHere, value: `${seconds} s` },
          ];
    case "time":
      return [{ key: k.localTime, value: currentTime(lang) }];
    case "place":
      return [
        { key: k.timezone, value: obs.timezone },
        { key: k.language, value: obs.language },
      ];
    case "device":
      return [
        { key: k.browser, value: obs.browser ?? "?" },
        { key: k.os, value: obs.os ?? "?" },
        ...(obs.cores ? [{ key: k.cores, value: String(obs.cores) }] : []),
        ...(obs.memory ? [{ key: k.memory, value: `${obs.memory} GB` }] : []),
        { key: k.screen, value: `${obs.screenW}×${obs.screenH} @${obs.dpr}x` },
        { key: k.viewport, value: `${live.viewportW}×${live.viewportH}` },
        ...(obs.connection ? [{ key: k.connection, value: obs.connection }] : []),
      ];
    case "theme":
      return [{ key: k.colorMode, value: obs.darkMode ? ui.panel.dark : ui.panel.light }];
    case "battery":
      return obs.battery
        ? [{ key: k.battery, value: `${obs.battery.level}%${obs.battery.charging ? " ⚡" : ""}` }]
        : [];
  }
}

interface PanelProps {
  revealed: RevealKey[];
  snapshot: ObserverSnapshot;
  liveRef: RefObject<LiveStats>;
  ui: UIStrings;
  lang: Lang;
}

export default function ObserverPanel({ revealed, snapshot, liveRef, ui, lang }: PanelProps) {
  const [, setTick] = useState(0);

  useEffect(() => {
    const id = setInterval(() => setTick((t) => t + 1), 250);
    return () => clearInterval(id);
  }, []);

  const live = liveRef.current;
  if (!live) return null;

  return (
    <aside className="sim-panel" aria-live="polite">
      <header className="sim-panel__head">
        <span className="sim-rec" aria-hidden="true" />
        <div>
          <p className="sim-panel__title">{ui.panel.title}</p>
          <p className="sim-panel__sub">{ui.panel.sub}</p>
        </div>
      </header>
      <ul className="sim-panel__rows">
        {revealed.length === 0 && <li className="sim-panel__empty">{ui.panel.empty}</li>}
        {revealed.flatMap((group) =>
          observerRows(group, snapshot, live, ui, lang).map((row) => (
            <li key={row.key} className="sim-panel__row">
              <span className="sim-panel__key">
                {ui.panel.prefix}.{row.key}
              </span>
              <span className="sim-panel__eq">=</span>
              <span className="sim-panel__val">{row.value}</span>
            </li>
          )),
        )}
      </ul>
    </aside>
  );
}
