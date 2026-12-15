"use client";
import { useActionState } from "react";
import { adminLogin } from "../actions";
import type { AdminResult } from "@/lib/admin/crud";

export function LoginForm() {
  const [s, action, pending] = useActionState<AdminResult | null, FormData>(adminLogin, null);
  return (
    <form action={action} className="form-grid">
      {s?.message && <div className="alert alert-error" role="alert">{s.message}</div>}
      <div className="field"><label htmlFor="email">ایمیل</label><input id="email" name="email" type="email" className="input" dir="ltr" autoComplete="username" defaultValue={s?.values?.email} key={s?.values?.email} required /></div>
      <div className="field"><label htmlFor="password">گذرواژه</label><input id="password" name="password" type="password" className="input" dir="ltr" autoComplete="current-password" required /></div>
      <button className="btn btn-dark" disabled={pending}>{pending ? "در حال ورود…" : "ورود"}</button>
    </form>
  );
}
