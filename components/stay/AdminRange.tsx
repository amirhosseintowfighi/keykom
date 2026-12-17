"use client";
import { useState } from "react";
import { addDays, diffDays, faDate } from "@/lib/dates";
import { toFa } from "@/lib/format";
import { useFieldError } from "@/components/admin/AdminForm";
import { StayPicker } from "./StayPicker";

/** Range picker for admin forms. Posts `in` and `out` (the day after the last night). */
export function AdminRange({ today, checkIn = "", checkOut = "", label, nightsLabel = "شب", names = ["in", "out"] }: {
  today: string; checkIn?: string; checkOut?: string; label: string; nightsLabel?: string; names?: [string, string];
}) {
  const [ci, setCi] = useState(checkIn);
  const [co, setCo] = useState(checkOut);
  const e0 = useFieldError(names[0]);
  const e1 = useFieldError(names[1]);
  const err = e0 || e1;
  return (
    <div className="field span-2">
      <span className="label-like">{label}</span>
      <input type="hidden" name={names[0]} value={ci} /><input type="hidden" name={names[1]} value={co} />
      <StayPicker today={today} minDate={addDays(today, -400)} maxDate={addDays(today, 730)} checkIn={ci} checkOut={co} onChange={(a, b) => { setCi(a); setCo(b); }} />
      <p className="small" aria-live="polite">
        {ci && co ? <>شب‌های {faDate(ci)} تا {faDate(addDays(co, -1))} — {toFa(diffDays(ci, co))} {nightsLabel} (خروج {faDate(co)})</> : ci ? "روز پایان را انتخاب کنید." : "روز شروع را انتخاب کنید."}
      </p>
      {err && <span className="error-text" role="alert">{err}</span>}
    </div>
  );
}
