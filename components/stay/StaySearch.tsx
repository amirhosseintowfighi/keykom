"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { faDate } from "@/lib/dates";
import { toFa } from "@/lib/format";
import { StayPicker } from "./StayPicker";

/** Date + guest search on the rooms list. Results are filtered on the server from the query string. */
export function StaySearch({ today, maxDate, checkIn, checkOut, guests }: { today: string; maxDate: string; checkIn: string; checkOut: string; guests: number }) {
  const [ci, setCi] = useState(checkIn);
  const [co, setCo] = useState(checkOut);
  const [g, setG] = useState(guests);
  const [open, setOpen] = useState(!checkIn);
  const router = useRouter();
  return (
    <section className="stay-search panel" aria-label="جست‌وجوی اتاق خالی">
      <div className="stay-search-row">
        <button type="button" className="date-btn" onClick={() => setOpen((o) => !o)} aria-expanded={open} aria-controls="stay-cal">
          <span className="small muted">ورود</span><strong>{ci ? faDate(ci) : "انتخاب تاریخ"}</strong>
        </button>
        <button type="button" className="date-btn" onClick={() => setOpen((o) => !o)} aria-expanded={open} aria-controls="stay-cal">
          <span className="small muted">خروج</span><strong>{co ? faDate(co) : "انتخاب تاریخ"}</strong>
        </button>
        <div className="field" style={{ margin: 0 }}>
          <label htmlFor="s-guests" className="small muted">تعداد مهمان</label>
          <select id="s-guests" className="select" value={g} onChange={(e) => setG(Number(e.target.value))}>
            {Array.from({ length: 12 }, (_, i) => i + 1).map((n) => <option key={n} value={n}>{toFa(n)} نفر</option>)}
          </select>
        </div>
        <button type="button" className="btn" disabled={!ci || !co} onClick={() => router.push(`/stay?in=${ci}&out=${co}&guests=${g}`)}>نمایش اتاق‌های خالی</button>
      </div>
      {open && (
        <div id="stay-cal" style={{ marginTop: "1rem" }}>
          <StayPicker today={today} maxDate={maxDate} checkIn={ci} checkOut={co} onChange={(a, b) => { setCi(a); setCo(b); if (b) setOpen(false); }} />
        </div>
      )}
    </section>
  );
}
