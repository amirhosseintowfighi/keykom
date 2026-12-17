"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { randomBytes } from "node:crypto";
import { z } from "zod";
import { all, one, run, tx } from "@/lib/db";
import { audit, requireAdmin } from "@/lib/auth/admin";
import { bool, crudDelete, idStr, type AdminResult } from "@/lib/admin/crud";
import { deleteImage, saveImage } from "@/lib/uploads";
import { addDays, diffDays, isIso } from "@/lib/dates";
import { toEn } from "@/lib/format";
import { BOOKING_TRANSITIONS, isAvailable, newBookingCode, quoteStay } from "@/lib/stays";
import { email, fieldErrors, formObject, intStr, opt, optIntStr, phone, req, slug } from "@/lib/validation";
import type { Booking, BookingStatus, Room } from "@/lib/types";

const done = (paths: string[] = ["/stay", "/admin/bookings", "/admin/rooms"]) => paths.forEach((p) => revalidatePath(p, "layout"));
const isoField = (msg: string) => z.string().refine(isIso, msg);
const money = (v: string | undefined) => { const n = Number(toEn(v ?? "").replace(/[,٬\s]/g, "")); return Number.isInteger(n) && n >= 0 && n <= 10_000_000_000 ? n : null; };

/* ---------------- Rooms ---------------- */

const roomSchema = z.object({
  name: req(80, "نام اتاق الزامی است."), slug, summary: opt(300), description: opt(6000), amenities: opt(2000),
  beds: opt(120), size_label: opt(40),
  base_guests: intStr(1, 30), max_guests: intStr(1, 30), extra_guest_price: intStr(0, 1_000_000_000),
  price_weekday: optIntStr(0, 1_000_000_000), price_weekend: optIntStr(0, 1_000_000_000),
  min_nights: intStr(1, 60), max_nights: intStr(1, 60), units: intStr(1, 100),
  is_active: bool, is_sample: bool, sort_order: intStr(0, 9999), seo_title: opt(70), seo_description: opt(170),
});

export async function saveRoom(fd: FormData): Promise<AdminResult> {
  const admin = await requireAdmin("stays");
  const raw = formObject(fd);
  const id = idStr.parse(raw.id);
  const r = roomSchema.safeParse(raw);
  if (!r.success) return { errors: fieldErrors(r.error), message: "لطفاً خطاهای فرم را برطرف کنید." };
  const d = r.data;
  if (d.max_guests < d.base_guests) return { errors: { max_guests: "حداکثر ظرفیت نباید از ظرفیت پایه کمتر باشد." } };
  if (d.max_nights < d.min_nights) return { errors: { max_nights: "حداکثر شب نباید از حداقل کمتر باشد." } };
  const dup = one<{ id: number }>("SELECT id FROM rooms WHERE slug = ?", d.slug);
  if (dup && dup.id !== id) return { errors: { slug: "این نامک قبلاً استفاده شده است." } };

  const files = fd.getAll("images").filter((f): f is File => f instanceof File && f.size > 0).slice(0, 12);
  const saved: { file: string; width: number; height: number }[] = [];
  try { for (const f of files) saved.push(await saveImage(f)); }
  catch (e) { for (const s of saved) await deleteImage(s.file); return { errors: { images: (e as Error).message } }; }

  const t = Date.now();
  const cols = Object.keys(d) as (keyof typeof d)[];
  const roomId = tx(() => {
    let rid = id;
    if (rid) {
      if (!one("SELECT 1 FROM rooms WHERE id = ?", rid)) return null;
      run(`UPDATE rooms SET ${cols.map((c) => `${c} = ?`).join(", ")}, updated_at = ? WHERE id = ?`, ...cols.map((c) => d[c]), t, rid);
    } else {
      rid = Number(run(`INSERT INTO rooms (${cols.join(", ")}, created_at, updated_at) VALUES (${cols.map(() => "?").join(", ")}, ?, ?)`, ...cols.map((c) => d[c]), t, t).lastInsertRowid);
    }
    const max = one<{ m: number | null }>("SELECT MAX(sort_order) AS m FROM room_images WHERE room_id = ?", rid)!.m ?? 0;
    saved.forEach((s, i) => run("INSERT INTO room_images (room_id, file, width, height, alt, sort_order) VALUES (?, ?, ?, ?, ?, ?)", rid, s.file, s.width, s.height, d.name, max + i + 1));
    for (const img of all<{ id: number }>("SELECT id FROM room_images WHERE room_id = ?", rid)) {
      const alt = raw[`alt_${img.id}`], order = raw[`order_${img.id}`];
      if (alt !== undefined) run("UPDATE room_images SET alt = ? WHERE id = ?", alt.trim().slice(0, 200), img.id);
      if (order !== undefined && /^\d{1,3}$/.test(order)) run("UPDATE room_images SET sort_order = ? WHERE id = ?", Number(order), img.id);
    }
    return rid;
  });
  if (!roomId) return { message: "اتاق پیدا نشد." };
  for (const imgId of fd.getAll("remove_image").map(String).filter((x) => /^\d+$/.test(x)).map(Number)) {
    const img = one<{ file: string }>("SELECT file FROM room_images WHERE id = ? AND room_id = ?", imgId, roomId);
    if (img) { run("DELETE FROM room_images WHERE id = ?", imgId); await deleteImage(img.file); }
  }
  audit(admin.id, id ? "update" : "create", "rooms", roomId);
  revalidatePath("/", "layout");
  if (!id) redirect(`/admin/rooms/${roomId}?saved=1`);
  return { ok: true, message: "اتاق ذخیره شد." };
}

