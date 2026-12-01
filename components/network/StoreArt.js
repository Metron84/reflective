"use client";

import { useId } from "react";

/* Product renders for the points shop: SVG with light, depth and a floor shadow, so each prize reads as an object. */

function Floor({ id }) {
  return (
    <>
      <defs>
        <radialGradient id={`${id}-floor`} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#000" stopOpacity="0.55" />
          <stop offset="100%" stopColor="#000" stopOpacity="0" />
        </radialGradient>
      </defs>
      <ellipse cx="100" cy="146" rx="62" ry="9" fill={`url(#${id}-floor)`} />
    </>
  );
}

export function GiftCardArt() {
  const id = useId().replace(/:/g, "");
  return (
    <svg viewBox="0 0 200 160" role="img" aria-label="Gift card">
      <defs>
        <linearGradient id={`${id}-face`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#FFFDF8" />
          <stop offset="60%" stopColor="#F2EDE4" />
          <stop offset="100%" stopColor="#D9D1C2" />
        </linearGradient>
        <linearGradient id={`${id}-band`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#B81D23" />
          <stop offset="50%" stopColor="#E8333A" />
          <stop offset="100%" stopColor="#B81D23" />
        </linearGradient>
        <linearGradient id={`${id}-holo`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#7FE3FF" />
          <stop offset="33%" stopColor="#D6AA46" />
          <stop offset="66%" stopColor="#FF7AB6" />
          <stop offset="100%" stopColor="#8B7CFF" />
        </linearGradient>
        <linearGradient id={`${id}-edge`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#C9C0AF" />
          <stop offset="100%" stopColor="#8C8475" />
        </linearGradient>
      </defs>
      <Floor id={id} />
      <g transform="translate(100 82) rotate(-10) skewX(-6) translate(-62 -40)">
        <rect x="2" y="5" width="124" height="80" rx="9" fill={`url(#${id}-edge)`} />
        <rect width="124" height="80" rx="9" fill={`url(#${id}-face)`} />
        <rect y="12" width="124" height="15" fill={`url(#${id}-band)`} />
        <rect x="12" y="38" width="20" height="15" rx="3" fill="#D6AA46" />
        <path d="M12 45.5h20M22 38v15" stroke="#9C7A2B" strokeWidth="1" />
        <rect x="80" y="36" width="34" height="18" rx="3" fill={`url(#${id}-holo)`} opacity="0.9" />
        <text x="12" y="72" fontFamily="var(--font-display)" fontSize="15" fill="#0A111F">
          AED 50
        </text>
        <text x="112" y="72" textAnchor="end" fontFamily="var(--font-display)" fontSize="9" fill="#D8232A">
          TRF
        </text>
        <path d="M0 9 Q0 0 9 0 H70 L40 80 H9 Q0 80 0 71 Z" fill="#fff" opacity="0.18" />
      </g>
    </svg>
  );
}

export function CardPackArt() {
  const id = useId().replace(/:/g, "");
  const crimp = (y) => Array.from({ length: 12 }, (_, i) => `${i * 6},${y + (i % 2 ? 4 : 0)}`).join(" ");
  return (
    <svg viewBox="0 0 200 160" role="img" aria-label="Fan card pack">
      <defs>
        <linearGradient id={`${id}-foil`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#8E1218" />
          <stop offset="22%" stopColor="#E8333A" />
          <stop offset="38%" stopColor="#FF9A9E" />
          <stop offset="52%" stopColor="#D8232A" />
          <stop offset="100%" stopColor="#7A0F14" />
        </linearGradient>
        <linearGradient id={`${id}-card`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#1E283C" />
          <stop offset="100%" stopColor="#0A111F" />
        </linearGradient>
      </defs>
      <Floor id={id} />
      <g transform="translate(58 30) rotate(-14 30 50)">
        <rect width="58" height="84" rx="6" fill={`url(#${id}-card)`} stroke="#D6AA46" strokeWidth="2" />
        <circle cx="29" cy="34" r="12" fill="#2C3854" />
        <rect x="10" y="56" width="38" height="6" rx="3" fill="#D6AA46" />
      </g>
      <g transform="translate(70 18)">
        <polygon points={`0,8 ${crimp(0)} 66,8`} fill="#6E0D12" />
        <rect y="8" width="66" height="108" rx="3" fill={`url(#${id}-foil)`} />
        <polygon points={`0,116 ${crimp(116)} 66,116 66,122 0,122`} fill="#6E0D12" />
        <rect x="9" y="30" width="48" height="24" rx="4" fill="#0A111F" opacity="0.92" />
        <text x="33" y="47" textAnchor="middle" fontFamily="var(--font-display)" fontSize="15" fill="#F2EDE4">
          TRF
        </text>
        <text x="33" y="76" textAnchor="middle" fontFamily="var(--font-display)" fontSize="8.5" fill="#FFF3F3" letterSpacing="1">
          FAN CARDS
        </text>
        <text x="33" y="90" textAnchor="middle" fontFamily="var(--font-ui)" fontSize="6.5" fill="#FFD6D8">
          5 CARDS INSIDE
        </text>
        <rect x="6" y="8" width="10" height="108" fill="#fff" opacity="0.22" />
      </g>
    </svg>
  );
}

export function FanCardArt() {
  const id = useId().replace(/:/g, "");
  return (
    <svg viewBox="0 0 200 160" role="img" aria-label="Your own printed fan card">
      <defs>
        <linearGradient id={`${id}-gold`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#F7E2A3" />
          <stop offset="45%" stopColor="#D6AA46" />
          <stop offset="100%" stopColor="#8F6A1F" />
        </linearGradient>
        <linearGradient id={`${id}-bg`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#24324E" />
          <stop offset="100%" stopColor="#0A111F" />
        </linearGradient>
        <linearGradient id={`${id}-holo`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#fff" stopOpacity="0" />
          <stop offset="48%" stopColor="#B8F2FF" stopOpacity="0.45" />
          <stop offset="52%" stopColor="#FFC2E2" stopOpacity="0.45" />
          <stop offset="100%" stopColor="#fff" stopOpacity="0" />
        </linearGradient>
      </defs>
      <Floor id={id} />
      <g transform="translate(100 80) rotate(6) translate(-38 -60)">
        <rect x="2" y="4" width="76" height="116" rx="8" fill="#000" opacity="0.3" />
        <rect width="76" height="116" rx="8" fill={`url(#${id}-gold)`} />
        <rect x="5" y="5" width="66" height="106" rx="5" fill={`url(#${id}-bg)`} />
        <text x="12" y="22" fontFamily="var(--font-display)" fontSize="15" fill="#D6AA46">
          94
        </text>
        <text x="12" y="31" fontFamily="var(--font-ui)" fontSize="6" fill="#F2EDE4" opacity="0.7">
          FAN
        </text>
        <circle cx="38" cy="46" r="13" fill="#3A4766" />
        <path d="M18 80 Q38 54 58 80 Z" fill="#3A4766" />
        <rect x="11" y="84" width="54" height="12" rx="2" fill="#D8232A" />
        <text x="38" y="93" textAnchor="middle" fontFamily="var(--font-display)" fontSize="7.5" fill="#F2EDE4">
          YOUR NAME
        </text>
        <text x="38" y="104" textAnchor="middle" fontFamily="var(--font-ui)" fontSize="5.5" fill="#F2EDE4" opacity="0.7">
          THE REFLECTIVE FOOTBALL
        </text>
        <rect width="76" height="116" rx="8" fill={`url(#${id}-holo)`} />
      </g>
    </svg>
  );
}

export function JerseyArt() {
  const id = useId().replace(/:/g, "");
  return (
    <svg viewBox="0 0 200 160" role="img" aria-label="Signed jersey">
      <defs>
        <linearGradient id={`${id}-shirt`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#8E1218" />
          <stop offset="30%" stopColor="#D8232A" />
          <stop offset="55%" stopColor="#EE4A50" />
          <stop offset="80%" stopColor="#C21E25" />
          <stop offset="100%" stopColor="#7A0F14" />
        </linearGradient>
        <linearGradient id={`${id}-fold`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#000" stopOpacity="0" />
          <stop offset="100%" stopColor="#000" stopOpacity="0.28" />
        </linearGradient>
      </defs>
      <Floor id={id} />
      <g transform="translate(100 18)">
        <path d="M-26 0 L-58 16 L-70 46 L-48 56 L-40 40 L-40 124 L40 124 L40 40 L48 56 L70 46 L58 16 L26 0 Q0 16 -26 0 Z" fill={`url(#${id}-shirt)`} />
        <path d="M-40 40 L-40 124 L40 124 L40 40 Z" fill={`url(#${id}-fold)`} />
        <path d="M-26 0 Q0 16 26 0 L20 -2 Q0 10 -20 -2 Z" fill="#0A111F" />
        <path d="M-70 46 L-48 56 L-46 52 L-67 42 Z M70 46 L48 56 L46 52 L67 42 Z" fill="#0A111F" />
        <path d="M-12 60 Q-16 78 -10 96 M10 58 Q14 80 8 104" stroke="#000" strokeOpacity="0.16" strokeWidth="3" fill="none" />
        <text x="0" y="64" textAnchor="middle" fontFamily="var(--font-display)" fontSize="34" fill="#F2EDE4" opacity="0.95">
          10
        </text>
        <path d="M-26 90 C-18 78 -12 98 -4 86 S8 80 12 92 S22 82 28 86" stroke="#0A111F" strokeWidth="3" fill="none" strokeLinecap="round" />
        <path d="M-58 16 L-70 46 L-62 49 L-52 20 Z" fill="#fff" opacity="0.15" />
      </g>
    </svg>
  );
}

export const ART = { gift: GiftCardArt, pack: CardPackArt, card: FanCardArt, jersey: JerseyArt };
