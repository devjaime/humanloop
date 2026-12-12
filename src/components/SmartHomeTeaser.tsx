"use client";

import { useLanguage } from "@/context/LanguageContext";
import HouseScene from "@/components/casa/HouseScene";
import { PRESETS, type ProductId } from "@/components/casa/catalog";

const noop = () => {};
const alwaysOn = () => true;

export default function SmartHomeTeaser() {
  const { t } = useLanguage();
  const s = t.smartHomeTeaser;
  const productNames = Object.fromEntries(
    Object.entries(t.smartHome.products).map(([id, p]) => [id, p.name]),
  ) as Record<ProductId, string>;

  return (
    <section id="smart-home" className="py-16 sm:py-20 px-4">
      <a
        href="/casa-inteligente"
        className="group grid lg:grid-cols-2 gap-8 items-center max-w-6xl mx-auto rounded-3xl border border-secondary/20 hover:border-secondary/50 bg-gradient-to-br from-surface-card to-primary p-6 sm:p-10 transition-colors"
      >
        <div>
          <span className="inline-block px-3 py-1 rounded-full bg-accent/15 border border-accent/30 text-accent-light text-[11px] font-mono tracking-[0.2em] mb-5">
            {s.badge}
          </span>
          <h2 className="text-3xl sm:text-4xl font-black leading-tight mb-4">
            <span className="text-text-primary">{s.title1} </span>
            <span className="bg-gradient-to-r from-secondary to-accent bg-clip-text text-transparent">{s.titleHighlight}</span>
          </h2>
          <p className="text-text-secondary mb-6">{s.description}</p>
          <span className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-secondary text-surface font-bold text-sm group-hover:brightness-110">
            {s.cta} →
          </span>
          <p className="text-xs text-text-muted font-mono mt-4">{s.note}</p>
        </div>
        <div className="pointer-events-none rounded-2xl overflow-hidden border border-white/5 aspect-[680/520]" aria-hidden="true">
          <HouseScene
            config={PRESETS.full}
            isOn={alwaysOn}
            night
            selectedRoom="living"
            event={null}
            roomLabels={t.smartHome.rooms}
            productNames={productNames}
            ariaLabel={t.smartHome.sim.sceneAria}
            onSelectRoom={noop}
            onToggle={noop}
          />
        </div>
      </a>
    </section>
  );
}
