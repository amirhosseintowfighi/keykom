const faDigits = "۰۱۲۳۴۵۶۷۸۹";

export function toFa(input: string | number): string {
  return String(input).replace(/[0-9]/g, (d) => faDigits[Number(d)]);
}

/** Converts Persian/Arabic digits to Latin ones (for parsing user input). */
export function toEn(input: string): string {
  return input
    .replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - 0x06f0))
    .replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x0660));
}

export function formatNumber(n: number): string {
  return new Intl.NumberFormat("fa-IR").format(n);
}

export function formatPrice(n: number | null | undefined): string {
  if (n == null) return "قیمت به‌زودی";
  return `${formatNumber(n)} تومان`;
}

export function formatDate(ts: number): string {
  return new Intl.DateTimeFormat("fa-IR-u-ca-persian", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Tehran" }).format(ts);
}

export function formatDay(ts: number): string {
  return new Intl.DateTimeFormat("fa-IR-u-ca-persian", { dateStyle: "long", timeZone: "Asia/Tehran" }).format(ts);
}

export const ORDER_STATUS_LABEL: Record<string, string> = {
  pending_payment: "در انتظار پرداخت",
  payment_failed: "پرداخت ناموفق",
  paid: "پرداخت‌شده",
  processing: "در حال آماده‌سازی",
  shipped: "ارسال‌شده",
  delivered: "تحویل‌شده",
  cancelled: "لغوشده",
};

export const BOOKING_STATUS_LABEL: Record<string, string> = {
  pending_payment: "در انتظار پرداخت",
  payment_failed: "پرداخت ناموفق",
  confirmed: "قطعی",
  checked_in: "پذیرش‌شده (در اقامت)",
  completed: "پایان اقامت",
  cancelled: "لغوشده",
  no_show: "عدم حضور",
};
