import type { View } from "../engine/types";
import { Label, Scorch, Screw, Smoke, StatusLed, flag, num } from "./shared";

export function Esp32({ v }: { v: View }) {
  const ready = flag(v, "ready");
  const burnt = flag(v, "burnt");
  return (
    <g>
      <rect x="0" y="0" width="250" height="140" rx="7" fill="url(#lab-pcbBlack)" stroke="#05070a" />
      <path d="M12 112H120V98M238 112H140V98M40 26V44H92M66 26V36H92" stroke="#3c4552" strokeWidth="1.4" fill="none" />
      {[[8, 8], [242, 8], [8, 132], [242, 132]].map(([x, y]) => (
        <circle key={`${x}${y}`} cx={x} cy={y} r="3.4" fill="#17343a" stroke="#d9ad4a" strokeWidth="1.4" />
      ))}
      {/* Radio module with its printed antenna */}
      <rect x="92" y="32" width="96" height="66" rx="3" fill="#20262f" />
      <path d="M168 38h14v7h-11v7h11v7h-11v7h11v7h-11v7h11" fill="none" stroke="#d9ad4a" strokeWidth="2" />
      <rect x="97" y="37" width="66" height="56" rx="2" fill="url(#lab-steel)" stroke="#6b7380" strokeWidth="0.7" />
      <Label x={130} y={58} size={10} fill="#374151" weight={800}>ESP32</Label>
      <Label x={130} y={70} size={5.5}>Wi-Fi · BLE</Label>
      <Label x={130} y={84} size={5.5}>HumanLoop</Label>
      {/* USB connector, regulator and buttons */}
      <rect x="-8" y="52" width="30" height="26" rx="3" fill="url(#lab-steel)" stroke="#6b7380" strokeWidth="0.7" />
      <rect x="-8" y="60" width="10" height="10" rx="3" fill="#1f2937" />
      <rect x="36" y="56" width="22" height="16" rx="1.5" fill="#0f1115" stroke="#3c4552" />
      <rect x="200" y="46" width="16" height="16" rx="2" fill="url(#lab-steel)" />
      <circle cx="208" cy="54" r="4.5" fill="#15171d" />
      <rect x="224" y="46" width="16" height="16" rx="2" fill="url(#lab-steel)" />
      <circle cx="232" cy="54" r="4.5" fill="#15171d" />
      <StatusLed x={72} y={60} on={flag(v, "power")} color="#ef4444" r={2.6} />
      <g className={ready ? "lab-blink" : undefined}>
        <StatusLed x={72} y={74} on={ready} color="#3b82f6" r={2.6} />
      </g>
      <Label x={226} y={80} size={5.5} fill="#8b95a5">BOOT EN</Label>
      {/* Pin headers */}
      <rect x="12" y="120" width="104" height="20" rx="2" fill="#0a0c10" />
      <rect x="134" y="120" width="104" height="20" rx="2" fill="#0a0c10" />
      <rect x="17" y="0" width="78" height="18" rx="2" fill="#0a0c10" />
      {[0, 1, 2, 3].map((k) => (
        <g key={k}>
          <StatusLed x={25 + k * 26} y={104} on={num(v, `i${k}`) > 1.6} color="#22d3ee" r={2.2} />
          <StatusLed x={147 + k * 26} y={104} on={flag(v, `o${k}`)} color="#4ade80" r={2.2} />
        </g>
      ))}
      {burnt && <><Scorch x={130} y={64} r={26} /><Smoke x={130} y={50} /></>}
    </g>
  );
}

