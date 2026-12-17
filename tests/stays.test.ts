import { test, before } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const dir = fs.mkdtempSync(path.join(os.tmpdir(), "keykom-stay-"));
process.env.DATABASE_PATH = path.join(dir, "t.db");

let db: typeof import("../lib/db");
let stays: typeof import("../lib/stays");
let dates: typeof import("../lib/dates");
let room: import("../lib/types").Room;
let start: string;

before(async () => {
  db = await import("../lib/db");
  stays = await import("../lib/stays");
  dates = await import("../lib/dates");
  const t = Date.now();
  db.run(`INSERT INTO rooms (slug, name, base_guests, max_guests, extra_guest_price, price_weekday, price_weekend, min_nights, max_nights, units, created_at, updated_at)
    VALUES ('r', 'R', 2, 4, 100000, 1000000, 1500000, 1, 14, 1, ?, ?)`, t, t);
  room = db.one("SELECT * FROM rooms WHERE slug = 'r'")!;
  // the next Saturday at least 10 days ahead, so the week's weekend nights are predictable
  start = dates.addDays(dates.todayTehran(), 10);
  while (dates.parseIso(start)!.getUTCDay() !== 6) start = dates.addDays(start, 1);
});

const guest = { fullName: "x", phone: "09120000000", email: null, nationalId: "", arrivalTime: "", note: "" };

test("jalali helpers round-trip", () => {
  assert.equal(dates.jalaliToIso(1403, 1, 1), "2024-03-20");
  assert.equal(dates.jalaliToIso(1404, 12, 29), "2026-03-20");
  assert.equal(dates.parseJalali("۱۴۰۳/۰۱/۰۱"), "2024-03-20");
  assert.equal(dates.jalaliToIso(1403, 7, 31), null);
  const m = dates.jMonth("2024-03-25");
  assert.equal(m.first, "2024-03-20");
  assert.equal(m.length, 31);
});

test("weekend nights (Thu, Fri) and extra guests are priced on the server", () => {
  const q = stays.quoteStay(room, { checkIn: start, checkOut: dates.addDays(start, 7), adults: 3, children: 0 });
  assert.ok(q.ok, q.error);
  assert.equal(q.nightsTotal, 5 * 1_000_000 + 2 * 1_500_000);
  assert.equal(q.extraTotal, 7 * 100_000);
});

test("seasonal rule overrides price, and the newest rule wins", () => {
  db.run("INSERT INTO room_rates (room_id, label, starts_on, ends_on, kind, value) VALUES (NULL, 'a', ?, ?, 'percent', 50)", start, start);
  db.run("INSERT INTO room_rates (room_id, label, starts_on, ends_on, kind, value) VALUES (?, 'b', ?, ?, 'fixed', 700000)", room.id, start, start);
  const n = stays.nightlyPrices(room, start, dates.addDays(start, 1));
  assert.equal(n[0].price, 700_000);
  db.run("DELETE FROM room_rates");
});

test("a confirmed booking blocks the room and the last unit cannot be double-booked", () => {
  const out = dates.addDays(start, 2);
  const a = stays.createBooking(room, { checkIn: start, checkOut: out, adults: 2, children: 0 }, guest, { customerId: null, provider: "mock" });
  assert.ok(a.booking);
  const b = stays.createBooking(room, { checkIn: dates.addDays(start, 1), checkOut: dates.addDays(start, 3), adults: 2, children: 0 }, guest, { customerId: null, provider: "mock" });
  assert.equal(b.booking, undefined);
  // check-out day is free for the next guest
  assert.ok(stays.isAvailable(room, out, dates.addDays(out, 1)));
  // expiring the hold frees the room
  db.run("UPDATE bookings SET hold_until = ? WHERE id = ?", Date.now() - 1, a.booking!.id);
  stays.expireStaleBookings();
  assert.ok(stays.isAvailable(room, start, out));
  // a late payment re-confirms only while the room is still free
  stays.markBookingPaid(a.booking!.id, "R1");
  assert.equal(db.one<{ status: string }>("SELECT status FROM bookings WHERE id = ?", a.booking!.id)!.status, "confirmed");
});

test("closed nights and capacity are enforced", () => {
  const d = dates.addDays(start, 5);
  db.run("INSERT INTO room_blocks (room_id, starts_on, ends_on, reason, created_at) VALUES (NULL, ?, ?, 'x', 0)", d, d);
  assert.equal(stays.quoteStay(room, { checkIn: d, checkOut: dates.addDays(d, 1), adults: 1, children: 0 }).ok, false);
  const big = stays.quoteStay(room, { checkIn: dates.addDays(start, 8), checkOut: dates.addDays(start, 9), adults: 4, children: 1 });
  assert.equal(big.ok, false);
  assert.equal(big.field, "guests");
});
