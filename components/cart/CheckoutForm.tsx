"use client";
import Link from "next/link";
import { useActionState, useEffect, useRef, useState } from "react";
import { useCart } from "./store";
import { placeOrder, previewQuote } from "@/app/(shop)/checkout/actions";
import { formatPrice, toFa } from "@/lib/format";
import type { FormState } from "@/lib/validation";
import { Field } from "@/components/form/Field";

type Method = { id: number; name: string; description: string; cost: number; free_over: number | null };
type Q = Awaited<ReturnType<typeof previewQuote>>;

export function CheckoutForm({ methods, defaults, providerLabel, testMode }: {
  methods: Method[]; defaults: Record<string, string>; providerLabel: string; testMode: boolean;
}) {
  const lines = useCart();
  const [state, action, pending] = useActionState<FormState, FormData>(placeOrder, null);
  const [shippingId, setShippingId] = useState<number | null>(methods[0]?.id ?? null);
  const [code, setCode] = useState("");
  const [appliedCode, setAppliedCode] = useState("");
  const [q, setQ] = useState<Q | null>(null);
  const [hydrated, setHydrated] = useState(false);
  const alertRef = useRef<HTMLDivElement>(null);
  useEffect(() => setHydrated(true), []);
  // After a failed submit, move focus to the first invalid field (or the summary) so keyboard and screen-reader users land on the problem.
  useEffect(() => {
    if (!state?.message) return;
    const firstBad = Object.keys(state.errors ?? {})[0];
    const el = (firstBad && document.querySelector<HTMLElement>(`[name="${firstBad}"]`)) || alertRef.current;
    el?.focus();
    el?.scrollIntoView({ block: "center", behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  }, [state]);
  const v = { ...defaults, ...(state?.values ?? {}) };
  const e = state?.errors ?? {};

  useEffect(() => {
    if (!hydrated) return;
    let alive = true;
    previewQuote(lines, shippingId, appliedCode || null).then((r) => alive && setQ(r));
    return () => { alive = false; };
  }, [lines, shippingId, appliedCode, hydrated]);

  if (hydrated && !lines.length) {
    return <div className="empty"><h2>سبد خرید خالی است</h2><p className="muted">برای ثبت سفارش ابتدا محصولی به سبد اضافه کنید.</p><Link href="/products" className="btn">دیدن محصولات</Link></div>;
  }

  return (
    <form action={action} className="cart-layout" noValidate>
      <input type="hidden" name="cart" value={JSON.stringify(lines)} />
      <input type="hidden" name="discountCode" value={appliedCode} />
      <div className="stack">
        {state?.message && <div className="alert alert-error" role="alert" tabIndex={-1} ref={alertRef}>{state.message}</div>}
        <fieldset className="panel">
          <legend>اطلاعات گیرنده</legend>
          <div className="form-grid cols-2">
            <Field name="fullName" label="نام و نام خانوادگی" defaultValue={v.fullName} error={e.fullName} autoComplete="name" required />
            <Field name="phone" label="شمارهٔ موبایل" defaultValue={v.phone} error={e.phone} autoComplete="tel" inputMode="tel" dir="ltr" placeholder="09xxxxxxxxx" required />
            <Field name="email" label="ایمیل (اختیاری)" defaultValue={v.email} error={e.email} autoComplete="email" type="email" dir="ltr" />
            <Field name="postalCode" label="کد پستی" defaultValue={v.postalCode} error={e.postalCode} autoComplete="postal-code" inputMode="numeric" dir="ltr" required />
            <Field name="province" label="استان" defaultValue={v.province} error={e.province} autoComplete="address-level1" required />
            <Field name="city" label="شهر" defaultValue={v.city} error={e.city} autoComplete="address-level2" required />
            <Field name="address" label="نشانی کامل" defaultValue={v.address} error={e.address} autoComplete="street-address" textarea className="span-2" required />
            <Field name="note" label="یادداشت سفارش (اختیاری)" defaultValue={v.note} error={e.note} textarea className="span-2" />
          </div>
        </fieldset>
        <fieldset className="panel">
          <legend>روش ارسال</legend>
          {methods.length ? (
            <div className="stack">
              {methods.map((m) => (
                <label key={m.id} className="radio-card">
                  <input type="radio" name="shippingId" value={m.id} checked={shippingId === m.id} onChange={() => setShippingId(m.id)} />
                  <span className="grow"><strong>{m.name}</strong>{m.description && <span className="muted small" style={{ display: "block" }}>{m.description}</span>}
                    {m.free_over != null && <span className="small" style={{ display: "block", color: "var(--leaf)" }}>رایگان برای سفارش‌های بالای {formatPrice(m.free_over)}</span>}</span>
                  <span className="price">{m.cost ? formatPrice(m.cost) : "رایگان"}</span>
                </label>
              ))}
              {e.shippingId && <p className="error-text">{e.shippingId}</p>}
            </div>
          ) : <p className="alert alert-warn">هنوز روش ارسالی فعال نشده است.</p>}
        </fieldset>
      </div>
      <aside className="summary">
        <h2>سفارش شما</h2>
        {!q ? <div className="skeleton" style={{ height: 120 }} aria-busy="true" /> : (
          <>
            {q.lines.map((l) => (
              <div key={l.productId} className="sum-row small"><span>{l.name} × {toFa(l.qty)}</span><span>{formatPrice(l.lineTotal)}</span></div>
            ))}
            {q.problems.map((p, i) => <p key={i} className="error-text">{p}</p>)}
            <div className="sum-row" style={{ borderTop: "1px solid var(--sand)", marginTop: ".5rem", paddingTop: ".6rem" }}><span>جمع کالاها</span><span>{formatPrice(q.subtotal)}</span></div>
            <div className="sum-row"><span>ارسال</span><span>{q.hasShipping ? (q.shippingCost ? formatPrice(q.shippingCost) : "رایگان") : "—"}</span></div>
            {q.discountAmount > 0 && <div className="sum-row" style={{ color: "var(--success)" }}><span>تخفیف</span><span>−{formatPrice(q.discountAmount)}</span></div>}
            <div className="sum-row total"><span>مبلغ قابل پرداخت</span><span>{formatPrice(q.total)}</span></div>
          </>
        )}
        <div className="field" style={{ marginTop: "1rem" }}>
          <label htmlFor="code-input">کد تخفیف</label>
          <div style={{ display: "flex", gap: ".5rem" }}>
            <input id="code-input" className="input" value={code} onChange={(ev) => setCode(ev.target.value)} dir="ltr" maxLength={40} aria-describedby="code-msg" />
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => setAppliedCode(code.trim())}>اعمال</button>
          </div>
          <span id="code-msg" aria-live="polite" className={q?.discountError ? "error-text" : "small"} style={{ color: q?.discountError ? undefined : "var(--success)" }}>
            {appliedCode && q ? (q.discountError ?? (q.discountAmount > 0 ? "کد تخفیف اعمال شد." : "")) : ""}
          </span>
        </div>
        <label className="check small" style={{ marginTop: "1rem", alignItems: "flex-start" }}>
          <input type="checkbox" name="accept" aria-invalid={Boolean(e.accept)} />
          <span><Link href="/info/shipping" target="_blank">قوانین خرید و ارسال</Link> و <Link href="/info/privacy" target="_blank">حریم خصوصی</Link> را خوانده‌ام و می‌پذیرم.</span>
        </label>
        {e.accept && <p className="error-text">{e.accept}</p>}
        <button className="btn btn-block" type="submit" disabled={pending || !q || q.problems.length > 0 || !q.lines.length} style={{ marginTop: "1rem" }}>
          {pending ? "در حال انتقال به درگاه…" : "پرداخت و ثبت سفارش"}
        </button>
        <p className="small muted" style={{ marginTop: ".75rem" }}>
          پرداخت از طریق {providerLabel}. اطلاعات کارت بانکی شما فقط در صفحهٔ درگاه وارد می‌شود و نزد ما ذخیره نمی‌شود.
        </p>
        {testMode && <p className="alert alert-warn small">حالت آزمایشی: هیچ مبلغ واقعی کسر نمی‌شود.</p>}
      </aside>
    </form>
  );
}
