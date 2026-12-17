"use client";
import { useActionState, useState } from "react";
import { requestCancel } from "@/app/(shop)/stay/actions";
import type { FormState } from "@/lib/validation";

export function CancelRequest({ code, token }: { code: string; token: string }) {
  const [state, action, pending] = useActionState<FormState, FormData>(requestCancel, null);
  const [open, setOpen] = useState(false);
  if (state?.ok) return <p className="alert alert-success small" role="status">{state.message}</p>;
  if (!open) return <button type="button" className="btn btn-ghost btn-sm" onClick={() => setOpen(true)}>درخواست لغو رزرو</button>;
  return (
    <form action={action} className="stack">
      <input type="hidden" name="code" value={code} /><input type="hidden" name="t" value={token} />
      <div className="field"><label htmlFor="reason">دلیل لغو (اختیاری)</label><textarea id="reason" name="reason" className="textarea" rows={2} maxLength={500} /></div>
      {state?.message && <p className="error-text" role="alert">{state.message}</p>}
      <div className="row-actions">
        <button className="btn btn-danger btn-sm" disabled={pending}>ثبت درخواست لغو</button>
        <button type="button" className="btn btn-ghost btn-sm" onClick={() => setOpen(false)}>منصرف شدم</button>
      </div>
    </form>
  );
}
