"use client";

import { useRef } from "react";
import { useLanguage } from "@/context/LanguageContext";
import Agent from "@/components/simulacion/Agent";
import type { LiveStats } from "@/components/simulacion/types";
import "@/app/simulacion/simulacion.css";

export default function SimulationTeaser() {
  const { t } = useLanguage();
  const s = t.simulationTeaser;
  const liveRef = useRef<LiveStats>({
    startedAt: 0,
    mouseMoves: 0,
    clicks: 0,
    mouseX: 0,
    mouseY: 0,
    viewportW: 0,
    viewportH: 0,
    lastActivity: 0,
  });

  return (
    <section id="simulation" className="py-16 sm:py-20 px-4">
      <a
        href="/simulacion"
        className="group relative block max-w-6xl mx-auto overflow-hidden rounded-3xl border border-electric/30 hover:border-neon-pink/60 transition-colors"
      >
        {/* synthwave backdrop */}
        <div className="absolute inset-0 bg-gradient-to-b from-[#070417] via-[#2a0f45] to-[#7a1f5c]" />
        <div className="absolute left-1/2 bottom-[38%] w-56 h-56 sm:w-72 sm:h-72 -translate-x-1/2 translate-y-1/2 rounded-full bg-gradient-to-b from-[#ffe7a0] via-[#ff8a4c] to-[#ff3d8b] opacity-80 blur-[1px]" />
        <div
          className="absolute inset-x-0 bottom-0 h-[38%] bg-[#0b0416]"
          style={{
            backgroundImage:
              "linear-gradient(rgba(236,72,153,0.45) 1px, transparent 1px), linear-gradient(90deg, rgba(236,72,153,0.35) 1px, transparent 1px)",
            backgroundSize: "100% 22px, 48px 100%",
          }}
        />
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_50%_55%,rgba(5,3,13,0.7),transparent_62%)]" />
        <div className="absolute inset-0 bg-[repeating-linear-gradient(to_bottom,rgba(255,255,255,0.03)_0_1px,transparent_1px_3px)]" />

        <div className="relative grid lg:grid-cols-[1fr_1.8fr_1fr] items-end gap-6 px-6 sm:px-10 pt-12 pb-8">
          <div className="hidden lg:block w-44 xl:w-52 justify-self-center">
            <Agent who="ada" mood="worried" talking={false} thinking facingUser={false} glitching={false} liveRef={liveRef} />
          </div>

          <div className="text-center pb-6 lg:pb-16 [text-shadow:0_2px_18px_rgba(5,3,13,0.9)]">
            <span className="inline-block px-4 py-1.5 rounded-full bg-black/40 border border-neon-pink/40 text-neon-pink text-xs font-mono tracking-[0.2em] mb-5">
              {s.badge}
            </span>
            <h2 className="text-3xl sm:text-4xl xl:text-5xl font-black leading-tight mb-5">
              <span className="text-white">{s.title1} </span>
              <span className="bg-gradient-to-r from-secondary via-electric-light to-neon-pink bg-clip-text text-transparent">
                {s.titleHighlight}
              </span>
            </h2>
            <p className="text-text-primary/85 max-w-xl mx-auto mb-7">{s.description}</p>
            <span className="inline-flex items-center gap-2 px-7 py-3 rounded-xl font-bold text-primary bg-gradient-to-r from-secondary via-electric-light to-neon-pink shadow-lg shadow-electric/30 group-hover:shadow-neon-pink/40 group-hover:-translate-y-0.5 transition-all">
              {s.cta} →
            </span>
            <p className="mt-4 text-[11px] font-mono text-text-secondary">{s.note}</p>
          </div>

          <div className="hidden lg:block w-44 xl:w-52 justify-self-center">
            <Agent who="nova" mood="surprised" talking={false} thinking={false} facingUser={false} glitching={false} liveRef={liveRef} />
          </div>
        </div>
      </a>
    </section>
  );
}
