import type { AvatarLook } from "@/lib/hire/types";

/** Illustrated portrait. Drawn, not a photo, because the profiles are fictional. */
export function Portrait({ look }: { look: AvatarLook }) {
  const { skin, hair, style, gear, shirt, beard } = look;
  return (
    <>
      <rect width="64" height="64" fill="#1e2350" />
      <circle cx="32" cy="26" r="26" fill="#2a3170" />
      {style === "long" && <path d="M16 28c0-13 7-19 16-19s16 6 16 19v18H16z" fill={hair} />}
      {style === "bun" && <circle cx="32" cy="9" r="6" fill={hair} />}
      <path d="M8 64c1-12 10-17 24-17s23 5 24 17z" fill={shirt} />
      <path d="M26 40h12v8c0 3-3 5-6 5s-6-2-6-5z" fill={skin} />
      <path d="M26 43c3 3 9 3 12 0v3c-3 3-9 3-12 0z" fill="#000" opacity=".14" />
      <ellipse cx="32" cy="30" rx="11.5" ry="13.5" fill={skin} />
      {beard && <path d="M20.6 31c0 9 5 13.5 11.4 13.5S43.4 40 43.4 31c-2 5-5 6-11.4 6s-9.4-1-11.4-6z" fill={hair} opacity=".9" />}
      {style === "short" && <path d="M20 28c-1-10 4-15 12-15s13 5 12 15c-2-6-5-8-12-8s-10 2-12 8z" fill={hair} />}
      {style === "long" && <path d="M20 30c0-11 5-16 12-16s12 5 12 16c-1-6-6-10-13-10-5 0-9 4-11 10z" fill={hair} />}
      {style === "bun" && <path d="M20 28c0-10 5-15 12-15s12 5 12 15c-2-6-6-9-12-9s-10 3-12 9z" fill={hair} />}
      {style === "curly" && (
        <g fill={hair}>
          <circle cx="21" cy="22" r="5.5" />
          <circle cx="26" cy="16" r="6" />
          <circle cx="34" cy="14" r="6.5" />
          <circle cx="41" cy="18" r="5.5" />
          <circle cx="44" cy="24" r="4.5" />
        </g>
      )}
      <g fill="#1b1b2b">
        <circle cx="27.5" cy="30" r="1.5" />
        <circle cx="36.5" cy="30" r="1.5" />
      </g>
      <path d="M28 36.5c2 2 6 2 8 0" stroke="#7a2e22" strokeWidth="1.5" fill="none" strokeLinecap="round" />
      {gear === "glasses" && (
        <g fill="none" stroke="#e2e8f0" strokeWidth="1.3">
          <rect x="22.5" y="26.5" width="8.5" height="7" rx="3" />
          <rect x="33" y="26.5" width="8.5" height="7" rx="3" />
          <path d="M31 29.5h2" />
        </g>
      )}
      {gear === "helmet" && (
        <g>
          <path d="M18 23c0-9 6-14 14-14s14 5 14 14z" fill="#fbbf24" />
          <rect x="15" y="21.5" width="34" height="3.5" rx="1.7" fill="#f59e0b" />
          <path d="M30 9h4v13h-4z" fill="#fde68a" opacity=".7" />
        </g>
      )}
      {gear === "cap" && (
        <g>
          <path d="M19 23c0-8 5-13 13-13s13 5 13 13z" fill={shirt} />
          <path d="M31 21h17c3 0 4 3 1 3.5H31z" fill={shirt} />
          <path d="M19 21.5h26V24H19z" fill="#000" opacity=".2" />
        </g>
      )}
      {gear === "headset" && (
        <g fill="none" stroke="#e2e8f0" strokeWidth="2">
          <path d="M19.5 30c-1-13 5-19 12.5-19s13.5 6 12.5 19" />
          <path d="M20 35c1 6 5 7 9 7" strokeWidth="1.4" />
          <rect x="17.5" y="27" width="4" height="8" rx="2" fill="#e2e8f0" stroke="none" />
          <rect x="42.5" y="27" width="4" height="8" rx="2" fill="#e2e8f0" stroke="none" />
        </g>
      )}
    </>
  );
}

export default function OperatorAvatar({ look, className = "w-10 h-10" }: { look: AvatarLook; className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={`${className} rounded-full shrink-0`} aria-hidden="true">
      <Portrait look={look} />
    </svg>
  );
}
