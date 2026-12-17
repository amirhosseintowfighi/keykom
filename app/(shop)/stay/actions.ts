"use server";
import { redirect } from "next/navigation";
import { timingSafeEqual } from "node:crypto";
import { z } from "zod";
import { currentCustomer } from "@/lib/auth/customer";
import { one, run } from "@/lib/db";
import { addDays, isIso, todayTehran } from "@/lib/dates";
import { toEn } from "@/lib/format";
import { paymentProvider } from "@/lib/payments";
import { clientIp, hit } from "@/lib/rate-limit";
import { getSettings, siteUrl } from "@/lib/settings";
import { createBooking, expireStaleBookings, failBookingPayment, quoteStay, roomCalendar, stayConfig } from "@/lib/stays";
import { email, fieldErrors, formObject, opt, phone, req, type FormState } from "@/lib/validation";
import type { Booking, Room } from "@/lib/types";

const activeRoom = (slug: string) => one<Room>("SELECT * FROM rooms WHERE slug = ? AND is_active = 1", String(slug).slice(0, 80));
const guestsNum = (v: unknown, min: number) => { const n = Number(v); return Number.isInteger(n) && n >= min && n <= 30 ? n : min; };

/** Availability and prices for the calendar, from the first day of a month for ~10 weeks. */
export async function loadCalendar(slug: string, from: string) {
  const room = activeRoom(slug);
  if (!room || !isIso(from)) return [];
  const today = todayTehran();
  const start = from < addDays(today, -40) ? addDays(today, -40) : from;
  if (start > addDays(today, stayConfig().maxAdvanceDays + 40)) return [];
  return roomCalendar(room, start, 72);
}

export async function previewStay(slug: string, checkIn: string, checkOut: string, adults: number, children: number, code: string | null) {
  const room = activeRoom(slug);
  if (!room) return { ok: false, error: "این اتاق پیدا نشد." } as const;
  expireStaleBookings();
  const q = quoteStay(room, { checkIn: String(checkIn), checkOut: String(checkOut), adults: guestsNum(adults, 1), children: guestsNum(children, 0), code: code ? String(code).slice(0, 40) : null });
  return {
    ok: q.ok, error: q.error, field: q.field, nights: q.nights.map((n) => ({ date: n.date, price: n.price, label: n.label })),
    nightsTotal: q.nightsTotal, extraGuests: q.extraGuests, extraTotal: q.extraTotal, discountAmount: q.discountAmount,
    total: q.total, payNow: q.payNow, minNights: q.minNights,
  };
}

const nationalId = z.string().transform((s) => toEn(s).replace(/[\s-]/g, "")).pipe(z.union([z.literal(""), z.string().regex(/^\d{10}$/, "کد ملی ۱۰ رقمی است.")]));
const bookingSchema = z.object({
  slug: z.string().max(80),
  in: z.string().refine(isIso, "تاریخ ورود نامعتبر است."),
  out: z.string().refine(isIso, "تاریخ خروج نامعتبر است."),
  adults: z.string().regex(/^\d{1,2}$/).transform(Number),
  children: z.string().regex(/^\d{1,2}$/).transform(Number),
  fullName: req(80, "نام و نام خانوادگی را وارد کنید."),
  phone,
  email,
  nationalId,
  arrivalTime: opt(40),
  note: opt(500),
  discountCode: opt(40),
  accept: z.literal("on", { error: "پذیرش قوانین اقامت الزامی است." }),
});

export async function placeBooking(_prev: FormState, fd: FormData): Promise<FormState> {
  const values = formObject(fd);
  const cfg = stayConfig();
  if (!cfg.enabled) return { message: "رزرو آنلاین موقتاً غیرفعال است. برای رزرو با ما تماس بگیرید.", values };
  const provider = paymentProvider();
  if (!provider) return { message: "درگاه پرداخت هنوز پیکربندی نشده است؛ امکان رزرو آنلاین وجود ندارد.", values };
  const ip = await clientIp();
  if (!hit(`booking:${ip}`, ip === "direct" ? 300 : 15, 10 * 60_000).ok) return { message: "درخواست‌های زیادی ثبت شد. چند دقیقهٔ دیگر دوباره تلاش کنید.", values };

  const parsed = bookingSchema.safeParse(values);
  if (!parsed.success) return { errors: fieldErrors(parsed.error), message: "لطفاً خطاهای فرم را برطرف کنید.", values };
  const d = parsed.data;
  const room = activeRoom(d.slug);
  if (!room) return { message: "این اتاق دیگر قابل رزرو نیست.", values };

  expireStaleBookings();
  const customer = await currentCustomer();
  const r = createBooking(room, { checkIn: d.in, checkOut: d.out, adults: d.adults, children: d.children, code: d.discountCode || null },
    { fullName: d.fullName, phone: d.phone, email: d.email || null, nationalId: d.nationalId, arrivalTime: d.arrivalTime, note: d.note },
    { customerId: customer?.id ?? null, provider: provider.id });
  if (!r.booking) return { message: r.error, values, errors: r.error?.includes("تخفیف") ? { discountCode: r.error } : undefined };
  const b = r.booking;

  let url: string;
  try {
    const start = await provider.start({
      orderCode: b.code, amount: b.pay_now, description: `رزرو ${b.room_name} (${b.code}) — ${getSettings().store_name}`,
      callbackUrl: `${siteUrl()}/api/payment/callback?order=${encodeURIComponent(b.code)}`, mobile: b.phone, email: b.email,
    });
    run("UPDATE bookings SET payment_authority = ?, updated_at = ? WHERE id = ?", start.authority, Date.now(), b.id);
    url = start.redirectUrl;
  } catch {
    failBookingPayment(b.id);
    return { message: "اتصال به درگاه پرداخت برقرار نشد. لطفاً دوباره تلاش کنید.", values };
  }
  redirect(url);
}

function tokenOk(a: string, b: string) {
  const x = Buffer.from(a), y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
}

/** Guest asks to cancel; the property decides and handles any refund by hand. */
export async function requestCancel(_p: FormState, fd: FormData): Promise<FormState> {
  const v = formObject(fd);
  const b = one<Booking>("SELECT * FROM bookings WHERE code = ?", (v.code ?? "").slice(0, 20));
  const customer = await currentCustomer();
  if (!b || !((v.t && tokenOk(v.t, b.access_token)) || (customer && b.customer_id === customer.id))) return { message: "رزرو پیدا نشد." };
  if (!["confirmed", "pending_payment"].includes(b.status)) return { message: "این رزرو قابل درخواست لغو نیست." };
  const reason = (v.reason ?? "").trim().slice(0, 500);
  run("UPDATE bookings SET cancel_requested = 1, cancel_reason = ?, updated_at = ? WHERE id = ?", reason, Date.now(), b.id);
  return { ok: true, message: "درخواست لغو ثبت شد. همکاران ما طبق قوانین لغو بررسی می‌کنند و با شما تماس می‌گیرند." };
}
