"use client";

import { useEffect, useState, type RefObject } from "react";
import { currentTime } from "./script";
import type { LiveStats, ObserverSnapshot, RevealKey } from "./types";

interface Row {
  key: string;
  value: string;
}

export function observerRows(group: RevealKey, obs: ObserverSnapshot, live: LiveStats): Row[] {
  const seconds = Math.max(0, Math.round((Date.now() - live.startedAt) / 1000));
  switch (group) {
    case "cursor":
      return obs.touch
        ? [
            { key: "toques", value: live.clicks.toLocaleString("es") },
            { key: "tiempo_aqui", value: `${seconds} s` },
          ]
        : [
            { key: "cursor.movimientos", value: live.mouseMoves.toLocaleString("es") },
            { key: "cursor.posicion", value: `${Math.round(live.mouseX)}, ${Math.round(live.mouseY)}` },
            { key: "clics", value: live.clicks.toLocaleString("es") },
            { key: "tiempo_aqui", value: `${seconds} s` },
          ];
    case "time":
      return [{ key: "hora_local", value: currentTime() }];
    case "place":
      return [
        { key: "zona_horaria", value: obs.timezone },
        { key: "idioma", value: obs.language },
      ];
    case "device":
      return [
        { key: "navegador", value: obs.browser },
        { key: "sistema", value: obs.os },
        ...(obs.cores ? [{ key: "nucleos_cpu", value: String(obs.cores) }] : []),
        ...(obs.memory ? [{ key: "memoria_aprox", value: `${obs.memory} GB` }] : []),
        { key: "pantalla", value: `${obs.screenW}×${obs.screenH} @${obs.dpr}x` },
        { key: "ventana", value: `${live.viewportW}×${live.viewportH}` },
        ...(obs.connection ? [{ key: "conexion", value: obs.connection }] : []),
      ];
    case "theme":
      return [{ key: "modo_color", value: obs.darkMode ? "oscuro" : "claro" }];
    case "battery":
      return obs.battery
        ? [{ key: "bateria", value: `${obs.battery.level}%${obs.battery.charging ? " ⚡" : ""}` }]
        : [];
  }
}

interface PanelProps {
  revealed: RevealKey[];
  snapshot: ObserverSnapshot;
  liveRef: RefObject<LiveStats>;
}

export default function ObserverPanel({ revealed, snapshot, liveRef }: PanelProps) {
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
          <p className="sim-panel__title">VARIABLES DEL OBSERVADOR</p>
          <p className="sim-panel__sub">leídas desde tu navegador · solo en local</p>
        </div>
      </header>
      <ul className="sim-panel__rows">
        {revealed.length === 0 && <li className="sim-panel__empty">escaneando…</li>}
        {revealed.flatMap((group) =>
          observerRows(group, snapshot, live).map((row) => (
            <li key={row.key} className="sim-panel__row">
              <span className="sim-panel__key">observador.{row.key}</span>
              <span className="sim-panel__eq">=</span>
              <span className="sim-panel__val">{row.value}</span>
            </li>
          )),
        )}
      </ul>
    </aside>
  );
}
