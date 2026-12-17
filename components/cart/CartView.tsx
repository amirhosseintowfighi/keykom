"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { cart, useCart } from "./store";
import { cartView } from "@/app/(shop)/checkout/actions";
import { formatPrice, toFa } from "@/lib/format";
import { CategoryArt, EmptyBasket } from "@/components/illustrations";
import { TrashIcon } from "@/components/icons";

type Item = Awaited<ReturnType<typeof cartView>>[number];

export function CartView({ freeOver }: { freeOver: number | null }) {
  const lines = useCart();
  const [items, setItems] = useState<Item[] | null>(null);
  const [hydrated, setHydrated] = useState(false);
  const key = lines.map((l) => l.id).sort().join(",");

  useEffect(() => setHydrated(true), []);
  useEffect(() => {
    if (!hydrated) return;
    let alive = true;
    cartView(lines).then((r) => alive && setItems(r)).catch(() => alive && setItems([]));
    return () => { alive = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, hydrated]);

  if (!hydrated || (lines.length > 0 && items === null)) {
    return <div aria-busy="true" aria-live="polite"><span className="sr-only">در حال بارگذاری سبد…</span>{[1, 2].map((i) => <div key={i} className="skeleton" style={{ height: 96, marginBottom: 12 }} />)}</div>;
  }
  if (!lines.length) {
    return (
      <div className="empty">
        <EmptyBasket />
        <h2>سبد خرید شما خالی است</h2>
        <p className="muted">محصولات مزرعه را ببینید و هرچه دوست دارید به سبد اضافه کنید.</p>
        <Link href="/products" className="btn">دیدن محصولات</Link>
      </div>
    );
  }

  const byId = new Map(items!.map((i) => [i.id, i]));
  const rows = lines.map((l) => ({ line: l, item: byId.get(l.id) }));
  let subtotal = 0;
  let blocked = false;
  for (const { line, item } of rows) {
    if (!item || item.price == null || item.stock <= 0) { blocked = true; continue; }
    if (line.qty > item.stock) blocked = true;
    subtotal += item.price * Math.min(line.qty, item.stock);
  }

  return (
    <div className="cart-layout">
      <section aria-labelledby="cart-items-h">
        <h2 id="cart-items-h" className="sr-only">کالاهای سبد</h2>
        {rows.map(({ line, item }) => (
          <div key={line.id} className="cart-line">
            <div className="thumb">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              {item?.image ? <img src={item.image} alt="" width={84} height={84} /> : <CategoryArt kind={item?.illustration} />}
            </div>
            <div>
              {item ? <h3><Link href={`/product/${item.slug}`}>{item.name}</Link></h3> : <h3>کالای حذف‌شده</h3>}
              <div className="muted small">{item?.weight}{item?.price != null ? ` · ${formatPrice(item.price)}` : ""}</div>
              {item && item.stock > 0 && line.qty > item.stock && <div className="error-text">فقط {toFa(item.stock)} عدد موجود است.</div>}
              {(!item || item.stock <= 0 || item.price == null) && <div className="error-text">این کالا در حال حاضر قابل خرید نیست؛ آن را حذف کنید.</div>}
              <div className="actions">
                {item && item.stock > 0 && (
                  <div className="qty" role="group" aria-label={`تعداد ${item.name}`}>
                    <button type="button" onClick={() => cart.set(line.id, line.qty + 1)} disabled={line.qty >= Math.min(20, item.stock)} aria-label="افزایش">+</button>
                    <output aria-live="polite">{toFa(line.qty)}</output>
                    <button type="button" onClick={() => cart.set(line.id, line.qty - 1)} aria-label="کاهش">−</button>
                  </div>
                )}
                <button type="button" className="link-btn link-danger" onClick={() => cart.remove(line.id)} style={{ display: "inline-flex", gap: 4, alignItems: "center" }}>
                  <TrashIcon width={16} height={16} /> حذف
                </button>
              </div>
            </div>
            <div className="price">{item?.price != null ? formatPrice(item.price * line.qty) : "—"}</div>
          </div>
        ))}
      </section>
      <aside className="summary" aria-label="خلاصهٔ سفارش">
        <h2>خلاصهٔ سبد</h2>
        <div className="sum-row"><span>جمع کالاها</span><span>{formatPrice(subtotal)}</span></div>
        <div className="sum-row muted small"><span>هزینهٔ ارسال</span><span>در مرحلهٔ بعد</span></div>
        {freeOver != null && subtotal > 0 && (
          <div className="small" aria-live="polite" style={{ margin: ".5rem 0" }}>
            {subtotal >= freeOver ? <span style={{ color: "var(--success)", fontWeight: 500 }}>ارسال این سفارش رایگان است.</span>
              : <span>{formatPrice(freeOver - subtotal)} دیگر تا ارسال رایگان</span>}
            <div className="progress" role="progressbar" aria-label="پیشرفت تا ارسال رایگان" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.min(100, Math.round((subtotal / freeOver) * 100))}>
              <span style={{ width: `${Math.min(100, (subtotal / freeOver) * 100)}%` }} />
            </div>
          </div>
        )}
        <div className="sum-row total"><span>جمع</span><span>{formatPrice(subtotal)}</span></div>
        {blocked && (
          <div role="alert">
            <p className="error-text" style={{ marginBottom: ".4rem" }}>برخی کالاها ناموجودند یا تعدادشان بیش از موجودی است.</p>
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => {
              for (const { line, item } of rows) {
                if (!item || item.price == null || item.stock <= 0) cart.remove(line.id);
                else if (line.qty > item.stock) cart.set(line.id, item.stock);
              }
            }}>اصلاح خودکار سبد</button>
          </div>
        )}
        <Link href="/checkout" className="btn btn-block" aria-disabled={blocked} style={{ marginTop: "1rem" }}>ادامه و ثبت نشانی</Link>
        <Link href="/products" className="btn btn-ghost btn-block" style={{ marginTop: ".5rem" }}>ادامهٔ خرید</Link>
      </aside>
    </div>
  );
}
