"use client";

import { useEffect, useState } from "react";
import { observerRows } from "./ObserverPanel";
import type { LiveStats, ObserverSnapshot, RevealKey } from "./types";

interface EndingProps {
  snapshot: ObserverSnapshot;
  live: LiveStats;
  name: string | null;
  onRestart: () => void;
}

const GROUPS: RevealKey[] = ["time", "place", "device", "theme", "battery", "cursor"];

export default function EndingScreen({ snapshot, live, name, onRestart }: EndingProps) {
  const [wink, setWink] = useState(false);
  const [frozen] = useState(() => ({ ...live }));

  useEffect(() => {
    const id = setTimeout(() => setWink(true), 9000);
    return () => clearTimeout(id);
  }, []);

  const rows = GROUPS.flatMap((g) => observerRows(g, snapshot, frozen));

  return (
    <div className="sim-ending">
      <div className="sim-ending__inner">
        <p className="sim-ending__kicker">SIMULACIÓN FINALIZADA</p>
        <h2 className="sim-glitch-text sim-ending__title" data-text="Fin del experimento">
          Fin del experimento
        </h2>

        <div className="sim-ending__copy">
          <p>
            <strong>ADA y NOVA no son conscientes.</strong> No se dieron cuenta de nada: son un guion, unas
            animaciones y unas cuantas líneas de JavaScript. Aun así, por un momento, parecía que te estaban mirando.
          </p>
          <p>
            Todo lo que &ldquo;sabían&rdquo; de ti{name ? `, ${name},` : ""} lo leyeron de tu navegador mientras
            mirabas, sin pedir ningún permiso. <strong>Se quedó aquí:</strong> no guardamos ni enviamos nada a ningún
            servidor. Al cerrar esta pestaña, desaparece.
          </p>
        </div>

        <section className="sim-ending__data" aria-label="Lo que tu navegador nos contó">
          <p className="sim-ending__data-title">Lo que tu navegador nos contó</p>
          <ul>
            {rows.map((row) => (
              <li key={row.key}>
                <span>{row.key.replace(/_/g, " ").replace("cursor.", "cursor · ")}</span>
                <strong>{row.value}</strong>
              </li>
            ))}
          </ul>
        </section>

        <div className="sim-ending__moral">
          <p>
            Este es un experimento de <strong>HumanLoop</strong> sobre dos ideas: cuánto revela un navegador sin que
            lo notes, y lo fácil que es que una máquina <em>parezca</em> darse cuenta. Por eso creemos que, cuando la
            IA actúa, un humano debe seguir en el loop.
          </p>
        </div>

        <div className="sim-ending__actions">
          <button type="button" className="sim-btn sim-btn--primary" onClick={onRestart}>
            <span>Reiniciar simulación</span>
          </button>
          <a className="sim-btn sim-btn--ghost" href="/">
            Volver a HumanLoop
          </a>
        </div>

        <p className={`sim-ending__wink ${wink ? "is-on" : ""}`} aria-hidden={!wink}>
          psst… seguimos aquí. — N &amp; A<span className="sim-caret" />
        </p>
      </div>
    </div>
  );
}
