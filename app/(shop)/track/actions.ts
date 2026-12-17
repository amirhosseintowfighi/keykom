"use server";
import { redirect } from "next/navigation";
import { one } from "@/lib/db";
import { clientIp, hit } from "@/lib/rate-limit";
import { phone } from "@/lib/validation";
import { toEn } from "@/lib/format";
import type { FormState } from "@/lib/validation";

/** Guest order lookup: needs both the order code and the phone used at checkout. */
export async function trackOrder(_p: FormState, fd: FormData): Promise<FormState> {
  const code = toEn(String(fd.get("code") ?? "")).trim().toUpperCase().slice(0, 20);
  const values = { code, phone: String(fd.get("phone") ?? "").slice(0, 20) };
  const ip = await clientIp();
  const lim = hit(`track:${ip}`, ip === "direct" ? 300 : 20, 15 * 60_000);
  if (!lim.ok) return { message: "تعداد تلاش‌ها زیاد است؛ چند دقیقهٔ دیگر دوباره امتحان کنید.", values };
  const ph = phone.safeParse(values.phone);
  if (ph.success && /^ST-[A-Z0-9]{8}$/.test(code)) {
    const b = one<{ code: string; access_token: string }>("SELECT code, access_token FROM bookings WHERE code = ? AND phone = ?", code, ph.data);
    if (b) redirect(`/booking/${b.code}?t=${b.access_token}`);
    return { message: "رزروی با این کد و شمارهٔ موبایل پیدا نشد. هر دو را دوباره بررسی کنید.", values };
  }
  const o = ph.success && /^KK-[A-Z0-9]{8}$/.test(code)
    ? one<{ code: string; access_token: string }>("SELECT code, access_token FROM orders WHERE code = ? AND phone = ?", code, ph.data)
    : undefined;
  if (!o) return { message: "سفارشی با این کد و شمارهٔ موبایل پیدا نشد. هر دو را دوباره بررسی کنید.", values };
  redirect(`/order/${o.code}?t=${o.access_token}`);
}
