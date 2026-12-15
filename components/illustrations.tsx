/* Hand-built vector illustrations in the brand palette. Decorative: aria-hidden unless a label is given. */
import type { SVGProps } from "react";

type P = SVGProps<SVGSVGElement> & { label?: string };
const base = (label?: string) =>
  label ? { role: "img", "aria-label": label } : { "aria-hidden": true as const, focusable: "false" as const };

const C = { ink: "#2b2620", cream: "#f6f1e7", leaf: "#3d5c33", leaf2: "#6f8f58", leafL: "#a9c08e", amber: "#b5692c", amberL: "#e3a867", rose: "#c3607a", roseL: "#ecb3c0", sand: "#e6dccb", glass: "#dbe7e3", bark: "#5a4a3a" };

export function VinegarArt({ label, ...p }: P) {
  return (
    <svg viewBox="0 0 120 120" {...base(label)} {...p}>
      <ellipse cx="60" cy="108" rx="34" ry="5" fill={C.ink} opacity=".08" />
      <path d="M50 14h20v14c0 4 12 10 12 24v50a6 6 0 0 1-6 6H44a6 6 0 0 1-6-6V52c0-14 12-20 12-24z" fill={C.glass} stroke={C.ink} strokeWidth="2.5" />
      <path d="M40 62h40v40a4 4 0 0 1-4 4H44a4 4 0 0 1-4-4z" fill={C.amber} opacity=".85" />
      <rect x="47" y="8" width="26" height="9" rx="3" fill={C.ink} />
      <rect x="44" y="70" width="32" height="20" rx="4" fill={C.cream} />
      <path d="M54 80c3-5 9-5 12 0" stroke={C.leaf} strokeWidth="2.5" fill="none" strokeLinecap="round" />
      <circle cx="60" cy="76" r="2.5" fill={C.leaf} />
      <path d="M45 54c2-6 6-9 10-11" stroke="#fff" strokeWidth="3" strokeLinecap="round" opacity=".7" fill="none" />
    </svg>
  );
}

export function DriedFruitArt({ label, ...p }: P) {
  return (
    <svg viewBox="0 0 120 120" {...base(label)} {...p}>
      <ellipse cx="60" cy="104" rx="44" ry="6" fill={C.ink} opacity=".08" />
      <path d="M14 70h92c0 20-20 32-46 32S14 90 14 70z" fill={C.sand} stroke={C.ink} strokeWidth="2.5" />
      <circle cx="40" cy="62" r="15" fill={C.amberL} stroke={C.ink} strokeWidth="2.5" />
      <circle cx="40" cy="62" r="6" fill={C.amber} />
      <circle cx="66" cy="56" r="16" fill={C.amber} stroke={C.ink} strokeWidth="2.5" />
      <path d="M66 44c-4 6-4 18 0 24" stroke={C.ink} strokeWidth="2" fill="none" opacity=".5" />
      <circle cx="86" cy="66" r="11" fill={C.rose} stroke={C.ink} strokeWidth="2.5" />
      <path d="M66 40c2-8 9-12 15-10-3 6-8 9-15 10z" fill={C.leaf2} stroke={C.ink} strokeWidth="2" />
    </svg>
  );
}

export function QaraqurutArt({ label, ...p }: P) {
  return (
    <svg viewBox="0 0 120 120" {...base(label)} {...p}>
      <ellipse cx="60" cy="104" rx="40" ry="6" fill={C.ink} opacity=".08" />
      <path d="M20 66h80l-6 26a10 10 0 0 1-10 8H36a10 10 0 0 1-10-8z" fill={C.cream} stroke={C.ink} strokeWidth="2.5" />
      <path d="M26 80h68" stroke={C.leaf} strokeWidth="2" strokeDasharray="4 5" />
      <circle cx="44" cy="58" r="11" fill="#5b3a2a" stroke={C.ink} strokeWidth="2.5" />
      <circle cx="64" cy="54" r="12" fill="#6e4532" stroke={C.ink} strokeWidth="2.5" />
      <circle cx="82" cy="60" r="10" fill="#5b3a2a" stroke={C.ink} strokeWidth="2.5" />
      <circle cx="60" cy="50" r="2" fill="#fff" opacity=".5" />
      <circle cx="41" cy="54" r="2" fill="#fff" opacity=".5" />
    </svg>
  );
}

