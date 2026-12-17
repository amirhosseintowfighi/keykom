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
export function StoryArt(p: P) {
  /* The brand mark — a tree with a door in its trunk — drawn as the subject, standing on a plank. */
  return (
    <svg viewBox="0 0 500 400" {...base()} {...p} style={{ width: "100%", height: "100%" }}>
      <rect width="500" height="400" fill="#e2e9d6" />
      <image href="/brand/mark-dark.svg" x="130" y="70" width="240" height="202" opacity=".92" />
      <rect x="70" y="290" width="360" height="14" rx="3" fill={C.bark} />
      <rect x="70" y="304" width="360" height="5" fill={C.ink} opacity=".25" />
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

/** Placeholder for a room without photos: a small cottage with a lit window, in the brand palette. */
export function RoomArt(p: P) {
  return (
    <svg viewBox="0 0 160 120" {...base()} {...p}>
      <rect width="160" height="120" fill={C.sand} />
      <rect x="0" y="92" width="160" height="28" fill={C.leafL} />
      <path d="M34 92V54l46-30 46 30v38z" fill={C.cream} stroke={C.ink} strokeWidth="2.5" strokeLinejoin="round" />
      <path d="M26 58 80 22l54 36" fill="none" stroke={C.bark} strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M70 92V70a10 10 0 0 1 20 0v22z" fill={C.ink} />
      <rect x="44" y="62" width="16" height="14" rx="2" fill={C.amberL} stroke={C.ink} strokeWidth="2" />
      <rect x="100" y="62" width="16" height="14" rx="2" fill={C.amberL} stroke={C.ink} strokeWidth="2" />
      <circle cx="138" cy="80" r="12" fill={C.leaf} /><rect x="136" y="88" width="4" height="8" fill={C.bark} />
    </svg>
  );
}
