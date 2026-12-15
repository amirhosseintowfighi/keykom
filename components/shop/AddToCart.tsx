"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { cart } from "@/components/cart/store";
import { toFa } from "@/lib/format";

export function AddToCart({ id, name, max, compact, priceLabel }: { id: number; name: string; max: number; compact?: boolean; priceLabel?: string }) {
  const [qty, setQty] = useState(1);
  const [toast, setToast] = useState(false);
  const [offscreen, setOffscreen] = useState(false);
  const rowRef = useRef<HTMLDivElement>(null);
  // On small screens, keep a compact buy bar at the bottom once the main button has scrolled away.
  useEffect(() => {
    if (compact || !rowRef.current) return;
    const io = new IntersectionObserver(([e]) => setOffscreen(!e.isIntersecting && e.boundingClientRect.top < 0), { threshold: 0 });
    io.observe(rowRef.current);
    return () => io.disconnect();
  }, [compact]);
  useEffect(() => { if (!toast) return; const t = setTimeout(() => setToast(false), 4000); return () => clearTimeout(t); }, [toast]);
  const limit = Math.min(max, 20);
  const add = () => { cart.add(id, compact ? 1 : qty); setToast(true); };
  return (
    <>
      {compact ? (
        <button type="button" className="btn btn-sm" onClick={add} aria-label={`افزودن ${name} به سبد`} style={{ position: "relative", zIndex: 2 }}>افزودن</button>
      ) : (
        <div className="buy-row" ref={rowRef}>
          <div className="qty" role="group" aria-label="تعداد">
            <button type="button" onClick={() => setQty((q) => Math.min(limit, q + 1))} aria-label="افزایش تعداد" disabled={qty >= limit}>+</button>
            <output aria-live="polite">{toFa(qty)}</output>
            <button type="button" onClick={() => setQty((q) => Math.max(1, q - 1))} aria-label="کاهش تعداد" disabled={qty <= 1}>−</button>
          </div>
          <button type="button" className="btn" onClick={add} style={{ flex: 1, minWidth: 180 }}>افزودن به سبد خرید</button>
        </div>
      )}
      {!compact && offscreen && !toast && (
        <div className="sticky-buy" aria-label="خرید سریع">
          <span><strong>{name}</strong>{priceLabel && <span className="muted small">{priceLabel}</span>}</span>
          <button type="button" className="btn btn-sm" onClick={add}>افزودن به سبد</button>
        </div>
      )}
      {toast && (
        <div className="toast" role="status">
          <span>«{name}» به سبد اضافه شد.</span>
          <Link href="/cart">مشاهدهٔ سبد</Link>
        </div>
      )}
    </>
  );
}
