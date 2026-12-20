"use client";

import { useEffect, useRef } from "react";
import { COMUNAS, comunaById, operatorById } from "@/lib/hire/catalog";
import type { CandidateView } from "@/lib/hire/agent";
import type { Contract } from "@/lib/hire/types";
import { Portrait } from "./OperatorAvatar";
import { TIMING } from "./useHire";

interface Props {
  searching: boolean;
  candidates: CandidateView[];
  declined: string[];
  comuna: string | null;
  picked: string | null;
  contract: Contract | null;
  placeLabel: string;
  ariaLabel: string;
}

const PIN = 17;

/** Pins sit beside the centre of their comuna so they never cover the destination. */
const pinPosition = (operatorId: string) => {
  const base = comunaById(operatorById(operatorId)!.comuna)!;
  return { x: base.x - 30, y: base.y + 24 };
};

/** A route that turns at street corners instead of flying straight. */
function routePath(from: { x: number; y: number }, to: { x: number; y: number }) {
  const mid = (from.x + to.x) / 2;
  const bend = (a: number, b: number) => Math.sign(b - a) * Math.min(8, Math.abs(b - a) / 2);
  const dx = bend(from.x, to.x);
  const dy = bend(from.y, to.y);
  return `M${from.x} ${from.y}H${mid - dx}Q${mid} ${from.y} ${mid} ${from.y + dy}V${to.y - dy}Q${mid} ${to.y} ${mid + dx} ${to.y}H${to.x}`;
}

const ARRIVED = new Set(["on_site", "working", "delivered", "redo_requested", "released"]);