export async function deleteRoom(fd: FormData): Promise<AdminResult> {
  const admin = await requireAdmin("stays");
  const id = idStr.parse(formObject(fd).id);
  if (!id) return { message: "شناسه نامعتبر است." };
  const active = one<{ n: number }>("SELECT COUNT(*) AS n FROM bookings WHERE room_id = ? AND status IN ('confirmed','checked_in','pending_payment') AND check_out >= date('now')", id)!.n;
  if (active) return { message: `این اتاق ${active} رزرو فعال دارد؛ اول آن‌ها را جابه‌جا یا لغو کنید، یا اتاق را غیرفعال کنید.` };
  const imgs = all<{ file: string }>("SELECT file FROM room_images WHERE room_id = ?", id);
  run("DELETE FROM rooms WHERE id = ?", id);
  for (const i of imgs) await deleteImage(i.file);
  audit(admin.id, "delete", "rooms", id);
  revalidatePath("/", "layout");
  redirect("/admin/rooms?deleted=1");
}

/* ---------------- Seasonal prices & closed dates ---------------- */

const roomRef = z.string().transform((v) => (v && /^\d+$/.test(v) ? Number(v) : null));

export async function saveRate(fd: FormData): Promise<AdminResult> {
  const admin = await requireAdmin("stays");
  const v = formObject(fd);
  const id = idStr.parse(v.id);
  const r = z.object({
    room_id: roomRef, label: opt(60), in: isoField("بازهٔ تاریخ را انتخاب کنید."), out: isoField("بازهٔ تاریخ را انتخاب کنید."),
    kind: z.enum(["fixed", "percent"]), value: z.string().transform((s) => toEn(s).replace(/[,٬\s]/g, "")).pipe(z.string().regex(/^-?\d{1,10}$/, "عدد معتبر وارد کنید.")).transform(Number),
    min_nights: optIntStr(1, 60), is_active: bool,
  }).safeParse(v);
  if (!r.success) return { errors: fieldErrors(r.error), message: "لطفاً خطاهای فرم را برطرف کنید." };
  const d = r.data;
  if (diffDays(d.in, d.out) < 1) return { errors: { in: "بازه دست‌کم یک شب است." } };
  if (d.kind === "percent" && (d.value < -90 || d.value > 500)) return { errors: { value: "درصد باید بین ۹۰- و ۵۰۰ باشد." } };
  if (d.kind === "fixed" && d.value <= 0) return { errors: { value: "قیمت ثابت باید بیشتر از صفر باشد." } };
  const vals = [d.room_id, d.label, d.in, addDays(d.out, -1), d.kind, d.value, d.min_nights, d.is_active];
  if (id) run("UPDATE room_rates SET room_id = ?, label = ?, starts_on = ?, ends_on = ?, kind = ?, value = ?, min_nights = ?, is_active = ? WHERE id = ?", ...vals, id);
  else run("INSERT INTO room_rates (room_id, label, starts_on, ends_on, kind, value, min_nights, is_active) VALUES (?, ?, ?, ?, ?, ?, ?, ?)", ...vals);
  audit(admin.id, id ? "update" : "create", "room_rates", id);
  done();
  return { ok: true, message: "قیمت‌گذاری ذخیره شد." };
}
export async function deleteRate(fd: FormData) { return crudDelete("room_rates", "stays", fd, ["/stay", "/admin/rooms"]); }

