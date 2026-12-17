"use client";
import { useEffect, useState, type FocusEvent } from "react";

type El = HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement;

const toEn = (s: string) =>
  s.replace(/[۰-۹]/g, (d) => String("۰۱۲۳۴۵۶۷۸۹".indexOf(d))).replace(/[٠-٩]/g, (d) => String("٠١٢٣٤٥٦٧٨٩".indexOf(d)));

/** Mirrors the server rules (lib/validation.ts) closely enough for early feedback; the server stays the authority. */
function check(el: El, label: string): string | null {
  const value = el.value.trim();
  if (!value) return el.required ? `${label} را وارد کنید.` : null;
  if (el instanceof HTMLSelectElement) return null;
  const ac = el.getAttribute("autocomplete") ?? "";
  const type = el.getAttribute("type") ?? "";
  const digits = toEn(value).replace(/[\s-]/g, "");
  if (ac === "tel" || el.getAttribute("inputmode") === "tel") {
    const p = digits.replace(/^\+98/, "0").replace(/^0098/, "0");
    if (!/^09\d{9}$/.test(p)) return "شمارهٔ موبایل را به شکل ۰۹xxxxxxxxx وارد کنید.";
  }
  if (ac === "postal-code" && !/^\d{10}$/.test(digits)) return "کد پستی ۱۰ رقمی است.";
  if (type === "email" && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(value)) return "ایمیل معتبر نیست.";
  if (ac === "new-password" && value.length < 10) return "گذرواژه باید دست‌کم ۱۰ نویسه باشد.";
  return null;
}

/**
 * Field-level feedback: checks a field when the user leaves it (only once they have typed in it),
 * and clears the message — including a server error — as soon as they edit it again.
 */
export function useBlurCheck(serverError: string | undefined, label: string) {
  const [clientError, setClientError] = useState<string | null>(null);
  const [edited, setEdited] = useState(false);
  useEffect(() => { setClientError(null); setEdited(false); }, [serverError]);
  return {
    error: clientError ?? (edited ? undefined : serverError),
    onBlur: (e: FocusEvent<El>) => {
      if (!edited && !e.currentTarget.value) return;
      setClientError(check(e.currentTarget, label));
    },
    onInput: () => { setEdited(true); setClientError(null); },
  };
}
