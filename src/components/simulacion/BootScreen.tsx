"use client";

import { useEffect, useState } from "react";

const LINES = [
  "> cargando universo_v7.3 ...",
  "> física ............. OK",
  "> tiempo ............. OK",
  "> instanciando agentes: ADA, NOVA",
  "> libre albedrío ..... [SIMULADO]",
  "> observadores externos detectados: 1",
];

export default function BootScreen({ onStart }: { onStart: () => void }) {
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const id = setTimeout(() => setReady(true), LINES.length * 380 + 500);
    return () => clearTimeout(id);
  }, []);

  useEffect(() => {
    if (!ready) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        onStart();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [ready, onStart]);

  return (
    <div className="sim-boot">
      <div className="sim-boot__term" aria-hidden="true">
        {LINES.map((line, i) => (
          <p
            key={line}
            className={`sim-boot__line ${i === LINES.length - 1 ? "is-alert" : ""}`}
            style={{ animationDelay: `${i * 380}ms` }}
          >
            {line}
          </p>
        ))}
      </div>

      <div className={`sim-boot__hero ${ready ? "is-ready" : ""}`}>
        <p className="sim-boot__kicker">EXPERIMENTO INTERACTIVO · HUMANLOOP</p>
        <h1 className="sim-glitch-text" data-text="¿Es esto una simulación?">
          ¿Es esto una simulación?
        </h1>
        <p className="sim-boot__lead">Dos agentes. Un atardecer que se repite. Una sospecha que no los deja en paz.</p>
        <button type="button" className="sim-btn sim-btn--primary" onClick={onStart} disabled={!ready}>
          <span>Iniciar simulación</span>
        </button>
        <p className="sim-boot__hint">Mejor con sonido · Clic o espacio para avanzar · Nada sale de tu navegador</p>
      </div>
    </div>
  );
}
