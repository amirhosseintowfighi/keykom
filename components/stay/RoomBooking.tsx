"use client";
import { useCallback, useEffect, useState } from "react";
import { loadCalendar, previewStay } from "@/app/(shop)/stay/actions";
import { diffDays, faDate } from "@/lib/dates";
import { formatPrice, toFa } from "@/lib/format";
import { StayPicker, type DayInfo } from "./StayPicker";

type Q = Awaited<ReturnType<typeof previewStay>>;

export function RoomBooking({ slug, today, maxDate, maxGuests, baseGuests, initial, start, depositPercent, enabled }: {
  slug: string; today: string; maxDate: string; maxGuests: number; baseGuests: number; initial: DayInfo[];
  start: { in: string; out: string; adults: number; children: number }; depositPercent: number; enabled: boolean;
}) {
  const [ci, setCi] = useState(start.in);
  const [co, setCo] = useState(start.out);
  const [adults, setAdults] = useState(Math.min(start.adults, maxGuests));
  const [children, setChildren] = useState(Math.min(start.children, maxGuests - 1));
  const [q, setQ] = useState<Q | null>(null);
  const load = useCallback((from: string) => loadCalendar(slug, from), [slug]);

  useEffect(() => {
    if (!ci || !co) { setQ(null); return; }
    let alive = true;
    previewStay(slug, ci, co, adults, children, null).then((r) => alive && setQ(r));
    return () => { alive = false; };
  }, [slug, ci, co, adults, children]);

  const opts = (from: number, to: number) => Array.from({ length: to - from + 1 }, (_, i) => from + i);
  const nights = ci && co ? diffDays(ci, co) : 0;
  const href = `/stay/${encodeURIComponent(slug)}/book?in=${ci}&out=${co}&adults=${adults}&children=${children}`;

  return (
    <div className="booking-box">
      <StayPicker today={today} maxDate={maxDate} checkIn={ci} checkOut={co} onChange={(a, b) => { setCi(a); setCo(b); }} load={load} initial={initial} />
      <div className="booking-side">
        <div className="booking-dates">
          <div><span className="small muted">ورود</span><strong>{ci ? faDate(ci, "weekday") : "—"}</strong></div>
          <div><span className="small muted">خروج</span><strong>{co ? faDate(co, "weekday") : "—"}</strong></div>
        </div>
        <div className="form-grid cols-2">
          <div className="field">
            <label htmlFor="adults">بزرگسال</label>
            <select id="adults" className="select" value={adults} onChange={(e) => { const a = Number(e.target.value); setAdults(a); setChildren((c) => Math.min(c, maxGuests - a)); }}>
              {opts(1, maxGuests).map((n) => <option key={n} value={n}>{toFa(n)} نفر</option>)}
            </select>
          </div>
          <div className="field">
            <label htmlFor="children">کودک (۳ تا ۱۲ سال)</label>
            <select id="children" className="select" value={children} onChange={(e) => setChildren(Number(e.target.value))}>
              {opts(0, maxGuests - adults).map((n) => <option key={n} value={n}>{n ? `${toFa(n)} نفر` : "ندارد"}</option>)}
            </select>
          </div>
        </div>
        <p className="small muted">قیمت پایه برای {toFa(baseGuests)} نفر است؛ کودک زیر ۳ سال حساب نمی‌شود.</p>

        <div aria-live="polite">
          {!ci ? <p className="small muted">روی تقویم، روز ورود و بعد روز خروج را بزنید.</p>
          : !co ? <p className="small muted">حالا روز خروج را انتخاب کنید.</p>
          : !q ? <div className="skeleton" style={{ height: 96 }} />
          : !q.ok ? <p className="alert alert-error small" role="alert">{q.error}</p>
          : (
            <div>
              <div className="sum-row"><span>{toFa(nights)} شب اقامت</span><span>{formatPrice(q.nightsTotal)}</span></div>
              {q.extraTotal > 0 && <div className="sum-row"><span>{toFa(q.extraGuests)} نفر اضافه</span><span>{formatPrice(q.extraTotal)}</span></div>}
              <div className="sum-row total"><span>جمع کل</span><span>{formatPrice(q.total)}</span></div>
              {depositPercent < 100 && <div className="sum-row small"><span>پیش‌پرداخت آنلاین ({toFa(depositPercent)}٪)</span><span>{formatPrice(q.payNow)}</span></div>}
            </div>
          )}
        </div>
        {enabled ? (
          q?.ok ? <a className="btn btn-block" href={href}>ادامهٔ رزرو</a>
                : <button type="button" className="btn btn-block" disabled>ادامهٔ رزرو</button>
        ) : <p className="alert alert-info small">رزرو آنلاین فعلاً فعال نیست. برای رزرو <a href="/contact">با ما تماس بگیرید</a>.</p>}
      </div>
    </div>
  );
}