export function SormehArt({ label, ...p }: P) {
  return (
    <svg viewBox="0 0 120 120" {...base(label)} {...p}>
      <ellipse cx="60" cy="106" rx="30" ry="5" fill={C.ink} opacity=".08" />
      <path d="M44 48c0-8 32-8 32 0v46c0 8-32 8-32 0z" fill={C.amberL} stroke={C.ink} strokeWidth="2.5" />
      <path d="M44 62h32M44 80h32" stroke={C.ink} strokeWidth="2" opacity=".4" />
      <path d="M50 38h20v10H50z" fill={C.ink} />
      <rect x="57" y="8" width="6" height="32" rx="3" fill={C.bark} />
      <circle cx="60" cy="10" r="5" fill={C.leaf} stroke={C.ink} strokeWidth="2" />
      <path d="M50 70c3 4 17 4 20 0" stroke={C.leaf} strokeWidth="2.5" fill="none" strokeLinecap="round" />
    </svg>
  );
}

export function RosewaterArt({ label, ...p }: P) {
  return (
    <svg viewBox="0 0 120 120" {...base(label)} {...p}>
      <ellipse cx="60" cy="108" rx="30" ry="5" fill={C.ink} opacity=".08" />
      <path d="M52 22h16v10c10 6 16 16 16 30v34a10 10 0 0 1-10 10H46a10 10 0 0 1-10-10V62c0-14 6-24 16-30z" fill={C.glass} stroke={C.ink} strokeWidth="2.5" />
      <path d="M38 70h44v26a8 8 0 0 1-8 8H46a8 8 0 0 1-8-8z" fill={C.roseL} opacity=".9" />
      <rect x="50" y="14" width="20" height="9" rx="3" fill={C.leaf} />
      <circle cx="60" cy="84" r="9" fill={C.rose} stroke={C.ink} strokeWidth="2" />
      <path d="M60 78c-3 3-3 9 0 12M56 84c3-2 6-2 9 1" stroke={C.ink} strokeWidth="1.6" fill="none" />
      <path d="M60 93c-4 4-10 4-12 2 2-4 7-5 12-2z" fill={C.leaf2} />
      <path d="M43 56c2-6 6-10 10-12" stroke="#fff" strokeWidth="3" strokeLinecap="round" opacity=".7" fill="none" />
    </svg>
  );
}

export function BasketArt({ label, ...p }: P) {
  return (
    <svg viewBox="0 0 120 120" {...base(label)} {...p}>
      <ellipse cx="60" cy="104" rx="42" ry="6" fill={C.ink} opacity=".08" />
      <path d="M34 54c0-20 52-20 52 0" stroke={C.ink} strokeWidth="3" fill="none" />
      <circle cx="46" cy="50" r="10" fill={C.rose} stroke={C.ink} strokeWidth="2.5" />
      <circle cx="64" cy="46" r="11" fill={C.amberL} stroke={C.ink} strokeWidth="2.5" />
      <path d="M76 52c4-10 12-12 16-8-4 6-10 9-16 8z" fill={C.leaf2} stroke={C.ink} strokeWidth="2" />
      <path d="M22 56h76l-8 38a8 8 0 0 1-8 6H38a8 8 0 0 1-8-6z" fill={C.amber} stroke={C.ink} strokeWidth="2.5" />
      <path d="M30 70h60M34 84h52M48 56l-4 44M72 56l4 44M60 56v44" stroke={C.ink} strokeWidth="2" opacity=".35" />
    </svg>
  );
}

const ART: Record<string, (p: P) => React.JSX.Element> = {
  vinegar: VinegarArt, jar: VinegarArt, dried: DriedFruitArt, qaraqurut: QaraqurutArt,
  sormeh: SormehArt, rosewater: RosewaterArt, basket: BasketArt,
};
export const ILLUSTRATIONS = [
  { key: "vinegar", label: "بطری سرکه" }, { key: "dried", label: "میوهٔ خشک" }, { key: "qaraqurut", label: "قره‌قروت" },
  { key: "sormeh", label: "سرمه‌دان" }, { key: "rosewater", label: "گلاب" }, { key: "basket", label: "سبد محصولات محلی" },
];

export function CategoryArt({ kind, ...p }: P & { kind?: string | null }) {
  const A = ART[kind ?? ""] ?? BasketArt;
  return <A {...p} />;
}

