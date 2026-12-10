"use client";

import { useEffect, useRef, type ReactNode, type RefObject } from "react";
import type { LiveStats, Mood, Who } from "./types";

interface AgentProps {
  who: Who;
  mood: Mood;
  talking: boolean;
  thinking: boolean;
  facingUser: boolean;
  glitching: boolean;
  liveRef: RefObject<LiveStats>;
  label?: string;
}

const PALETTE = {
  ada: { main: "#22d3ee", soft: "#a5f3fc", deep: "#0e7490" },
  nova: { main: "#f472b6", soft: "#fbcfe8", deep: "#9d174d" },
};

const clamp = (v: number, min: number, max: number) => Math.max(min, Math.min(max, v));

function Eye({ cx, cy, mood, color, side }: { cx: number; cy: number; mood: Mood; color: string; side: -1 | 1 }) {
  switch (mood) {
    case "happy":
      return (
        <path
          d={`M${cx - 8} ${cy + 4} Q${cx} ${cy - 9} ${cx + 8} ${cy + 4}`}
          stroke={color}
          strokeWidth={5}
          strokeLinecap="round"
          fill="none"
        />
      );
    case "surprised":
      return (
        <g>
          <circle cx={cx} cy={cy} r={10.5} fill={color} />
          <circle cx={cx - 3.5} cy={cy - 4} r={3} fill="#fff" opacity={0.9} />
        </g>
      );
    case "annoyed":
      return (
        <g>
          <rect x={cx - 8} y={cy - 1} width={16} height={9} rx={4.5} fill={color} />
          <line x1={cx - 10} y1={cy - 4} x2={cx + 10} y2={cy - 4} stroke={color} strokeWidth={3} strokeLinecap="round" />
        </g>
      );
    case "worried":
      return (
        <g>
          <rect x={cx - 6} y={cy - 7} width={12} height={16} rx={6} fill={color} />
          <line
            x1={cx - 9 * side}
            y1={cy - 19}
            x2={cx + 7 * side}
            y2={cy - 13}
            stroke={color}
            strokeWidth={3}
            strokeLinecap="round"
          />
        </g>
      );
    case "glitch":
      return (
        <g className="sim-flicker" stroke={color} strokeWidth={4} strokeLinecap="round">
          <line x1={cx - 7} y1={cy - 7} x2={cx + 7} y2={cy + 7} />
          <line x1={cx + 7} y1={cy - 7} x2={cx - 7} y2={cy + 7} />
        </g>
      );
    default:
      return (
        <g>
          <rect x={cx - 7} y={cy - 10} width={14} height={20} rx={7} fill={color} />
          <rect x={cx - 4} y={cy - 7} width={4} height={6} rx={2} fill="#fff" opacity={0.8} />
        </g>
      );
  }
}

function Mouth({ mood, talking, color }: { mood: Mood; talking: boolean; color: string }) {
  if (talking) return <rect className="sim-talk" x={92} y={103} width={16} height={9} rx={4.5} fill={color} />;
  const common = { stroke: color, strokeWidth: 3.5, strokeLinecap: "round" as const, fill: "none" };
  switch (mood) {
    case "happy":
      return <path d="M89 104 Q100 116 111 104" {...common} />;
    case "surprised":
      return <ellipse cx={100} cy={108} rx={5} ry={6.5} fill={color} />;
    case "worried":
      return <path d="M91 111 Q100 104 109 111" {...common} />;
    case "annoyed":
      return <path d="M92 108 L108 108" {...common} />;
    case "glitch":
      return <path d="M89 108 L93 103 L97 110 L101 103 L105 110 L111 105" {...common} strokeWidth={2.5} />;
    default:
      return <path d="M93 106 Q100 111 107 106" {...common} />;
  }
}

