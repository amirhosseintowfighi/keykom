import "server-only";
import { randomBytes } from "node:crypto";
import { all, one, run, tx } from "./db";
import { discountProblem } from "./orders";
import { getSettings } from "./settings";
import { addDays, diffDays, isIso, isWeekendNight, nightsOf, todayTehran } from "./dates";
import type { Booking, BookingStatus, Discount, Room, RoomBlock, RoomImage, RoomRate } from "./types";

/** Statuses that occupy a room. Pending online bookings occupy it only while their payment hold lasts. */
const OCCUPYING = "status IN ('confirmed','checked_in','completed') OR (status = 'pending_payment' AND (hold_until IS NULL OR hold_until > ?))";
export const HOLD_MS = 20 * 60_000;

export function stayConfig() {
  const s = getSettings();
  const n = (v: string, d: number, min: number, max: number) => { const x = Number(v); return Number.isInteger(x) && x >= min && x <= max ? x : d; };
  return {
    enabled: s.stays_enabled === "1",
    depositPercent: n(s.stay_deposit_percent, 100, 10, 100),
    maxAdvanceDays: n(s.stay_max_advance_days, 180, 7, 730),
    checkIn: s.stay_checkin_time || "۱۴:۰۰",
    checkOut: s.stay_checkout_time || "۱۲:۰۰",
  };
}

export const isBookable = (r: Room) => Boolean(r.is_active && r.price_weekday != null && r.price_weekday > 0);

export function activeRooms(): (Room & { image_file: string | null })[] {
  return all(`SELECT r.*, (SELECT file FROM room_images i WHERE i.room_id = r.id ORDER BY sort_order, id LIMIT 1) AS image_file
    FROM rooms r WHERE r.is_active = 1 ORDER BY r.sort_order, r.id`);
}
export const roomImages = (roomId: number) => all<RoomImage>("SELECT * FROM room_images WHERE room_id = ? ORDER BY sort_order, id", roomId);

/* ---------------- Prices ---------------- */

export interface Night { date: string; price: number; label: string; weekend: boolean }

function ratesFor(roomId: number, from: string, to: string): RoomRate[] {
  return all<RoomRate>(`SELECT * FROM room_rates WHERE is_active = 1 AND (room_id IS NULL OR room_id = ?)
    AND starts_on <= ? AND ends_on >= ? ORDER BY id`, roomId, to, from);
}

/** Price of every night in [from, to). Weekend price on Thursday/Friday nights; seasonal rules on top, the newest rule winning. */
export function nightlyPrices(room: Room, from: string, to: string): Night[] {
  const rates = ratesFor(room.id, from, addDays(to, -1));
  return nightsOf(from, to).map((date) => {
    const weekend = isWeekendNight(date);
    let price = (weekend ? room.price_weekend ?? room.price_weekday : room.price_weekday) ?? 0;
    let label = "";
    for (const r of rates) {
      if (r.starts_on > date || r.ends_on < date) continue;
      price = r.kind === "fixed" ? r.value : Math.max(0, Math.round((price * (100 + r.value)) / 100 / 1000) * 1000);
      label = r.label;
    }
    return { date, price, label, weekend };
  });
}

function minNightsFor(room: Room, from: string, to: string): number {
  const m = ratesFor(room.id, from, addDays(to, -1)).reduce((a, r) => Math.max(a, r.min_nights ?? 0), 0);
  return Math.max(room.min_nights, m);
}

/* ---------------- Availability ---------------- */

/** Units taken on each night of [from, to). A closed night counts as fully taken. */
export function occupancy(room: Pick<Room, "id" | "units">, from: string, to: string, excludeBookingId = 0): Map<string, { used: number; closed: string | null }> {
  const map = new Map(nightsOf(from, to).map((d) => [d, { used: 0, closed: null as string | null }]));
  const bks = all<{ check_in: string; check_out: string }>(`SELECT check_in, check_out FROM bookings
    WHERE room_id = ? AND id != ? AND check_in < ? AND check_out > ? AND (${OCCUPYING})`, room.id, excludeBookingId, to, from, Date.now());
  for (const b of bks) for (const d of nightsOf(b.check_in > from ? b.check_in : from, b.check_out < to ? b.check_out : to)) map.get(d)!.used++;
  const blocks = all<RoomBlock>("SELECT * FROM room_blocks WHERE (room_id IS NULL OR room_id = ?) AND starts_on < ? AND ends_on >= ?", room.id, to, from);
  for (const bl of blocks) for (const [d, v] of map) if (d >= bl.starts_on && d <= bl.ends_on) v.closed = bl.reason || (bl.room_id ? "بسته" : "اقامتگاه بسته است");
  return map;
}

export function isAvailable(room: Room, from: string, to: string, excludeBookingId = 0): boolean {
  for (const v of occupancy(room, from, to, excludeBookingId).values()) if (v.closed || v.used >= room.units) return false;
  return true;
}