export async function saveBlock(fd: FormData): Promise<AdminResult> {
  const admin = await requireAdmin("stays");
  const v = formObject(fd);
  const r = z.object({ room_id: roomRef, in: isoField("بازهٔ تاریخ را انتخاب کنید."), out: isoField("بازهٔ تاریخ را انتخاب کنید."), reason: opt(120) }).safeParse(v);
  if (!r.success) return { errors: fieldErrors(r.error), message: "لطفاً خطاهای فرم را برطرف کنید." };
  const d = r.data;
  if (diffDays(d.in, d.out) < 1) return { errors: { in: "بازه دست‌کم یک شب است." } };
  const clash = one<{ n: number }>(`SELECT COUNT(*) AS n FROM bookings WHERE status IN ('confirmed','checked_in','pending_payment') AND check_in < ? AND check_out > ?
    ${d.room_id ? "AND room_id = ?" : ""}`, d.out, d.in, ...(d.room_id ? [d.room_id] : []))!.n;
  run("INSERT INTO room_blocks (room_id, starts_on, ends_on, reason, created_at) VALUES (?, ?, ?, ?, ?)", d.room_id, d.in, addDays(d.out, -1), d.reason, Date.now());
  audit(admin.id, "create", "room_blocks");
  done();
  return { ok: true, message: clash ? `بسته شد. توجه: ${clash} رزرو فعال در این بازه هست که خودکار لغو نمی‌شود؛ از فهرست رزروها جابه‌جا یا لغو کنید.` : "روزها بسته شد." };
}
export async function deleteBlock(fd: FormData) { return crudDelete("room_blocks", "stays", fd, ["/stay", "/admin/rooms"]); }

/* ---------------- Bookings ---------------- */

function loadBooking(v: Record<string, string>) {
  const id = idStr.parse(v.id);
  return id ? one<Booking>("SELECT * FROM bookings WHERE id = ?", id) : undefined;
}

