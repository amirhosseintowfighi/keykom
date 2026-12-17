"use client";
import type { InputHTMLAttributes } from "react";
import { useBlurCheck } from "./useBlurCheck";

type Props = Omit<InputHTMLAttributes<HTMLInputElement>, "name"> & {
  name: string; label: string; error?: string; hint?: string; textarea?: boolean; rows?: number;
};

/** Accessible labelled input with error + hint wiring. */
export function Field({ name, label, error: serverError, hint, textarea, className, rows, id, ...rest }: Props) {
  const { error, onBlur, onInput } = useBlurCheck(serverError, label);
  const fid = id ?? `f-${name}`;
  const describedBy = [error ? `${fid}-err` : null, hint ? `${fid}-hint` : null].filter(Boolean).join(" ") || undefined;
  return (
    <div className={`field ${className ?? ""}`}>
      <label htmlFor={fid}>{label}{rest.required && <span aria-hidden="true" style={{ color: "var(--danger)" }}> *</span>}</label>
      {textarea ? (
        <textarea id={fid} name={name} className="textarea" rows={rows} aria-invalid={error ? true : undefined} aria-describedby={describedBy}
          defaultValue={rest.defaultValue as string | undefined} required={rest.required} maxLength={rest.maxLength} dir={rest.dir} placeholder={rest.placeholder} onBlur={onBlur} onInput={onInput} />
      ) : (
        <input id={fid} name={name} className="input" aria-invalid={error ? true : undefined} aria-describedby={describedBy} spellCheck={rest.dir === "ltr" || rest.type === "email" ? false : undefined} {...rest} onBlur={onBlur} onInput={onInput} />
      )}
      {hint && <span id={`${fid}-hint`} className="hint">{hint}</span>}
      {error && <span id={`${fid}-err`} className="error-text" role="alert">{error}</span>}
    </div>
  );
}
