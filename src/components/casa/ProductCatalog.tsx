"use client";

import { useState } from "react";
import { Plus } from "lucide-react";
import type { content } from "@/content/en";
import { CATEGORIES, CATEGORY_COLOR, PRODUCTS, countOf, formatCLP, type CategoryId, type HomeConfig, type ProductId } from "./catalog";
import { DEVICE_ICON } from "./icons";

type SH = typeof content.smartHome;

interface Props {
  t: SH;
  config: HomeConfig;
  onAdd: (product: ProductId) => void;
}

export default function ProductCatalog({ t, config, onAdd }: Props) {
  const c = t.catalog;
  const [filter, setFilter] = useState<CategoryId | "all">("all");
  const visible = PRODUCTS.filter((p) => filter === "all" || p.category === filter);

  return (
    <section id="tienda" className="py-20 px-4 scroll-mt-20 bg-surface-light/40">
      <div className="max-w-7xl mx-auto">
        <span className="inline-block px-3 py-1 rounded-full bg-accent/15 border border-accent/30 text-accent-light text-[11px] font-mono tracking-[0.2em] mb-4">
          {c.badge}
        </span>
        <h2 className="text-3xl sm:text-4xl font-black text-text-primary mb-3">{c.title}</h2>
        <p className="text-text-secondary max-w-2xl mb-8">{c.subtitle}</p>

        <div className="flex flex-wrap gap-2 mb-8">
          {(["all", ...CATEGORIES] as const).map((cat) => (
            <button
              key={cat}
              onClick={() => setFilter(cat)}
              aria-pressed={filter === cat}
              className={`px-3.5 py-1.5 rounded-full text-xs border transition-all ${
                filter === cat
                  ? "bg-text-primary text-surface border-text-primary"
                  : "border-white/10 text-text-secondary hover:text-text-primary hover:border-white/30"
              }`}
            >
              {t.categories[cat]}
            </button>
          ))}
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {visible.map((p) => {
            const Icon = DEVICE_ICON[p.icon];
            const color = CATEGORY_COLOR[p.category];
            const inHome = countOf(config, p.id);
            return (
              <article key={p.id} className="flex flex-col rounded-2xl border border-white/5 bg-surface-card/70 p-5 hover:border-white/15 transition-colors">
                <div className="flex items-start justify-between mb-4">
                  <span className="w-12 h-12 rounded-xl flex items-center justify-center" style={{ backgroundColor: `${color}1f`, color }}>
                    <Icon className="w-6 h-6" />
                  </span>
                  <span className="text-[10px] font-mono uppercase tracking-wider" style={{ color }}>
                    {t.categories[p.category]}
                  </span>
                </div>
                <h3 className="text-sm font-bold text-text-primary mb-1.5">{t.products[p.id].name}</h3>
                <p className="text-xs text-text-secondary leading-relaxed mb-4 flex-1">{t.products[p.id].desc}</p>
                <div className="flex items-end justify-between gap-2">
                  <div>
                    <p className="text-lg font-black font-mono text-text-primary">{formatCLP(p.price)}</p>
                    {inHome > 0 && (
                      <p className="text-[10px] font-mono text-secondary">
                        {inHome} {c.inHome}
                      </p>
                    )}
                  </div>
                  <button
                    onClick={() => onAdd(p.id)}
                    title={`${c.add} (${c.in} ${t.rooms[p.defaultRoom]})`}
                    className="flex items-center gap-1 rounded-lg bg-secondary/15 border border-secondary/30 px-3 py-2 text-xs font-semibold text-secondary hover:bg-secondary/25"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    {c.add}
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
