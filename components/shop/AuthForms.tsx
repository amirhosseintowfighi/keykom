"use client";
import Link from "next/link";
import { useActionState } from "react";
import { loginCustomer, registerCustomer } from "@/app/(shop)/account/actions";
import { Field } from "@/components/form/Field";
import type { FormState } from "@/lib/validation";

export function LoginForm({ next }: { next?: string }) {
  const [s, action, pending] = useActionState<FormState, FormData>(loginCustomer, null);
  return (
    <form action={action} className="panel form-grid" noValidate>
      {s?.message && <div className="alert alert-error" role="alert">{s.message}</div>}
      <input type="hidden" name="next" value={next ?? ""} />
      <Field name="phone" label="شمارهٔ موبایل" defaultValue={s?.values?.phone} autoComplete="tel" inputMode="tel" dir="ltr" required />
      <Field name="password" label="گذرواژه" type="password" autoComplete="current-password" dir="ltr" required />
      <button className="btn" disabled={pending}>{pending ? "در حال ورود…" : "ورود"}</button>
      <p className="small muted">حساب ندارید؟ <Link href={`/account/register${next ? `?next=${encodeURIComponent(next)}` : ""}`}>ثبت‌نام کنید</Link></p>
    </form>
  );
}

export function RegisterForm({ next }: { next?: string }) {
  const [s, action, pending] = useActionState<FormState, FormData>(registerCustomer, null);
  const v = s?.values ?? {}, e = s?.errors ?? {};
  return (
    <form action={action} className="panel form-grid" noValidate>
      {s?.message && <div className="alert alert-error" role="alert">{s.message}</div>}
      <input type="hidden" name="next" value={next ?? ""} />
      <Field name="name" label="نام و نام خانوادگی" defaultValue={v.name} error={e.name} autoComplete="name" required />
      <Field name="phone" label="شمارهٔ موبایل" defaultValue={v.phone} error={e.phone} autoComplete="tel" inputMode="tel" dir="ltr" required />
      <Field name="email" label="ایمیل (اختیاری)" defaultValue={v.email} error={e.email} type="email" autoComplete="email" dir="ltr" />
      <Field name="password" label="گذرواژه" type="password" error={e.password} hint="دست‌کم ۱۰ نویسه" autoComplete="new-password" dir="ltr" required />
      <button className="btn" disabled={pending}>{pending ? "در حال ساخت حساب…" : "ساخت حساب"}</button>
      <p className="small muted">حساب دارید؟ <Link href="/account/login">وارد شوید</Link></p>
    </form>
  );
}
