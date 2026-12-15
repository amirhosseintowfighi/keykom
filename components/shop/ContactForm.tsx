"use client";
import { useActionState } from "react";
import { sendMessage } from "@/app/(shop)/contact/actions";
import { Field } from "@/components/form/Field";
import type { FormState } from "@/lib/validation";

export function ContactForm() {
  const [s, action, pending] = useActionState<FormState, FormData>(sendMessage, null);
  if (s?.ok) return <div className="alert alert-success" role="status">{s.message}</div>;
  const v = s?.values ?? {}, e = s?.errors ?? {};
  return (
    <form action={action} className="panel form-grid" noValidate>
      <h2>ارسال پیام</h2>
      {s?.message && <div className="alert alert-error" role="alert">{s.message}</div>}
      <div aria-hidden="true" style={{ position: "absolute", left: "-9999px" }}><label>وب‌سایت<input name="website" tabIndex={-1} autoComplete="off" /></label></div>
      <Field name="name" label="نام" defaultValue={v.name} error={e.name} autoComplete="name" required />
      <Field name="contact" label="شماره یا ایمیل" defaultValue={v.contact} error={e.contact} dir="ltr" required />
      <Field name="body" label="پیام" defaultValue={v.body} error={e.body} textarea required />
      <button className="btn" disabled={pending}>{pending ? "در حال ارسال…" : "ارسال پیام"}</button>
    </form>
  );
}
