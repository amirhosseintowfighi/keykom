import { test, before } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const dir = fs.mkdtempSync(path.join(os.tmpdir(), "keykom-test-"));
process.env.DATABASE_PATH = path.join(dir, "t.db");

let lib: {
  db: typeof import("../lib/db");
  orders: typeof import("../lib/orders");
  pw: typeof import("../lib/auth/password");
  v: typeof import("../lib/validation");
};

before(async () => {
  lib = {
    db: await import("../lib/db"),
    orders: await import("../lib/orders"),
    pw: await import("../lib/auth/password"),
    v: await import("../lib/validation"),
  };
  const { run } = lib.db;
  const t = Date.now();
  run("INSERT INTO products (slug, name, price, stock, created_at, updated_at) VALUES ('a', 'A', 1000, 5, ?, ?)", t, t);
  run("INSERT INTO products (slug, name, price, stock, created_at, updated_at) VALUES ('b', 'B', NULL, 5, ?, ?)", t, t);
  run("INSERT INTO shipping_methods (name, cost, free_over) VALUES ('post', 300, 5000)");
  run("INSERT INTO discounts (code, kind, value, max_uses) VALUES ('HALF', 'percent', 50, 1)");
});

const input = (extra: object = {}) => ({
  fullName: "x", phone: "09120000000", email: null, province: "p", city: "c", address: "address 123", postalCode: "1234567890",
  note: "", shippingId: 1, discountCode: null, customerId: null, provider: "mock", ...extra,
});

test("quote uses server prices, caps quantity to stock and rejects unpriced items", () => {
  const q = lib.orders.quote([{ id: 1, qty: 9 }, { id: 2, qty: 1 }], 1, null);
  assert.equal(q.lines.length, 1);
  assert.equal(q.lines[0].qty, 5);
  assert.equal(q.subtotal, 5000);
  assert.equal(q.shippingCost, 0, "free shipping threshold");
  assert.equal(q.problems.length, 2);
});

test("order reserves stock, discount usage is limited, cancel releases both", () => {
  const { createOrder, releaseOrder } = lib.orders;
  const { one } = lib.db;
  const r = createOrder([{ id: 1, qty: 2 }], input({ discountCode: "HALF" }));
  assert.ok(r.order);
  assert.equal(r.order!.subtotal, 2000);
  assert.equal(r.order!.discount_amount, 1000);
  assert.equal(r.order!.total, 1000 + 300);
  assert.equal(one<{ stock: number }>("SELECT stock FROM products WHERE id = 1")!.stock, 3);
  const second = createOrder([{ id: 1, qty: 1 }], input({ discountCode: "HALF" }));
  assert.match(second.error ?? "", /ظرفیت/);
  releaseOrder(r.order!.id);
  releaseOrder(r.order!.id); // idempotent
  assert.equal(one<{ stock: number }>("SELECT stock FROM products WHERE id = 1")!.stock, 5);
  assert.equal(one<{ used_count: number }>("SELECT used_count FROM discounts WHERE code = 'HALF'")!.used_count, 0);
});

test("cannot order more than stock", () => {
  const r = lib.orders.createOrder([{ id: 1, qty: 6 }], input());
  assert.ok(r.error);
});

test("cart normalisation drops junk and merges lines", () => {
  assert.deepEqual(lib.orders.normalizeCart([{ id: 1, qty: 2 }, { id: 1, qty: 30 }, { id: "x", qty: 1 }, { id: 3, qty: -1 }, null]), [{ id: 1, qty: 20 }]);
  assert.deepEqual(lib.orders.normalizeCart("nope"), []);
});

test("password hashing verifies and rejects", async () => {
  const h = await lib.pw.hashPassword("correct horse battery");
  assert.ok(await lib.pw.verifyPassword("correct horse battery", h));
  assert.ok(!(await lib.pw.verifyPassword("wrong", h)));
  assert.ok(!(await lib.pw.verifyPassword("x", "garbage")));
});

test("validation normalises Persian digits and phone formats", () => {
  assert.equal(lib.v.phone.parse("۰۹۱۲ ۱۲۳ ۴۵۶۷"), "09121234567");
  assert.equal(lib.v.phone.parse("+989121234567"), "09121234567");
  assert.ok(!lib.v.phone.safeParse("12345").success);
  assert.equal(lib.v.intStr().parse("۱۲٬۰۰۰"), 12000);
  assert.ok(!lib.v.slug.safeParse("../etc").success);
});
