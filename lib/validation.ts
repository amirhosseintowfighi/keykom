import { z } from "zod";
import { toEn } from "./format";

const trim = (max: number) => z.string().transform((s) => s.trim()).pipe(z.string().max(max, `حداکثر ${max} نویسه`));
export const req = (max: number, msg = "این بخش الزامی است.") => trim(max).pipe(z.string().min(1, msg));
export const opt = (max: number) => trim(max);

export const phone = z.string().transform((s) => toEn(s).replace(/[\s-]/g, "").replace(/^\+98/, "0").replace(/^0098/, "0"))
  .pipe(z.string().regex(/^09\d{9}$/, "شمارهٔ موبایل را به شکل ۰۹xxxxxxxxx وارد کنید."));
export const email = z.string().transform((s) => s.trim().toLowerCase()).pipe(z.union([z.literal(""), z.email("ایمیل معتبر نیست.").max(120)]));
export const password = z.string().min(10, "گذرواژه باید دست‌کم ۱۰ نویسه باشد.").max(128, "گذرواژه بیش از حد طولانی است.");
export const intStr = (min = 0, max = 1_000_000_000) => z.string().transform((s) => toEn(s).replace(/[,٬\s]/g, ""))
  .pipe(z.string().regex(/^\d+$/, "عدد معتبر وارد کنید.")).transform(Number).pipe(z.number().int().min(min).max(max));
export const optIntStr = (min = 0, max = 1_000_000_000) => z.string().transform((s) => toEn(s).replace(/[,٬\s]/g, ""))
  .pipe(z.union([z.literal("").transform(() => null), z.string().regex(/^\d+$/, "عدد معتبر وارد کنید.").transform(Number).pipe(z.number().int().min(min).max(max))]));
export const slug = z.string().transform((s) => s.trim().toLowerCase())
  .pipe(z.string().regex(/^[a-z0-9؀-ۿ]+(?:-[a-z0-9؀-ۿ]+)*$/, "نامک فقط شامل حروف، عدد و خط تیره باشد.").max(80));

export const checkoutSchema = z.object({
  fullName: req(80, "نام و نام خانوادگی را وارد کنید."),
  phone,
  email,
  province: req(40, "استان را وارد کنید."),
  city: req(40, "شهر را وارد کنید."),
  address: req(300, "نشانی کامل را وارد کنید.").pipe(z.string().min(10, "نشانی را کامل‌تر بنویسید.")),
  postalCode: z.string().transform((s) => toEn(s).replace(/[\s-]/g, "")).pipe(z.string().regex(/^\d{10}$/, "کد پستی ۱۰ رقمی است.")),
  note: opt(500),
  shippingId: intStr(1),
  discountCode: opt(40),
  cart: z.string().max(5000),
  accept: z.literal("on", { error: "پذیرش قوانین خرید الزامی است." }),
});

/** Turns a FormData into a plain object of strings (files ignored). */
export function formObject(fd: FormData): Record<string, string> {
  const o: Record<string, string> = {};
  for (const [k, v] of fd.entries()) if (typeof v === "string" && !(k in o)) o[k] = v;
  return o;
}

export function fieldErrors(err: z.ZodError): Record<string, string> {
  const out: Record<string, string> = {};
  for (const issue of err.issues) {
    const k = String(issue.path[0] ?? "_");
    if (!out[k]) out[k] = issue.message;
  }
  return out;
}

export type FormState = { ok?: boolean; message?: string; errors?: Record<string, string>; values?: Record<string, string> } | null;
