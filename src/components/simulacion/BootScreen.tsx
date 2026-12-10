"use client";

import { useEffect, useState } from "react";
import type { Lang, UIStrings } from "./i18n";

interface BootProps {
  ui: UIStrings;
  lang: Lang;
  onLang: (lang: Lang) => void;
  onStart: () => void;
}

export default function BootScreen({ ui, lang, onLang, onStart }: BootProps) {
  const [ready, setReady] = useState(false);
  const lines = ui.boot.lines;

  useEffect(() => {
    const id = setTimeout(() => setReady(true), lines.length * 380 + 500);
    return () => clearTimeout(id);
  }, [lines.length]);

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
        {lines.map((line, i) => (
          <p
            key={`${lang}-${line}`}
            className={`sim-boot__line ${i === lines.length - 1 ? "is-alert" : ""}`}
            style={{ animationDelay: `${i * 380}ms` }}
          >
            {line}
          </p>
        ))}
      </div>

      <div className="sim-lang" role="group" aria-label="Language / Idioma">
        {(["es", "en"] as Lang[]).map((l) => (
          <button
            key={l}
            type="button"
            className={`sim-lang__btn ${lang === l ? "is-on" : ""}`}
            onClick={() => onLang(l)}
            aria-pressed={lang === l}
          >
            {l.toUpperCase()}
          </button>
        ))}
      </div>

      <div className={`sim-boot__hero ${ready ? "is-ready" : ""}`}>
        <p className="sim-boot__kicker">{ui.boot.kicker}</p>
        <h1 key={lang} className="sim-glitch-text" data-text={ui.boot.title}>
          {ui.boot.title}
        </h1>
        <p className="sim-boot__lead">{ui.boot.lead}</p>
        <button type="button" className="sim-btn sim-btn--primary" onClick={onStart} disabled={!ready}>
          <span>{ui.boot.start}</span>
        </button>
        <p className="sim-boot__hint">{ui.boot.hint}</p>
      </div>
    </div>
  );
}
