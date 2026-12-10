"use client";

import { useEffect, useRef } from "react";
import type { WorldMode } from "./types";

const GLYPHS = "01アイウエオカキクケコサシスセソタチツテト<>{}=+*/;$#λΔ".split("");

interface Star {
  x: number;
  y: number;
  r: number;
  a: number;
  sp: number;
  ph: number;
}

function seeded(seed: number) {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

/**
 * The "world" of the simulation: a synthwave sunset that can dissolve into
 * falling code. Drawn on canvas with requestAnimationFrame.
 */
export default function WorldCanvas({ mode }: { mode: WorldMode }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const modeRef = useRef(mode);

  useEffect(() => {
    modeRef.current = mode;
  }, [mode]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const rain = document.createElement("canvas");
    const rctx = rain.getContext("2d");
    if (!rctx) return;

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let w = 0;
    let h = 0;
    let raf = 0;
    let stars: Star[] = [];
    let ridgeFar: number[] = [];
    let ridgeNear: number[] = [];
    let drops: number[] = [];
    const fontSize = 16;
    let mix = modeRef.current === "code" ? 1 : 0;
    let grid = 0;
    let rainAcc = 0;
    let last = performance.now();
    const start = last;

    const ridge = (count: number, amp: number, seed: number) => {
      const rnd = seeded(seed);
      const pts: number[] = [];
      let v = 0.5;
      for (let i = 0; i <= count; i++) {
        v += (rnd() - 0.5) * 0.5;
        v = Math.max(0.1, Math.min(1, v));
        pts.push(v * amp);
      }
      return pts;
    };

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = canvas.clientWidth;
      h = canvas.clientHeight;
      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      rain.width = w;
      rain.height = h;
      const rnd = seeded(7);
      const count = Math.floor((w * h) / 6500);
      stars = Array.from({ length: count }, () => ({
        x: rnd() * w,
        y: rnd() * h * 0.58,
        r: rnd() < 0.85 ? 1 : 2,
        a: 0.3 + rnd() * 0.7,
        sp: 0.6 + rnd() * 2.2,
        ph: rnd() * Math.PI * 2,
      }));
      ridgeFar = ridge(28, h * 0.13, 3);
      ridgeNear = ridge(18, h * 0.09, 11);
      drops = Array.from({ length: Math.ceil(w / fontSize) }, () => Math.random() * -60);
    };

    const drawRidge = (pts: number[], horizon: number, color: string) => {
      ctx.beginPath();
      ctx.moveTo(0, horizon);
      const step = w / (pts.length - 1);
      pts.forEach((p, i) => ctx.lineTo(i * step, horizon - p));
      ctx.lineTo(w, horizon);
      ctx.closePath();
      ctx.fillStyle = color;
      ctx.fill();
    };

    const frame = (now: number) => {
      const dt = Math.min(64, now - last) / 1000;
      last = now;
      const t = (now - start) / 1000;
      const target = modeRef.current === "code" ? 1 : 0;
      mix += (target - mix) * Math.min(1, dt * 0.9);
      const horizon = h * 0.6;
      const cx = w / 2;

      // sky
      const sky = ctx.createLinearGradient(0, 0, 0, horizon);
      sky.addColorStop(0, "#070417");
      sky.addColorStop(0.5, "#251041");
      sky.addColorStop(0.82, "#6d1d5b");
      sky.addColorStop(1, "#ff7a45");
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, w, horizon);

      for (const s of stars) {
        const a = s.a * (0.55 + 0.45 * Math.sin(t * s.sp + s.ph));
        ctx.fillStyle = `rgba(255,255,255,${(a * (1 - mix * 0.6)).toFixed(3)})`;
        ctx.fillRect(s.x, s.y, s.r, s.r);
      }

      // sun glow + sun
      const r = Math.min(w, h) * 0.17;
      const cy = horizon - r * 0.32;
      const glow = ctx.createRadialGradient(cx, cy, r * 0.6, cx, cy, r * 2.6);
      glow.addColorStop(0, "rgba(255,120,90,0.35)");
      glow.addColorStop(1, "rgba(255,120,90,0)");
      ctx.fillStyle = glow;
      ctx.fillRect(cx - r * 3, cy - r * 3, r * 6, r * 6);

      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.clip();
      const sun = ctx.createLinearGradient(0, cy - r, 0, cy + r);
      sun.addColorStop(0, "#ffe7a0");
      sun.addColorStop(0.5, "#ff8a4c");
      sun.addColorStop(1, "#ff3d8b");
      ctx.fillStyle = sun;
      ctx.fillRect(cx - r, cy - r, r * 2, r * 2);
      ctx.fillStyle = sky;
      const gap = r * 0.14;
      const scroll = reduced ? 0 : (t * 6) % gap;
      for (let k = 0; k < 8; k++) {
        const y = cy - gap * 0.5 + k * gap + scroll;
        ctx.fillRect(cx - r, y, r * 2, 2 + k * 2.2);
      }
      ctx.restore();

      drawRidge(ridgeFar, horizon, "#2a0f3d");
      drawRidge(ridgeNear, horizon, "#170827");

      // ground + perspective grid
      ctx.fillStyle = "#0b0416";
      ctx.fillRect(0, horizon, w, h - horizon);
      grid = reduced ? 0 : (grid + dt * 0.28) % 1;
      const rows = 16;
      for (let i = 0; i < rows; i++) {
        const p = (i + grid) / rows;
        const y = horizon + (h - horizon) * Math.pow(p, 2.4);
        ctx.strokeStyle = `rgba(236,72,153,${(0.12 + p * 0.55).toFixed(3)})`;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(w, y);
        ctx.stroke();
      }
      const cols = 22;
      for (let j = -cols; j <= cols; j++) {
        ctx.strokeStyle = "rgba(236,72,153,0.35)";
        ctx.beginPath();
        ctx.moveTo(cx + j * (w / cols) * 0.12, horizon);
        ctx.lineTo(cx + j * (w / cols) * 2.2, h);
        ctx.stroke();
      }
      const line = ctx.createLinearGradient(0, 0, w, 0);
      line.addColorStop(0, "rgba(255,138,76,0)");
      line.addColorStop(0.5, "rgba(255,170,120,0.9)");
      line.addColorStop(1, "rgba(255,138,76,0)");
      ctx.fillStyle = line;
      ctx.fillRect(0, horizon - 1, w, 2);

      // code layer
      if (mix > 0.01) {
        rainAcc += dt;
        if (rainAcc > (reduced ? 0.12 : 0.045)) {
          rainAcc = 0;
          rctx.fillStyle = "rgba(0,8,6,0.14)";
          rctx.fillRect(0, 0, w, h);
          rctx.font = `${fontSize}px "JetBrains Mono", monospace`;
          for (let i = 0; i < drops.length; i++) {
            const ch = GLYPHS[(Math.random() * GLYPHS.length) | 0];
            const y = drops[i] * fontSize;
            rctx.fillStyle = Math.random() > 0.94 ? "#e0fffb" : "#22d3ee";
            rctx.fillText(ch, i * fontSize, y);
            if (y > h && Math.random() > 0.975) drops[i] = 0;
            drops[i] += 1;
          }
        }
        ctx.globalAlpha = mix;
        ctx.fillStyle = "rgba(1,8,10,0.84)";
        ctx.fillRect(0, 0, w, h);
        ctx.drawImage(rain, 0, 0, w, h);
        ctx.strokeStyle = "rgba(34,211,238,0.12)";
        ctx.lineWidth = 1;
        const cell = 56;
        ctx.beginPath();
        for (let x = (cx % cell); x < w; x += cell) {
          ctx.moveTo(x, 0);
          ctx.lineTo(x, horizon);
        }
        for (let y = horizon; y > 0; y -= cell) {
          ctx.moveTo(0, y);
          ctx.lineTo(w, y);
        }
        ctx.stroke();
        for (let i = 0; i < rows; i++) {
          const p = (i + grid) / rows;
          const y = horizon + (h - horizon) * Math.pow(p, 2.4);
          ctx.strokeStyle = `rgba(34,211,238,${(0.1 + p * 0.5).toFixed(3)})`;
          ctx.beginPath();
          ctx.moveTo(0, y);
          ctx.lineTo(w, y);
          ctx.stroke();
        }
        for (let j = -cols; j <= cols; j++) {
          ctx.strokeStyle = "rgba(34,211,238,0.3)";
          ctx.beginPath();
          ctx.moveTo(cx + j * (w / cols) * 0.12, horizon);
          ctx.lineTo(cx + j * (w / cols) * 2.2, h);
          ctx.stroke();
        }
        ctx.globalAlpha = 1;
      }

      raf = requestAnimationFrame(frame);
    };

    resize();
    window.addEventListener("resize", resize);
    raf = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", resize);
    };
  }, []);

  return <canvas ref={canvasRef} className="sim-canvas" aria-hidden="true" />;
}