/** Day-by-day calendar for the booking widget. */
export function roomCalendar(room: Room, from: string, days: number) {
  const to = addDays(from, days);
  const occ = occupancy(room, from, to);
  const prices = new Map(nightlyPrices(room, from, to).map((n) => [n.date, n]));
  return [...occ].map(([date, v]) => ({ date, free: !v.closed && v.used < room.units, price: prices.get(date)!.price, label: prices.get(date)!.label }));
}

/* ---------------- Quote ---------------- */

export interface StayQuote {
  ok: boolean; error?: string; field?: "dates" | "guests" | "discount";
  nights: Night[]; nightsTotal: number; extraGuests: number; extraTotal: number;
  discount: Discount | null; discountAmount: number; total: number; payNow: number; minNights: number;
}

export interface StayRequest { checkIn: string; checkOut: string; adults: number; children: number; code?: string | null }

/** Server-side source of truth for a stay's price and validity. `admin` skips the booking-window rules. */
export function quoteStay(room: Room, q: StayRequest, opts: { excludeBookingId?: number; admin?: boolean; ignoreAvailability?: boolean } = {}): StayQuote {
  const cfg = stayConfig();
  const empty: StayQuote = { ok: false, nights: [], nightsTotal: 0, extraGuests: 0, extraTotal: 0, discount: null, discountAmount: 0, total: 0, payNow: 0, minNights: room.min_nights };
  const fail = (error: string, field: StayQuote["field"] = "dates") => ({ ...empty, error, field });
  if (!isBookable(room) && !opts.admin) return fail("این اقامتگاه فعلاً رزرو آنلاین ندارد.");
  if (!isIso(q.checkIn) || !isIso(q.checkOut)) return fail("تاریخ ورود و خروج را انتخاب کنید.");
  const n = diffDays(q.checkIn, q.checkOut);
  if (n < 1) return fail("تاریخ خروج باید بعد از تاریخ ورود باشد.");
  const today = todayTehran();
  if (!opts.admin) {
    if (q.checkIn < today) return fail("تاریخ ورود گذشته است.");
    if (diffDays(today, q.checkIn) > cfg.maxAdvanceDays) return fail(`رزرو حداکثر تا ${cfg.maxAdvanceDays} روز آینده ممکن است.`);
  }
  const minNights = minNightsFor(room, q.checkIn, q.checkOut);
  if (!opts.admin && n < minNights) return { ...fail(`حداقل اقامت برای این تاریخ‌ها ${minNights} شب است.`), minNights };
  if (!opts.admin && n > room.max_nights) return fail(`حداکثر اقامت ${room.max_nights} شب است.`);
  if (n > 60) return fail("حداکثر اقامت ۶۰ شب است.");
  const guests = q.adults + q.children;
  if (q.adults < 1) return fail("دست‌کم یک بزرگسال لازم است.", "guests");
  if (guests > room.max_guests) return fail(`ظرفیت این اتاق حداکثر ${room.max_guests} نفر است.`, "guests");
  if (!opts.ignoreAvailability && !isAvailable(room, q.checkIn, q.checkOut, opts.excludeBookingId)) return fail("بعضی از شب‌های انتخابی پر یا بسته است. تاریخ دیگری انتخاب کنید.");

  const nights = nightlyPrices(room, q.checkIn, q.checkOut);
  const nightsTotal = nights.reduce((s, x) => s + x.price, 0);
  const extraGuests = Math.max(0, guests - room.base_guests);
  const extraTotal = extraGuests * room.extra_guest_price * n;
  const subtotal = nightsTotal + extraTotal;
  let discount: Discount | null = null, discountAmount = 0;
  if (q.code && q.code.trim()) {
    const d = one<Discount>("SELECT * FROM discounts WHERE code = ?", q.code.trim());
    const problem = discountProblem(d, subtotal);
    if (problem) return { ...fail(problem, "discount"), nights, nightsTotal, extraGuests, extraTotal, total: subtotal, minNights };
    discount = d!;
    discountAmount = d!.kind === "percent" ? Math.floor((subtotal * Math.min(100, d!.value)) / 100) : Math.min(d!.value, subtotal);
  }
  const total = subtotal - discountAmount;
  const payNow = cfg.depositPercent >= 100 ? total : Math.min(total, Math.ceil((total * cfg.depositPercent) / 100 / 1000) * 1000);
  return { ok: true, nights, nightsTotal, extraGuests, extraTotal, discount, discountAmount, total, payNow, minNights };
}

/* ---------------- Bookings ---------------- */

export function newBookingCode() {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  return "ST-" + [...randomBytes(8)].map((b) => alphabet[b % alphabet.length]).join("");
}

export interface GuestInfo { fullName: string; phone: string; email: string | null; nationalId: string; arrivalTime: string; note: string }