export default function Agent({ who, mood, talking, thinking, facingUser, glitching, liveRef, label }: AgentProps) {
  const svgRef = useRef<SVGSVGElement>(null);
  const eyesRef = useRef<SVGGElement>(null);
  const visorRef = useRef<SVGGElement>(null);
  const stateRef = useRef({ thinking, facingUser });
  const c = PALETTE[who];
  const id = `sim-${who}`;
  const side: -1 | 1 = who === "ada" ? 1 : -1;

  useEffect(() => {
    stateRef.current = { thinking, facingUser };
  });

  // Eyes and visor follow a target with easing; no React re-render per frame.
  useEffect(() => {
    let raf = 0;
    const cur = { x: side * 0.8, y: 0, turn: side };
    const loop = () => {
      const s = stateRef.current;
      let tx = side * 0.8;
      let ty = 0.05;
      let turn = side;
      if (s.facingUser) {
        const rect = svgRef.current?.getBoundingClientRect();
        const live = liveRef.current;
        if (rect && live) {
          const dx = live.mouseX - (rect.left + rect.width / 2);
          const dy = live.mouseY - (rect.top + rect.height * 0.33);
          tx = clamp(dx / (window.innerWidth * 0.3), -1, 1);
          ty = clamp(dy / (window.innerHeight * 0.3), -1, 1);
        }
        turn = tx * 0.6;
      } else if (s.thinking) {
        tx = side * 0.35;
        ty = -0.95;
        turn = side * 0.5;
      }
      cur.x += (tx - cur.x) * 0.12;
      cur.y += (ty - cur.y) * 0.12;
      cur.turn += (turn - cur.turn) * 0.07;
      eyesRef.current?.setAttribute("transform", `translate(${(cur.x * 9).toFixed(2)} ${(cur.y * 7).toFixed(2)})`);
      visorRef.current?.setAttribute("transform", `translate(${(cur.turn * 7).toFixed(2)} 0)`);
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [side, liveRef]);

  const armUp = mood === "surprised" || mood === "glitch";
  const eyeMood: Mood = mood;

  let antenna: ReactNode;
  if (who === "ada") {
    antenna = (
      <g>
        <line x1={100} y1={42} x2={100} y2={16} stroke="#94a3b8" strokeWidth={4} strokeLinecap="round" />
        <circle className="sim-bulb" cx={100} cy={12} r={7} fill={c.main} filter={`url(#${id}-glow)`} />
        {thinking && <circle className="sim-ring" cx={100} cy={12} r={13} fill="none" stroke={c.main} strokeWidth={2} strokeDasharray="6 6" />}
      </g>
    );
  } else {
    antenna = (
      <g>
        <line x1={78} y1={44} x2={66} y2={18} stroke="#94a3b8" strokeWidth={4} strokeLinecap="round" />
        <line x1={122} y1={44} x2={134} y2={18} stroke="#94a3b8" strokeWidth={4} strokeLinecap="round" />
        <circle className="sim-bulb" cx={65} cy={14} r={6} fill={c.main} filter={`url(#${id}-glow)`} />
        <circle className="sim-bulb sim-bulb--late" cx={135} cy={14} r={6} fill={c.main} filter={`url(#${id}-glow)`} />
        {thinking && (
          <>
            <circle className="sim-ring" cx={65} cy={14} r={11} fill="none" stroke={c.main} strokeWidth={2} strokeDasharray="5 5" />
            <circle className="sim-ring" cx={135} cy={14} r={11} fill="none" stroke={c.main} strokeWidth={2} strokeDasharray="5 5" />
          </>
        )}
      </g>
    );
  }

  return (
    <svg
      ref={svgRef}
      viewBox="0 0 200 290"
      className={`sim-agent-svg ${glitching ? "is-glitching" : ""} ${talking ? "is-talking" : ""}`}
      aria-label={label ?? (who === "ada" ? "ADA" : "NOVA")}
      role="img"
    >
      <defs>
        <linearGradient id={`${id}-shell`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ffffff" />
          <stop offset="0.55" stopColor="#e2e8f0" />
          <stop offset="1" stopColor="#94a3b8" />
        </linearGradient>
        <linearGradient id={`${id}-visor`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#111833" />
          <stop offset="1" stopColor="#05060f" />
        </linearGradient>
        <radialGradient id={`${id}-thrust`}>
          <stop offset="0" stopColor={c.soft} stopOpacity="0.95" />
          <stop offset="0.5" stopColor={c.main} stopOpacity="0.45" />
          <stop offset="1" stopColor={c.main} stopOpacity="0" />
        </radialGradient>
        <filter id={`${id}-glow`} x="-80%" y="-80%" width="260%" height="260%">
          <feGaussianBlur stdDeviation="3.2" result="b" />
          <feMerge>
            <feMergeNode in="b" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>

      <ellipse className="sim-shadow" cx={100} cy={280} rx={50} ry={7} fill="#000" opacity={0.45} />

      <g className={`sim-float sim-float--${who}`}>
        <ellipse className="sim-thrust" cx={100} cy={256} rx={30} ry={14} fill={`url(#${id}-thrust)`} />
        {antenna}

        {/* arms */}
        <rect
          className="sim-arm"
          x={30}
          y={156}
          width={18}
          height={58}
          rx={9}
          fill={`url(#${id}-shell)`}
          style={{ transform: `rotate(${armUp ? 140 : 12}deg)`, transformOrigin: "39px 162px" }}
        />
        <rect
          className={`sim-arm ${talking && !armUp ? "sim-arm--gesture" : ""}`}
          x={152}
          y={156}
          width={18}
          height={58}
          rx={9}
          fill={`url(#${id}-shell)`}
          style={{ transform: `rotate(${armUp ? -140 : -12}deg)`, transformOrigin: "161px 162px" }}
        />

        {/* body */}
        <rect x={52} y={146} width={96} height={92} rx={who === "ada" ? 24 : 42} fill={`url(#${id}-shell)`} />
        <rect x={74} y={170} width={52} height={32} rx={9} fill={`url(#${id}-visor)`} />
        <polyline
          className="sim-wave"
          points="78,186 86,186 90,177 95,195 100,180 105,190 110,186 122,186"
          fill="none"
          stroke={c.main}
          strokeWidth={2}
          strokeLinejoin="round"
          filter={`url(#${id}-glow)`}
        />
        <rect x={80} y={234} width={40} height={10} rx={5} fill="#64748b" />

        {/* neck + head */}
        <rect x={90} y={136} width={20} height={14} rx={4} fill="#94a3b8" />
        {who === "ada" ? (
          <>
            <rect x={30} y={74} width={12} height={34} rx={6} fill={c.main} opacity={0.9} />
            <rect x={158} y={74} width={12} height={34} rx={6} fill={c.main} opacity={0.9} />
            <rect x={38} y={40} width={124} height={100} rx={28} fill={`url(#${id}-shell)`} />
          </>
        ) : (
          <rect x={40} y={38} width={120} height={104} rx={52} fill={`url(#${id}-shell)`} />
        )}

        <g ref={visorRef}>
          <rect
            x={52}
            y={58}
            width={96}
            height={64}
            rx={who === "ada" ? 20 : 30}
            fill={`url(#${id}-visor)`}
            stroke={c.main}
            strokeOpacity={0.35}
            strokeWidth={2}
          />
          <g ref={eyesRef}>
            <g className={`sim-blink sim-blink--${who}`} filter={`url(#${id}-glow)`}>
              <Eye cx={80} cy={86} mood={eyeMood} color={c.main} side={-1} />
              <Eye cx={120} cy={86} mood={eyeMood} color={c.main} side={1} />
            </g>
          </g>
          {who === "nova" && (
            <>
              <circle cx={66} cy={104} r={5} fill={c.main} opacity={0.35} />
              <circle cx={134} cy={104} r={5} fill={c.main} opacity={0.35} />
            </>
          )}
          <g filter={`url(#${id}-glow)`}>
            <Mouth mood={mood} talking={talking} color={c.main} />
          </g>
        </g>
      </g>
    </svg>
  );
}