/** Hero scene: rolling hills, the logo's tree-with-a-door, sun and leaves. */
export function FarmScene(p: P) {
  return (
    <svg viewBox="0 0 520 520" className="scene" {...base()} {...p}>
      <defs>
        <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#4a4136" /><stop offset="1" stopColor="#2b2620" /></linearGradient>
        <clipPath id="arch"><path d="M60 500V230c0-110 90-190 200-190s200 80 200 190v270z" /></clipPath>
      </defs>
      <g clipPath="url(#arch)">
        <rect width="520" height="520" fill="url(#sky)" />
        <circle cx="370" cy="150" r="46" fill="#e3a867" opacity=".9" />
        <circle cx="370" cy="150" r="70" fill="#e3a867" opacity=".12" />
        <path d="M0 360c80-50 160-60 260-30s180 10 260-30v220H0z" fill="#4e7343" />
        <path d="M0 410c100-40 200-30 290 0s160 20 230-10v130H0z" fill="#3d5c33" />
        <path d="M0 450c120-30 240-20 340 10 70 20 130 10 180 0v60H0z" fill="#2f4a28" />
        {/* the brand mark itself, in cream, standing in the landscape */}
        <image href="/brand/mark-cream.svg" x="120" y="150" width="280" height="236" />
      </g>
      <path d="M60 500V230c0-110 90-190 200-190s200 80 200 190v270" fill="none" stroke="#f6f1e7" strokeOpacity=".35" strokeWidth="3" />
    </svg>
  );
}

export function StoryArt(p: P) {
  return (
    <svg viewBox="0 0 500 400" {...base()} {...p} style={{ width: "100%", height: "100%" }}>
      <rect width="500" height="400" fill="#e2e9d6" />
      <circle cx="390" cy="90" r="40" fill="#e3a867" opacity=".8" />
      <path d="M0 270c90-40 180-40 260-10s160 20 240-20v160H0z" fill="#a9c08e" />
      <path d="M0 310c120-30 220-20 300 10s140 10 200-10v100H0z" fill="#6f8f58" />
      {[60, 130, 200].map((x, i) => (
        <g key={i} transform={`translate(${x} ${200 + i * 6})`}>
          <rect x="16" y="40" width="10" height="60" fill="#5a4a3a" />
          <circle cx="21" cy="30" r="34" fill="#3d5c33" />
          <circle cx="8" cy="22" r="5" fill="#c3607a" /><circle cx="34" cy="34" r="5" fill="#e3a867" /><circle cx="22" cy="10" r="5" fill="#c3607a" />
        </g>
      ))}
      <g transform="translate(300 180)">
        <path d="M0 120V40L60 0l60 40v80z" fill="#f6f1e7" stroke="#2b2620" strokeWidth="4" />
        <path d="M44 120V80c0-10 8-16 16-16s16 6 16 16v40z" fill="#2b2620" />
        <rect x="14" y="50" width="22" height="20" rx="3" fill="#94501d" />
        <rect x="84" y="50" width="22" height="20" rx="3" fill="#94501d" />
      </g>
    </svg>
  );
}

export function EmptyBasket(p: P) {
  return (
    <svg viewBox="0 0 120 120" {...base()} {...p}>
      <ellipse cx="60" cy="104" rx="42" ry="6" fill="#2b2620" opacity=".08" />
      <path d="M34 58c0-22 52-22 52 0" stroke="#2b2620" strokeWidth="3" fill="none" />
      <path d="M22 58h76l-8 36a8 8 0 0 1-8 6H38a8 8 0 0 1-8-6z" fill="#e6dccb" stroke="#2b2620" strokeWidth="2.5" />
      <path d="M30 72h60M34 86h52" stroke="#2b2620" strokeWidth="2" opacity=".3" />
      <path d="M86 30c6-10 16-12 20-8-5 7-12 10-20 8z" fill="#6f8f58" />
    </svg>
  );
}

export function LostDoor(p: P) {
  return (
    <svg viewBox="0 0 200 200" {...base()} {...p}>
      <ellipse cx="100" cy="184" rx="70" ry="8" fill="#2b2620" opacity=".08" />
      <path d="M40 180V90c0-36 27-60 60-60s60 24 60 60v90z" fill="#e2e9d6" stroke="#2b2620" strokeWidth="4" />
      <path d="M62 180v-80c0-24 17-40 38-40s38 16 38 40v80z" fill="#2b2620" />
      <path d="M82 180v-96M100 180v-104M118 180v-96" stroke="#f6f1e7" strokeWidth="4" />
      <circle cx="100" cy="128" r="6" fill="#e3a867" />
      <path d="M150 52c8-14 22-16 28-10-7 9-17 13-28 10zM30 70c-6-12-2-24 6-26 3 10 0 20-6 26z" fill="#6f8f58" />
    </svg>
  );
}