/** Re-checks availability and inserts the booking in one write transaction, so two guests can never take the last unit. */
export function createBooking(room: Room, q: StayRequest, g: GuestInfo, o: { customerId: number | null; provider: string }): { booking?: Booking; error?: string } {
  return tx(() => {
    const quote = quoteStay(room, q);
    if (!quote.ok) return { error: quote.error };
    if (quote.discount) run("UPDATE discounts SET used_count = used_count + 1 WHERE id = ?", quote.discount.id);
    const t = Date.now();
    const info = run(`INSERT INTO bookings (code, access_token, customer_id, room_id, room_name, check_in, check_out, nights, adults, children, status,
      full_name, phone, email, national_id, arrival_time, note, nights_total, extra_total, discount_code, discount_amount, total, pay_now,
      payment_provider, source, hold_until, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending_payment', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'online', ?, ?, ?)`,
      newBookingCode(), randomBytes(18).toString("base64url"), o.customerId, room.id, room.name, q.checkIn, q.checkOut, quote.nights.length,
      q.adults, q.children, g.fullName, g.phone, g.email, g.nationalId, g.arrivalTime, g.note, quote.nightsTotal, quote.extraTotal,
      quote.discount?.code ?? null, quote.discountAmount, quote.total, quote.payNow, o.provider, t + HOLD_MS, t, t);
    return { booking: one<Booking>("SELECT * FROM bookings WHERE id = ?", Number(info.lastInsertRowid))! };
  });
}

/** Gives back a discount use for a booking that never got paid. */
function releaseDiscount(b: Booking) {
  if (b.discount_code && b.paid_amount === 0) run("UPDATE discounts SET used_count = MAX(0, used_count - 1) WHERE code = ?", b.discount_code);
}

export function failBookingPayment(id: number) {
  tx(() => {
    const b = one<Booking>("SELECT * FROM bookings WHERE id = ? AND status = 'pending_payment'", id);
    if (!b) return;
    run("UPDATE bookings SET status = 'payment_failed', hold_until = NULL, updated_at = ? WHERE id = ?", Date.now(), id);
    releaseDiscount(b);
  });
}

/** Cancels online bookings whose payment hold ran out. */
export function expireStaleBookings() {
  const stale = all<{ id: number }>("SELECT id FROM bookings WHERE status = 'pending_payment' AND hold_until IS NOT NULL AND hold_until < ?", Date.now());
  for (const { id } of stale) {
    tx(() => {
      const b = one<Booking>("SELECT * FROM bookings WHERE id = ? AND status = 'pending_payment'", id);
      if (!b) return;
      run("UPDATE bookings SET status = 'cancelled', hold_until = NULL, cancel_reason = 'پرداخت در مهلت انجام نشد.', updated_at = ? WHERE id = ?", Date.now(), id);
      releaseDiscount(b);
    });
  }
}

/** Confirms a paid booking. A payment that arrives after the hold expired is confirmed only if the room is still free. */
export function markBookingPaid(id: number, refId: string) {
  tx(() => {
    const b = one<Booking>("SELECT * FROM bookings WHERE id = ?", id)!;
    const room = b.room_id ? one<Room>("SELECT * FROM rooms WHERE id = ?", b.room_id) : undefined;
    const late = b.status !== "pending_payment";
    if (late && (!room || !isAvailable(room, b.check_in, b.check_out, b.id))) {
      run(`UPDATE bookings SET payment_ref = ?, paid_amount = ?, admin_note = TRIM(admin_note || ' پرداخت پس از پایان مهلت رسید ولی اتاق دیگر خالی نبود؛ مبلغ باید بازپرداخت شود.'), updated_at = ? WHERE id = ?`,
        refId, b.pay_now, Date.now(), id);
      return;
    }
    if (late && b.discount_code) run("UPDATE discounts SET used_count = used_count + 1 WHERE code = ?", b.discount_code);
    run("UPDATE bookings SET status = 'confirmed', payment_ref = ?, paid_amount = ?, hold_until = NULL, cancel_reason = '', updated_at = ? WHERE id = ?",
      refId, b.pay_now, Date.now(), id);
  });
}

/** Manual status changes allowed in the admin panel. */
export const BOOKING_TRANSITIONS: Record<BookingStatus, BookingStatus[]> = {
  pending_payment: ["confirmed", "cancelled"],
  payment_failed: ["confirmed", "cancelled"],
  confirmed: ["checked_in", "no_show", "cancelled"],
  checked_in: ["completed", "confirmed"],
  completed: ["checked_in"],
  cancelled: ["confirmed"],
  no_show: ["confirmed", "cancelled"],
};

export const bookingByCode = (code: string) => one<Booking>("SELECT * FROM bookings WHERE code = ?", code);

/** Nights of [from, to) that the property or a room is closed, for the admin views. */
export function blocksBetween(from: string, to: string) {
  return all<RoomBlock & { room_name: string | null }>(`SELECT b.*, r.name AS room_name FROM room_blocks b LEFT JOIN rooms r ON r.id = b.room_id
    WHERE b.starts_on < ? AND b.ends_on >= ? ORDER BY b.starts_on`, to, from);
}
