"use client";
import { useActionState } from "react";
import { trackOrder } from "@/app/(shop)/track/actions";
import { Field } from "@/components/form/Field";
import type { FormState } from "@/lib/validation";

export function TrackForm() {
  const [s, action, pending] = useActionState<FormState, FormData>(trackOrder, null);
  return (
    <form action={action} className="panel form-grid" noValidate>
      {s?.message && <div className="alert alert-error" role="alert">{s.message}</div>}
      <Field name="code" label="کد سفارش یا رزرو" defaultValue={s?.values?.code} dir="ltr" placeholder="KK-… یا ST-…" autoComplete="off" required />
      <Field name="phone" label="شمارهٔ موبایل ثبت‌شده در سفارش" defaultValue={s?.values?.phone} dir="ltr" inputMode="tel" autoComplete="tel" required />
      <button className="btn" disabled={pending}>{pending ? "در حال جست‌وجو…" : "پیگیری سفارش"}</button>
    </form>
  );
}