/** Status, payments, refunds and notes. */
export async function updateBooking(fd: FormData): Promise<AdminResult> {
  const admin = await requireAdmin("stays");
  const v = formObject(fd);
  const b = loadBooking(v);
  if (!b) return { message: "رزرو پیدا نشد." };
  const status = (v.status || b.status) as BookingStatus;
  if (status !== b.status && !BOOKING_TRANSITIONS[b.status].includes(status)) return { message: "تغییر وضعیت انتخاب‌شده مجاز نیست." };
  const paid = money(v.paid_amount), refund = money(v.refund_amount);
  if (paid == null) return { errors: { paid_amount: "مبلغ معتبر وارد کنید." } };
  if (refund == null || refund > paid) return { errors: { refund_amount: "مبلغ بازپرداخت نباید از مبلغ دریافتی بیشتر باشد." } };
  if (status === "confirmed" && b.status !== "confirmed" && b.room_id) {
    const room = one<Room>("SELECT * FROM rooms WHERE id = ?", b.room_id);
    if (room && !isAvailable(room, b.check_in, b.check_out, b.id) && v.force !== "on")
      return { message: "این اتاق در این تاریخ‌ها پر یا بسته است. برای قطعی‌کردن با وجود تداخل، گزینهٔ «بدون بررسی ظرفیت» را بزنید." };
  }
  const note = (v.admin_note ?? "").trim().slice(0, 2000);
  const reason = (v.cancel_reason ?? "").trim().slice(0, 500);
  const clearRequest = v.clear_request === "on" || status === "cancelled" ? 0 : b.cancel_requested;
  run(`UPDATE bookings SET status = ?, paid_amount = ?, refund_amount = ?, admin_note = ?, cancel_reason = ?, cancel_requested = ?, hold_until = NULL,
    payment_ref = CASE WHEN ? = 'confirmed' AND payment_ref IS NULL AND ? > 0 THEN 'MANUAL' ELSE payment_ref END, updated_at = ? WHERE id = ?`,
    status, paid, refund, note, reason, clearRequest, status, paid, Date.now(), b.id);
  if (status === "cancelled" && b.status === "pending_payment" && b.discount_code && b.paid_amount === 0)
    run("UPDATE discounts SET used_count = MAX(0, used_count - 1) WHERE code = ?", b.discount_code);
  audit(admin.id, status !== b.status ? `booking:${b.status}->${status}` : "update", "bookings", b.id);
  done();
  return { ok: true, message: "رزرو به‌روزرسانی شد." };
}

const stayFields = z.object({
  room_id: z.string().regex(/^\d+$/, "اتاق را انتخاب کنید.").transform(Number),
  in: isoField("تاریخ‌ها را انتخاب کنید."), out: isoField("تاریخ‌ها را انتخاب کنید."),
  adults: intStr(1, 30), children: intStr(0, 30),
});

/** Change room, dates or guests. Price is recalculated only when asked. */
export async function moveBooking(fd: FormData): Promise<AdminResult> {
  const admin = await requireAdmin("stays");
  const v = formObject(fd);
  const b = loadBooking(v);
  if (!b) return { message: "رزرو پیدا نشد." };
  const r = stayFields.safeParse(v);
  if (!r.success) return { errors: fieldErrors(r.error), message: "لطفاً خطاهای فرم را برطرف کنید." };
  const d = r.data;
  const room = one<Room>("SELECT * FROM rooms WHERE id = ?", d.room_id);
  if (!room) return { errors: { room_id: "اتاق پیدا نشد." } };
  const force = v.force === "on";
  const q = quoteStay(room, { checkIn: d.in, checkOut: d.out, adults: d.adults, children: d.children }, { admin: true, excludeBookingId: b.id, ignoreAvailability: force });
  if (!q.ok) return { message: q.error };
  const reprice = v.reprice === "on";
  const nightsTotal = reprice ? q.nightsTotal : b.nights_total, extra = reprice ? q.extraTotal : b.extra_total;
  const discount = reprice ? Math.min(b.discount_amount, nightsTotal + extra) : b.discount_amount;
  run(`UPDATE bookings SET room_id = ?, room_name = ?, check_in = ?, check_out = ?, nights = ?, adults = ?, children = ?, nights_total = ?, extra_total = ?,
    discount_amount = ?, total = ?, updated_at = ? WHERE id = ?`, room.id, room.name, d.in, d.out, diffDays(d.in, d.out), d.adults, d.children,
    nightsTotal, extra, discount, nightsTotal + extra - discount, Date.now(), b.id);
  audit(admin.id, "move", "bookings", b.id);
  done();
  return { ok: true, message: reprice ? "رزرو جابه‌جا و مبلغ دوباره محاسبه شد." : "رزرو جابه‌جا شد (مبلغ تغییر نکرد)." };
}