export function Phone({ v, labels }: { v: View; labels: { title: string; online: string; offline: string } }) {
  const online = flag(v, "online");
  return (
    <g>
      <rect x="0" y="0" width="100" height="190" rx="15" fill="url(#lab-black)" stroke="#05070a" />
      <rect x="-2" y="42" width="3" height="18" rx="1" fill="#2b2f38" />
      <rect x="5" y="5" width="90" height="180" rx="11" fill="#0a0a1a" />
      <rect x="38" y="9" width="24" height="6" rx="3" fill="#000" />
      <Label x={50} y={30} size={7.5} fill="#e2e8f0" weight={700}>{labels.title}</Label>
      <circle cx="18" cy="39" r="2.4" fill={online ? "#10b981" : "#64748b"} />
      <Label x={24} y={41.5} size={6.5} fill={online ? "#6ee7b7" : "#94a3b8"} anchor="start">{online ? labels.online : labels.offline}</Label>
      {[0, 1, 2, 3].map((k) => {
        const on = flag(v, `a${k}`);
        return (
          <g key={k} data-action={`app:${k}`} style={{ cursor: "pointer" }}>
            <rect x="10" y={49 + k * 32} width="80" height="27" rx="7" fill={on ? "#0e3a4a" : "#16163a"} stroke={on ? "#00d4ff" : "#2c2c5c"} strokeWidth="0.8" />
            <Label x={18} y={66 + k * 32} size={9} fill={on ? "#e0faff" : "#94a3b8"} anchor="start">APP{k + 1}</Label>
            <rect x="58" y={56 + k * 32} width="25" height="13" rx="6.5" fill={on ? "#00d4ff" : "#3b3b63"} />
            <circle cx="64.5" cy={62.5 + k * 32} r="5" fill="#fff" style={{ transition: "transform 140ms", transform: `translateX(${on ? 12 : 0}px)` }} />
          </g>
        );
      })}
      <rect x="35" y="179" width="30" height="2.4" rx="1.2" fill="#475569" />
      <path d="M5 16A11 11 0 0 1 16 5H60L22 185H16A11 11 0 0 1 5 174Z" fill="#fff" opacity="0.045" pointerEvents="none" />
    </g>
  );
}

export function Relay({ v }: { v: View }) {
  const arm = num(v, "arm");
  const burnt = flag(v, "burnt");
  return (
    <g>
      <rect x="0" y="0" width="170" height="110" rx="5" fill="url(#lab-pcbBlue)" stroke="#0b2450" />
      <Screw x={9} y={9} r={3.4} />
      <Screw x={9} y={101} r={3.4} a={80} />
      <Screw x={161} y={101} r={3.4} a={10} />
      <rect x="64" y="0" width="92" height="24" rx="2" fill="#1d8f4d" stroke="#0f5c30" />
      {/* Transparent relay cover showing coil, armature and contacts */}
      <rect x="56" y="28" width="104" height="52" rx="4" fill="#0d1b33" />
      <rect x="64" y="48" width="38" height="24" rx="3" fill="url(#lab-copper)" />
      <path d="M67 48v24M71 48v24M75 48v24M79 48v24M83 48v24M87 48v24M91 48v24M95 48v24M99 48v24" stroke="#6b3313" strokeWidth="0.9" />
      <rect x="60" y="45" width="5" height="30" fill="url(#lab-steel)" />
      <rect x="101" y="45" width="5" height="30" fill="url(#lab-steel)" />
      {flag(v, "coil") && <rect x="60" y="43" width="46" height="33" rx="4" fill="#fb923c" opacity="0.25" />}
      <g transform={`rotate(${7 - arm * 11} 64 42)`}>
        <rect x="62" y="39.5" width="78" height="4" rx="1.5" fill="url(#lab-steel)" stroke="#5b626d" strokeWidth="0.4" />
        <circle cx="136" cy="41.5" r="4" fill="url(#lab-screw)" />
      </g>
      <rect x="130" y="31" width="22" height="3" fill="url(#lab-brass)" />
      <circle cx="136" cy="34.5" r="3.2" fill="url(#lab-screw)" />
      <rect x="130" y="60" width="22" height="3" fill="url(#lab-brass)" />
      <circle cx="136" cy="59" r="3.2" fill="url(#lab-screw)" />
      <rect x="56" y="28" width="104" height="52" rx="4" fill="url(#lab-gloss)" opacity="0.5" stroke="#9cc3f5" strokeOpacity="0.6" />
      <StatusLed x={30} y={42} on={flag(v, "coil")} color="#4ade80" />
      <Label x={30} y={58} size={6} fill="#bcd4f7">10A 250V</Label>
      <rect x="18" y="88" width="78" height="22" rx="2" fill="#0a0c10" />
      {burnt && <><Scorch x={84} y={58} r={22} /><Smoke x={84} y={44} /></>}
    </g>
  );
}

