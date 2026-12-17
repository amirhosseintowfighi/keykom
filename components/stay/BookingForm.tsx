"use client";
import Link from "next/link";
import { useActionState, useEffect, useRef, useState } from "react";
import { placeBooking, previewStay } from "@/app/(shop)/stay/actions";
import { faDate } from "@/lib/dates";
import { formatPrice, toFa } from "@/lib/format";
import type { FormState } from "@/lib/validation";
import { Field } from "@/components/form/Field";

type Quote = { nights: { date: string; price: number; label: string }[]; nightsTotal: number; extraGuests: number; extraTotal: number; total: number; payNow: number };
const ARRIVALS = ["", "۱۲ تا ۱۴", "۱۴ تا ۱۶", "۱۶ تا ۱۸", "۱۸ تا ۲۰", "۲۰ تا ۲۲", "بعد از ۲۲"];

export function BookingForm({ slug, req, back, quote, defaults, providerLabel, testMode, depositPercent }: {
  slug: string; req: { checkIn: string; checkOut: string; adults: number; children: number }; back: string; quote: Quote;
  defaults: Record<string, string>; providerLabel: string; testMode: boolean; depositPercent: number;
}) {
  const [state, action, pending] = useActionState<FormState, FormData>(placeBooking, null);
  const [code, setCode] = useState("");
  const [applied, setApplied] = useState("");
  const [disc, setDisc] = useState<{ amount: number; total: number; payNow: number; error?: string } | null>(null);
  const alertRef = useRef<HTMLDivElement>(null);
  const v = { ...defaults, ...(state?.values ?? {}) };
  const e = state?.errors ?? {};

  useEffect(() => {
    if (!state?.message) return;
    const first = Object.keys(state.errors ?? {})[0];
    const el = (first && document.querySelector<HTMLElement>(`[name="${first}"]`)) || alertRef.current;
    el?.focus();
  }, [state]);

  async function apply() {
    const c = code.trim();
    setApplied(c);
    if (!c) { setDisc(null); return; }
    const r = await previewStay(slug, req.checkIn, req.checkOut, req.adults, req.children, c);
    setDisc(r.ok ? { amount: r.discountAmount, total: r.total, payNow: r.payNow } : { amount: 0, total: quote.total, payNow: quote.payNow, error: r.error });
  }
  const total = disc && !disc.error ? disc.total : quote.total;
  const payNow = disc && !disc.error ? disc.payNow : quote.payNow;

  return (
    <form action={action} className="cart-layout" noValidate>
      {[["slug", slug], ["in", req.checkIn], ["out", req.checkOut], ["adults", String(req.adults)], ["children", String(req.children)], ["discountCode", disc?.error ? "" : applied]]
        .map(([n, val]) => <input key={n} type="hidden" name={n} value={val} />)}
      <div className="stack">
        {state?.message && <div className="alert alert-error" role="alert" tabIndex={-1} ref={alertRef}>{state.message}</div>}
        <fieldset className="panel">
          <legend>اطلاعات مهمان اصلی</legend>
          <div className="form-grid cols-2">
            <Field name="fullName" label="نام و نام خانوادگی" defaultValue={v.fullName} error={e.fullName} autoComplete="name" required />
            <Field name="phone" label="شمارهٔ موبایل" defaultValue={v.phone} error={e.phone} autoComplete="tel" inputMode="tel" dir="ltr" placeholder="09xxxxxxxxx" required />
            <Field name="email" label="ایمیل (اختیاری)" defaultValue={v.email} error={e.email} autoComplete="email" type="email" dir="ltr" />
            <Field name="nationalId" label="کد ملی (اختیاری؛ هنگام پذیرش لازم است)" defaultValue={v.nationalId} error={e.nationalId} inputMode="numeric" dir="ltr" />
            <div className="field">
              <label htmlFor="arrivalTime">ساعت تقریبی رسیدن</label>
              <select id="arrivalTime" name="arrivalTime" className="select" defaultValue={v.arrivalTime ?? ""}>
                {ARRIVALS.map((a) => <option key={a} value={a}>{a || "هنوز نمی‌دانم"}</option>)}
              </select>
            </div>
            <Field name="note" label="درخواست یا توضیح (اختیاری)" defaultValue={v.note} error={e.note} textarea className="span-2" />
          </div>
        </fieldset>
      </div>
      <aside className="summary">
        <h2>رزرو شما</h2>
        <div className="sum-row small"><span>ورود</span><span>{faDate(req.checkIn, "weekday")}</span></div>
        <div className="sum-row small"><span>خروج</span><span>{faDate(req.checkOut, "weekday")}</span></div>
        <div className="sum-row small"><span>مهمان</span><span>{toFa(req.adults)} بزرگسال{req.children ? `، ${toFa(req.children)} کودک` : ""}</span></div>
        <details className="small" style={{ marginBlock: ".5rem" }}>
          <summary>قیمت هر شب</summary>
          {quote.nights.map((n) => <div key={n.date} className="sum-row"><span>{faDate(n.date, "short")}{n.label ? ` (${n.label})` : ""}</span><span>{formatPrice(n.price)}</span></div>)}
        </details>
        <div className="sum-row" style={{ borderTop: "1px solid var(--sand)", paddingTop: ".6rem" }}><span>{toFa(quote.nights.length)} شب</span><span>{formatPrice(quote.nightsTotal)}</span></div>
        {quote.extraTotal > 0 && <div className="sum-row"><span>{toFa(quote.extraGuests)} نفر اضافه</span><span>{formatPrice(quote.extraTotal)}</span></div>}
        {disc && !disc.error && disc.amount > 0 && <div className="sum-row" style={{ color: "var(--success)" }}><span>تخفیف</span><span>−{formatPrice(disc.amount)}</span></div>}
        <div className="sum-row total"><span>جمع کل</span><span>{formatPrice(total)}</span></div>
        {depositPercent < 100 && <>
          <div className="sum-row"><span>پرداخت آنلاین الان ({toFa(depositPercent)}٪)</span><strong>{formatPrice(payNow)}</strong></div>
          <div className="sum-row small muted"><span>باقی‌مانده هنگام ورود</span><span>{formatPrice(total - payNow)}</span></div>
        </>}
        <div className="field" style={{ marginTop: "1rem" }}>
          <label htmlFor="code-input">کد تخفیف</label>
          <div style={{ display: "flex", gap: ".5rem" }}>
            <input id="code-input" className="input" value={code} onChange={(ev) => setCode(ev.target.value)} dir="ltr" maxLength={40} aria-describedby="code-msg" />
            <button type="button" className="btn btn-ghost btn-sm" onClick={apply}>اعمال</button>
          </div>
          <span id="code-msg" aria-live="polite" className={disc?.error || e.discountCode ? "error-text" : "small"} style={{ color: disc?.error || e.discountCode ? undefined : "var(--success)" }}>
            {e.discountCode ?? (disc ? disc.error ?? (disc.amount > 0 ? "کد تخفیف اعمال شد." : "") : "")}
          </span>
        </div>
        <label className="check small" style={{ marginTop: "1rem", alignItems: "flex-start" }}>
          <input type="checkbox" name="accept" aria-invalid={Boolean(e.accept)} />
          <span><Link href="/stay#policy" target="_blank">قوانین اقامت و لغو</Link> و <Link href="/info/privacy" target="_blank">حریم خصوصی</Link> را خوانده‌ام و می‌پذیرم.</span>
        </label>
        {e.accept && <p className="error-text">{e.accept}</p>}
        <button className="btn btn-block" type="submit" disabled={pending} style={{ marginTop: "1rem" }}>{pending ? "در حال انتقال به درگاه…" : `پرداخت ${formatPrice(payNow)} و ثبت رزرو`}</button>
        <p className="small muted" style={{ marginTop: ".75rem" }}>اتاق تا ۲۰ دقیقه برای شما نگه داشته می‌شود. پرداخت از طریق {providerLabel}؛ اطلاعات کارت فقط در صفحهٔ درگاه وارد می‌شود و نزد ما ذخیره نمی‌شود.</p>
        {testMode && <p className="alert alert-warn small">حالت آزمایشی: هیچ مبلغ واقعی کسر نمی‌شود.</p>}
        <p className="small"><Link href={back}>تغییر تاریخ یا تعداد مهمان</Link></p>
      </aside>
    </form>
  );
}