const guestSchema = z.object({
  full_name: req(80, "نام مهمان الزامی است."), phone, email,
  national_id: z.string().transform((s) => toEn(s).replace(/[\s-]/g, "")).pipe(z.union([z.literal(""), z.string().regex(/^\d{10}$/, "کد ملی ۱۰ رقمی است.")])),
  arrival_time: opt(40), note: opt(500),
});

export async function updateBookingGuest(fd: FormData): Promise<AdminResult> {
  const admin = await requireAdmin("stays");
  const v = formObject(fd);
  const b = loadBooking(v);
  if (!b) return { message: "رزرو پیدا نشد." };
  const r = guestSchema.safeParse(v);
  if (!r.success) return { errors: fieldErrors(r.error), message: "لطفاً خطاهای فرم را برطرف کنید." };
  const d = r.data;
  run("UPDATE bookings SET full_name = ?, phone = ?, email = ?, national_id = ?, arrival_time = ?, note = ?, updated_at = ? WHERE id = ?",
    d.full_name, d.phone, d.email || null, d.national_id, d.arrival_time, d.note, Date.now(), b.id);
  audit(admin.id, "update_guest", "bookings", b.id);
  done();
  return { ok: true, message: "اطلاعات مهمان ذخیره شد." };
}

/** Phone or walk-in booking entered by staff. */
export async function createAdminBooking(fd: FormData): Promise<AdminResult> {
  const admin = await requireAdmin("stays");
  const v = formObject(fd);
  const a = stayFields.safeParse(v), g = guestSchema.safeParse(v);
  if (!a.success || !g.success) return { errors: { ...(a.success ? {} : fieldErrors(a.error)), ...(g.success ? {} : fieldErrors(g.error)) }, message: "لطفاً خطاهای فرم را برطرف کنید." };
  const d = a.data, gu = g.data;
  const room = one<Room>("SELECT * FROM rooms WHERE id = ?", d.room_id);
  if (!room) return { errors: { room_id: "اتاق پیدا نشد." } };
  const q = quoteStay(room, { checkIn: d.in, checkOut: d.out, adults: d.adults, children: d.children }, { admin: true, ignoreAvailability: v.force === "on" });
  if (!q.ok) return { message: q.error };
  const custom = v.custom_total?.trim() ? money(v.custom_total) : undefined;
  if (custom === null) return { errors: { custom_total: "مبلغ معتبر وارد کنید." } };
  const paid = money(v.paid_amount || "0");
  if (paid == null) return { errors: { paid_amount: "مبلغ معتبر وارد کنید." } };
  const total = custom ?? q.nightsTotal + q.extraTotal;
  const status: BookingStatus = v.status === "pending_payment" ? "pending_payment" : "confirmed";
  const t = Date.now();
  const code = newBookingCode();
  const id = Number(run(`INSERT INTO bookings (code, access_token, room_id, room_name, check_in, check_out, nights, adults, children, status, full_name, phone, email,
    national_id, arrival_time, note, nights_total, extra_total, discount_amount, total, pay_now, paid_amount, payment_ref, source, admin_note, created_at, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'admin', ?, ?, ?)`,
    code, randomBytes(18).toString("base64url"), room.id, room.name, d.in, d.out, diffDays(d.in, d.out), d.adults, d.children, status,
    gu.full_name, gu.phone, gu.email || null, gu.national_id, gu.arrival_time, gu.note, custom != null ? total : q.nightsTotal, custom != null ? 0 : q.extraTotal,
    0, total, total, paid, paid > 0 ? "MANUAL" : null, (v.admin_note ?? "").trim().slice(0, 2000), t, t).lastInsertRowid);
  audit(admin.id, "create", "bookings", id);
  done();
  redirect(`/admin/bookings/${id}?created=1`);
}
