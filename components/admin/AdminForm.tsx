"use client";
import { useBlurCheck } from "@/components/form/useBlurCheck";
import { createContext, useContext, useEffect, useState, useTransition, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import type { AdminResult } from "@/lib/admin/crud";

const Ctx = createContext<Record<string, string>>({});
export const useFieldError = (name: string) => useContext(Ctx)[name];

/**
 * Calls a server action without React's automatic form reset, so input survives validation errors.
 * Server actions keep Next.js' built-in origin (CSRF) check; authorization happens inside each action.
 */
export function AdminForm({ action, children, className, resetOnSuccess, confirm, encType }: {
  action: (fd: FormData) => Promise<AdminResult | void>; children: ReactNode; className?: string; resetOnSuccess?: boolean; confirm?: string; encType?: string;
}) {
  const [state, setState] = useState<AdminResult | null>(null);
  const [pending, start] = useTransition();
  const [dirty, setDirty] = useState(false);
  const router = useRouter();
  // Ask before closing or reloading the tab while there are unsaved edits.
  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => { e.preventDefault(); };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);
  return (
    <form
      onInput={() => setDirty(true)}
      onChange={() => setDirty(true)}
      className={className}
      encType={encType}
      noValidate
      aria-busy={pending}
      onSubmit={(e) => {
        e.preventDefault();
        if (confirm && !window.confirm(confirm)) return;
        const form = e.currentTarget;
        const fd = new FormData(form);
        start(async () => {
          const r = (await action(fd)) ?? null;
          setState(r);
          if (r?.ok) {
            setDirty(false);
            if (resetOnSuccess) form.reset();
            // never re-submit already uploaded files on the next save
            form.querySelectorAll<HTMLInputElement>('input[type="file"]').forEach((i) => { i.value = ""; });
            router.refresh();
          } else if (r?.errors) {
            // move focus to the first field the server rejected
            const first = Object.keys(r.errors)[0];
            if (first) requestAnimationFrame(() => form.querySelector<HTMLElement>(`[name="${CSS.escape(first)}"]`)?.focus());
          }
        });
      }}
    >
      <Ctx.Provider value={state?.errors ?? {}}>
        {state?.message && (
          <div className={`alert ${state.ok ? "alert-success" : "alert-error"}`} role={state.ok ? "status" : "alert"} style={{ marginBottom: "1rem" }}>{state.message}</div>
        )}
        <fieldset disabled={pending} style={{ display: "contents" }}>{children}</fieldset>
      </Ctx.Provider>
    </form>
  );
}

type FieldProps = {
  name: string; label: string; defaultValue?: string | number | null; type?: string; hint?: string; textarea?: boolean;
  rows?: number; required?: boolean; dir?: "ltr" | "rtl"; className?: string; options?: { value: string | number; label: string }[];
  placeholder?: string; inputMode?: "numeric" | "text" | "email"; accept?: string; multiple?: boolean;
};

export function AField({ name, label, defaultValue, type = "text", hint, textarea, rows, required, dir, className, options, placeholder, inputMode, accept, multiple }: FieldProps) {
  const { error, onBlur, onInput } = useBlurCheck(useFieldError(name), label);
  const id = `a-${name}`;
  const common = {
    id, name, "aria-invalid": error ? true : undefined, "aria-describedby": [error && `${id}-e`, hint && `${id}-h`].filter(Boolean).join(" ") || undefined,
    required, dir, placeholder, onBlur, onInput, spellCheck: dir === "ltr" || type === "email" ? false : undefined,
  };
  const dv = defaultValue == null ? "" : String(defaultValue);
  return (
    <div className={`field ${className ?? ""}`}>
      <label htmlFor={id}>{label}{required && <span aria-hidden="true" style={{ color: "var(--danger)" }}> *</span>}</label>
      {options ? (
        <select className="select" defaultValue={dv} {...common}>{options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}</select>
      ) : textarea ? (
        <textarea className="textarea" rows={rows ?? 4} defaultValue={dv} {...common} />
      ) : (
        <input className="input" type={type} defaultValue={type === "file" ? undefined : dv} inputMode={inputMode} accept={accept} multiple={multiple} {...common} />
      )}
      {hint && <span id={`${id}-h`} className="hint">{hint}</span>}
      {error && <span id={`${id}-e`} className="error-text" role="alert">{error}</span>}
    </div>
  );
}

export function ACheck({ name, label, defaultChecked }: { name: string; label: string; defaultChecked?: boolean | number }) {
  return <label className="check"><input type="checkbox" name={name} defaultChecked={Boolean(defaultChecked)} /> {label}</label>;
}

export function Submit({ children = "ذخیره", variant = "" }: { children?: ReactNode; variant?: string }) {
  return <button type="submit" className={`btn ${variant}`}>{children}</button>;
}

/** Small inline form for one-click actions (delete, toggle) with optional confirmation. */
export function ActionButton({ action, id, label, confirm, variant = "btn-ghost btn-sm" }: {
  action: (fd: FormData) => Promise<AdminResult | void>; id: number | string; label: string; confirm?: string; variant?: string;
}) {
  return (
    <AdminForm action={action} confirm={confirm} className="inline-form">
      <input type="hidden" name="id" value={id} />
      <button type="submit" className={`btn ${variant}`}>{label}</button>
    </AdminForm>
  );
}
