"use client";
import { useEffect, useMemo, useState } from "react";
import { addDays, faDate, jMonth, jParts, nextJMonth, nightsOf, prevJMonth } from "@/lib/dates";
import { formatNumber, toFa } from "@/lib/format";
import { ChevronIcon } from "@/components/icons";

export type DayInfo = { date: string; free: boolean; price: number; label: string };
const WEEK = ["ش", "ی", "د", "س", "چ", "پ", "ج"];

/**
 * Jalali two-month range picker. With `load`, nights that are full or closed can't be chosen
 * and each day shows its price (thousand toman).
 */
export function StayPicker({ today, minDate = today, maxDate, checkIn, checkOut, onChange, load, initial }: {
  today: string; minDate?: string; maxDate: string; checkIn: string; checkOut: string;
  onChange: (checkIn: string, checkOut: string) => void;
  load?: (from: string) => Promise<DayInfo[]>; initial?: DayInfo[];
}) {
  const [month, setMonth] = useState(() => jMonth(checkIn || today).first);
  const [days, setDays] = useState<Map<string, DayInfo>>(() => new Map((initial ?? []).map((d) => [d.date, d])));
  const [loading, setLoading] = useState(false);
  const second = nextJMonth(month);
  const end = nextJMonth(second);

  useEffect(() => {
    if (!load) return;
    if (days.has(month) && days.has(addDays(end, -1))) return;
    let alive = true;
    setLoading(true);
    load(month).then((rows) => {
      if (!alive) return;
      setDays((m) => { const n = new Map(m); rows.forEach((r) => n.set(r.date, r)); return n; });
      setLoading(false);
    });
    return () => { alive = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [month, load]);

  const known = (d: string) => !load || days.has(d);
  const freeNight = (d: string) => !load || days.get(d)?.free === true;
  const rangeFree = (a: string, b: string) => nightsOf(a, b).every((d) => known(d) && freeNight(d));
  const choosingOut = Boolean(checkIn && !checkOut);

  function pick(d: string) {
    if (choosingOut && d > checkIn && rangeFree(checkIn, d)) onChange(checkIn, d);
    else onChange(d, "");
  }

  const canStart = (d: string) => d >= minDate && d < maxDate && freeNight(d);
  const enabled = (d: string) => (choosingOut && d > checkIn ? rangeFree(checkIn, d) && d <= addDays(maxDate, 1) : canStart(d));

  const months = useMemo(() => [month, second].map((m) => jMonth(m)), [month, second]);
  return (
    <div className="picker" aria-busy={loading}>
      <div className="picker-nav">
        <button type="button" className="icon-btn" onClick={() => setMonth(prevJMonth(month))} disabled={month <= jMonth(minDate).first} aria-label="ماه قبل">
          <ChevronIcon style={{ transform: "scaleX(-1)" }} />
        </button>
        <span className="small muted" aria-live="polite">
          {choosingOut ? "تاریخ خروج را انتخاب کنید" : "تاریخ ورود را انتخاب کنید"}
        </span>
        <button type="button" className="icon-btn" onClick={() => setMonth(nextJMonth(month))} disabled={second > maxDate} aria-label="ماه بعد">
          <ChevronIcon />
        </button>
      </div>
      <div className="picker-months">
        {months.map((m) => (
          <div key={m.first} className="picker-month">
            <div className="picker-title">{m.title}</div>
            <div className="picker-grid" role="group" aria-label={m.title}>
              {WEEK.map((w, i) => <span key={i} className="picker-wd" aria-hidden="true">{w}</span>)}
              {Array.from({ length: m.lead }, (_, i) => <span key={`b${i}`} />)}
              {Array.from({ length: m.length }, (_, i) => {
                const d = addDays(m.first, i);
                const info = days.get(d);
                const on = enabled(d);
                const sel = d === checkIn || d === checkOut;
                const inRange = checkIn && checkOut && d > checkIn && d < checkOut;
                const full = Boolean(load && info && !info.free);
                const state = d === checkIn ? "، تاریخ ورود" : d === checkOut ? "، تاریخ خروج" : full ? "، پر یا بسته" : "";
                return (
                  <button key={d} type="button" disabled={!on}
                    className={`picker-day${sel ? " sel" : ""}${inRange ? " range" : ""}${full ? " full" : ""}${d === today ? " today" : ""}`}
                    aria-pressed={sel} aria-label={`${faDate(d, "weekday")}${info && load && info.free ? `، ${formatNumber(info.price)} تومان` : ""}${state}`}
                    onClick={() => pick(d)}>
                    <span>{toFa(jParts(d).d)}</span>
                    {load && info?.free && d >= today && <small>{formatNumber(Math.round(info.price / 1000))}</small>}
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </div>
      {load && <p className="small muted picker-legend">اعداد زیر هر روز، قیمت آن شب به هزار تومان است. روزهای کم‌رنگ پر یا بسته‌اند.</p>}
    </div>
  );
}