export default function CityMap({ searching, candidates, declined, comuna, picked, contract, placeLabel, ariaLabel }: Props) {
  const route = useRef<SVGPathElement>(null);
  const trail = useRef<SVGPathElement>(null);
  const mover = useRef<SVGGElement>(null);

  const place = comuna ? comunaById(comuna)! : null;
  const status = contract?.status;
  const travelling = status === "en_route";
  const arrived = !!status && ARRIVED.has(status);
  const showRoute = !!place && !!contract && status !== "declined" && status !== "offered";
  const path = showRoute ? routePath(pinPosition(contract.operatorId), place) : "";

  useEffect(() => {
    const line = route.current;
    const group = mover.current;
    if (!line || !group || !trail.current) return;
    const total = line.getTotalLength();
    trail.current.style.strokeDasharray = `${total}`;
    const put = (t: number) => {
      const p = line.getPointAtLength(total * t);
      group.setAttribute("transform", `translate(${p.x} ${p.y})`);
      trail.current!.style.strokeDashoffset = `${total * (1 - t)}`;
    };
    if (!travelling) return put(arrived ? 1 : 0);
    const began = performance.now();
    let frame = 0;
    const step = (now: number) => {
      const t = Math.min(1, (now - began) / TIMING.travel);
      // Ease in and out, like someone leaving and parking.
      put(t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2);
      if (t < 1) frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [path, travelling, arrived]);

  return (
    <svg viewBox="0 0 640 420" className="block w-full h-auto" role="img" aria-label={ariaLabel}>
      <defs>
        <pattern id="hire-blocks" width="26" height="26" patternUnits="userSpaceOnUse" patternTransform="rotate(-9)">
          <rect width="26" height="26" fill="#0d0d22" />
          <rect x="1.5" y="1.5" width="23" height="23" rx="2" fill="#14142f" />
        </pattern>
        <radialGradient id="hire-radar">
          <stop offset="0" stopColor="#00d4ff" stopOpacity="0" />
          <stop offset=".8" stopColor="#00d4ff" stopOpacity=".08" />
          <stop offset="1" stopColor="#00d4ff" stopOpacity=".35" />
        </radialGradient>
        <clipPath id="hire-pin"><circle r={PIN} /></clipPath>
      </defs>

      <rect width="640" height="420" fill="url(#hire-blocks)" />
      <path d="M560 0h80v420h-62c-8-60 10-110-4-170-12-52-44-90-38-140 3-40 18-70 24-110z" fill="#171a3a" />
      <path d="M590 0h50v420h-30c-4-70 8-130-6-190-12-50-30-80-26-130z" fill="#1d2147" />
      <path d="M318 112c18-12 44-6 46 14 1 16-18 24-34 20s-26-24-12-34z" fill="#12303a" />
      <path d="M640 52C560 78 500 92 452 124c-40 27-62 42-110 56-60 18-100 10-150 34-60 28-110 24-192 22" fill="none" stroke="#123a5c" strokeWidth="11" />
      <path d="M640 52C560 78 500 92 452 124c-40 27-62 42-110 56-60 18-100 10-150 34-60 28-110 24-192 22" fill="none" stroke="#1f6f9c" strokeWidth="2" opacity=".5" />
      <g fill="none" stroke="#2b2f5e" strokeLinecap="round">
        <path d="M0 262 206 240 300 212 388 178 500 138 600 108" strokeWidth="5" />
        <path d="M306 0 300 120 296 226 306 420" strokeWidth="4" />
        <path d="M384 182 412 260 440 420" strokeWidth="4" />
        <path d="M196 30C120 80 92 170 112 262c16 74 92 116 190 112 104-4 196-42 226-128 22-66-6-142-88-190C372 18 270-8 196 30z" strokeWidth="4" />
      </g>

      {COMUNAS.filter((c) => c.id !== comuna).map((c) => (
        <text key={c.id} x={c.x} y={c.y} textAnchor="middle" fontSize="13" fontWeight="500" fill="#8490b8">
          {c.name}
        </text>
      ))}

      {place && searching && (
        <g transform={`translate(${place.x} ${place.y})`} className="hire-radar">
          {[0, 1, 2].map((i) => (
            <circle key={i} r="210" fill="url(#hire-radar)" style={{ animationDelay: `${i * 0.55}s` }} />
          ))}
        </g>
      )}

      {showRoute && (
        <g fill="none" strokeLinecap="round" strokeLinejoin="round">
          <path ref={route} d={path} stroke="#00d4ff" strokeWidth="4" opacity=".25" />
          <path ref={trail} d={path} stroke="#00d4ff" strokeWidth="4" />
        </g>
      )}

      {place && (
        <g transform={`translate(${place.x} ${place.y})`}>
          <title>{placeLabel}</title>
          <circle r="9" fill="#ff6b35" opacity=".3" className="hire-ping" />
          <path d="M0 4c-9-11-13-17-13-23a13 13 0 0 1 26 0c0 6-4 12-13 23z" fill="#ff6b35" stroke="#0a0a1a" strokeWidth="1.5" />
          <path d="m-6-18 6-6 6 6v7h-4v-5h-4v5h-4z" fill="#fff" />
        </g>
      )}

      {candidates.map((c, i) => {
        if (showRoute && c.operator_id === contract.operatorId) return null;
        const p = pinPosition(c.operator_id);
        const out = declined.includes(c.operator_id);
        const chosen = c.operator_id === picked && !out;
        return (
          <g key={c.operator_id} transform={`translate(${p.x} ${p.y})`}>
            <g className="hire-pop" style={{ animationDelay: `${i * 0.14}s` }}>
              <g opacity={out ? 0.35 : 1}>
                <g clipPath="url(#hire-pin)">
                  <svg x={-PIN} y={-PIN} width={PIN * 2} height={PIN * 2} viewBox="0 0 64 64">
                    <Portrait look={operatorById(c.operator_id)!.look} />
                  </svg>
                </g>
                <circle r={PIN} fill="none" stroke={chosen ? "#00d4ff" : "#a78bfa"} strokeWidth={chosen ? 3.5 : 2} />
              </g>
              {chosen && <circle r={PIN + 3} fill="none" stroke="#00d4ff" strokeWidth="2" className="hire-ping" />}
            </g>
          </g>
        );
      })}

      {showRoute && (
        <g ref={mover}>
          <g transform={arrived ? "translate(-32 -8)" : undefined}>
            <g clipPath="url(#hire-pin)">
              <svg x={-PIN} y={-PIN} width={PIN * 2} height={PIN * 2} viewBox="0 0 64 64">
                <Portrait look={operatorById(contract.operatorId)!.look} />
              </svg>
            </g>
            <circle r={PIN} fill="none" stroke={status === "released" ? "#10b981" : "#00d4ff"} strokeWidth="3.5" />
          </g>
        </g>
      )}

      {/* Last, so no pin covers the name of the destination. */}
      {place && (
        <text x={place.x + 18} y={place.y - 12} fontSize="17" fontWeight="700" fill="#ffffff" stroke="#0a0a1a" strokeWidth="4" paintOrder="stroke">
          {place.name}
        </text>
      )}
    </svg>
  );
}