export function Dimmer({ v }: { v: View }) {
  const level = num(v, "level");
  return (
    <g>
      <rect x="0" y="0" width="110" height="130" rx="9" fill="url(#lab-white)" stroke="#aab3bf" />
      <rect x="6" y="5" width="98" height="92" rx="6" fill="url(#lab-whiteSide)" stroke="#c9d0d9" />
      {Array.from({ length: 11 }, (_, k) => {
        const a = ((-135 + k * 27) * Math.PI) / 180;
        const c = [55 + Math.sin(a) * 36, 51 - Math.cos(a) * 36, 55 + Math.sin(a) * 41, 51 - Math.cos(a) * 41].map((x) => x.toFixed(1));
        return <path key={k} d={`M${c[0]} ${c[1]}L${c[2]} ${c[3]}`} stroke={k / 10 <= level + 0.01 ? "#f59e0b" : "#9aa3af"} strokeWidth="2" strokeLinecap="round" />;
      })}
      <g data-knob="level" style={{ cursor: "ns-resize" }}>
        <circle cx="56" cy="54" r="31" fill="#000" opacity="0.18" />
        <circle cx="55" cy="51" r="30" fill="url(#lab-knobLight)" stroke="#8b94a1" />
        <g transform={`rotate(${-135 + level * 270} 55 51)`}>
          {Array.from({ length: 24 }, (_, k) => (
            <path key={k} d="M55 22.5V26" stroke="#9aa3af" strokeWidth="1.3" transform={`rotate(${k * 15} 55 51)`} />
          ))}
          <rect x="53" y="26" width="4" height="13" rx="2" fill="#ea580c" />
        </g>
        <circle cx="55" cy="51" r="16" fill="url(#lab-dome)" opacity="0.7" />
      </g>
      <StatusLed x={96} y={89} on={flag(v, "on")} color="#f59e0b" r={2.4} />
      <rect x="10" y="102" width="90" height="28" rx="3" fill="#c4ccd6" stroke="#9aa3af" />
    </g>
  );
}

export function WallSwitch({ v, three }: { v: View; three?: boolean }) {
  const pos = num(v, "pos");
  return (
    <g>
      <rect x="0" y="0" width="100" height="130" rx="8" fill="url(#lab-white)" stroke="#aab3bf" />
      <rect x="24" y="10" width="52" height="84" rx="4" fill="#b9c1cc" />
      {/* The rocker tilts: one half catches the light while the other sinks. */}
      <rect x="26" y="12" width="48" height="80" rx="3" fill="#eef1f5" />
      <rect x="26" y="12" width="48" height="40" rx="3" fill={`rgba(15,23,42,${0.04 + pos * 0.17})`} />
      <rect x="26" y="52" width="48" height="40" rx="3" fill={`rgba(15,23,42,${0.21 - pos * 0.17})`} />
      <rect x="26" y={12 + pos * 3} width="48" height="2.5" fill="#fff" opacity={1 - pos * 0.7} />
      <rect x="26" y={89.5 - (1 - pos) * 3} width="48" height="2.5" fill="#94a3b8" opacity={0.3 + pos * 0.6} />
      <path d="M26 52H74" stroke="#a6afbb" strokeWidth="0.8" />
      {three ? (
        <path d="M44 74l-5 4 5 4M39 78h22M56 74l5 4-5 4" stroke="#94a3b8" strokeWidth="1.3" fill="none" />
      ) : (
        <>
          <path d="M50 26V36" stroke="#64748b" strokeWidth="2" strokeLinecap="round" />
          <circle cx="50" cy="76" r="4.5" fill="none" stroke="#64748b" strokeWidth="2" />
        </>
      )}
      <rect x="10" y="102" width="80" height="28" rx="3" fill="#c4ccd6" stroke="#9aa3af" />
    </g>
  );
}

export function PushButton({ v }: { v: View }) {
  const down = flag(v, "down");
  return (
    <g>
      <rect x="0" y="0" width="80" height="80" rx="7" fill="url(#lab-black)" stroke="#05070a" />
      {[[8, 8], [72, 8]].map(([x, y]) => (
        <Screw key={x} x={x} y={y} r={2.8} />
      ))}
      <circle cx="40" cy="32" r="25" fill="url(#lab-steel)" stroke="#5b626d" />
      <circle cx="40" cy="32" r="20" fill="#0f1115" />
      <g style={{ transition: "transform 50ms", transformOrigin: "40px 32px", transform: down ? "scale(0.9)" : "scale(1)" }}>
        <circle cx="40" cy="32" r="18.5" fill={down ? "#b91c1c" : "#ef4444"} stroke="#7f1d1d" />
        <ellipse cx="35" cy="25" rx="9" ry="5.5" fill="#fff" opacity={down ? 0.15 : 0.35} />
      </g>
    </g>
  );
}
