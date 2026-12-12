"use client";

import { useState } from "react";
import { BellRing, Clock, Lightbulb, Lock, Play, Plug, Router, Video, type LucideIcon } from "lucide-react";
import type { content } from "@/content/en";

type SH = typeof content.smartHome;

interface VideoMeta {
  icon: LucideIcon;
  duration: string;
  level: "basic" | "intermediate";
  gradient: string;
  /** YouTube id once the video is published; null shows "coming soon". */
  youtubeId: string | null;
}

const VIDEO_META: Record<string, VideoMeta> = {
  "first-bulb": { icon: Lightbulb, duration: "3:40", level: "basic", gradient: "from-amber-500/40 to-orange-700/30", youtubeId: null },
  "smart-lock": { icon: Lock, duration: "8:15", level: "intermediate", gradient: "from-cyan-500/40 to-blue-800/30", youtubeId: null },
  cameras: { icon: Video, duration: "6:30", level: "basic", gradient: "from-sky-500/40 to-indigo-800/30", youtubeId: null },
  scenes: { icon: BellRing, duration: "4:50", level: "basic", gradient: "from-fuchsia-500/40 to-purple-800/30", youtubeId: null },
  zigbee: { icon: Router, duration: "7:20", level: "intermediate", gradient: "from-violet-500/40 to-indigo-900/30", youtubeId: null },
  energy: { icon: Plug, duration: "5:10", level: "basic", gradient: "from-emerald-500/40 to-teal-800/30", youtubeId: null },
};

export default function VideoTutorials({ t }: { t: SH }) {
  const v = t.videos;
  const [playing, setPlaying] = useState<string | null>(null);

  return (
    <section id="tutoriales" className="py-20 px-4 scroll-mt-20">
      <div className="max-w-7xl mx-auto">
        <span className="inline-block px-3 py-1 rounded-full bg-electric/15 border border-electric/30 text-electric-light text-[11px] font-mono tracking-[0.2em] mb-4">
          {v.badge}
        </span>
        <h2 className="text-3xl sm:text-4xl font-black text-text-primary mb-3">{v.title}</h2>
        <p className="text-text-secondary max-w-2xl mb-10">{v.subtitle}</p>

        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {v.items.map((item) => {
            const meta = VIDEO_META[item.id];
            if (!meta) return null;
            const Icon = meta.icon;
            const isPlaying = playing === item.id && meta.youtubeId;
            return (
              <article key={item.id} className="group rounded-2xl overflow-hidden border border-white/5 bg-surface-card/60 hover:border-secondary/30 transition-colors">
                <div className={`relative aspect-video bg-gradient-to-br ${meta.gradient}`}>
                  {isPlaying ? (
                    <iframe
                      className="absolute inset-0 w-full h-full"
                      src={`https://www.youtube-nocookie.com/embed/${meta.youtubeId}?autoplay=1`}
                      title={item.title}
                      allow="accelerometer; autoplay; encrypted-media; gyroscope; picture-in-picture"
                      allowFullScreen
                    />
                  ) : (
                    <button
                      type="button"
                      disabled={!meta.youtubeId}
                      onClick={() => setPlaying(item.id)}
                      aria-label={meta.youtubeId ? `${v.watch}: ${item.title}` : `${item.title} · ${v.soon}`}
                      className="absolute inset-0 w-full h-full flex items-center justify-center disabled:cursor-default"
                    >
                      <Icon className="absolute right-4 bottom-3 w-20 h-20 text-white/10" strokeWidth={1.2} />
                      <span className="w-14 h-14 rounded-full bg-black/40 backdrop-blur border border-white/20 flex items-center justify-center group-hover:scale-110 transition-transform">
                        <Play className="w-6 h-6 text-white ml-0.5" fill="currentColor" />
                      </span>
                      <span className="absolute left-3 top-3 px-2 py-0.5 rounded-md bg-black/50 text-[10px] font-mono text-white/90">
                        {v.levels[meta.level]}
                      </span>
                      <span className="absolute right-3 top-3 flex items-center gap-1 px-2 py-0.5 rounded-md bg-black/50 text-[10px] font-mono text-white/90">
                        <Clock className="w-3 h-3" />
                        {meta.duration}
                      </span>
                      {!meta.youtubeId && (
                        <span className="absolute left-3 bottom-3 px-2 py-0.5 rounded-md bg-accent/90 text-[10px] font-bold text-white uppercase tracking-wider">
                          {v.soon}
                        </span>
                      )}
                    </button>
                  )}
                </div>
                <div className="p-4">
                  <h3 className="text-sm font-bold text-text-primary mb-1">{item.title}</h3>
                  <p className="text-xs text-text-secondary leading-relaxed">{item.desc}</p>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
