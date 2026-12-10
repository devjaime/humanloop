"use client";

import { useEffect, useState } from "react";
import type { Lang, UIStrings } from "./i18n";
import { observerRows } from "./ObserverPanel";
import type { LiveStats, ObserverSnapshot, RevealKey } from "./types";

interface EndingProps {
  snapshot: ObserverSnapshot;
  live: LiveStats;
  name: string | null;
  ui: UIStrings;
  lang: Lang;
  onRestart: () => void;
}

const GROUPS: RevealKey[] = ["time", "place", "device", "theme", "battery", "cursor"];

export default function EndingScreen({ snapshot, live, name, ui, lang, onRestart }: EndingProps) {
  const [wink, setWink] = useState(false);
  const [frozen] = useState(() => ({ ...live }));
  const e = ui.ending;

  useEffect(() => {
    const id = setTimeout(() => setWink(true), 9000);
    return () => clearTimeout(id);
  }, []);

  const rows = GROUPS.flatMap((g) => observerRows(g, snapshot, frozen, ui, lang));

  return (
    <div className="sim-ending">
      <div className="sim-ending__inner">
        <p className="sim-ending__kicker">{e.kicker}</p>
        <h2 className="sim-glitch-text sim-ending__title" data-text={e.title}>
          {e.title}
        </h2>

        <div className="sim-ending__copy">
          <p>
            <strong>{e.p1Strong}</strong>
            {e.p1}
          </p>
          <p>
            {e.p2a(name)}
            <strong>{e.p2Strong}</strong>
            {e.p2b}
          </p>
        </div>

        <section className="sim-ending__data" aria-label={e.dataTitle}>
          <p className="sim-ending__data-title">{e.dataTitle}</p>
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
            {e.moralA}
            <strong>HumanLoop</strong>
            {e.moralB}
            <em>{e.moralEm}</em>
            {e.moralC}
          </p>
        </div>

        <div className="sim-ending__actions">
          <button type="button" className="sim-btn sim-btn--primary" onClick={onRestart}>
            <span>{e.restart}</span>
          </button>
          <a className="sim-btn sim-btn--ghost" href="/">
            {e.back}
          </a>
        </div>

        <p className={`sim-ending__wink ${wink ? "is-on" : ""}`} aria-hidden={!wink}>
          {e.wink}
          <span className="sim-caret" />
        </p>
      </div>
    </div>
  );
}
