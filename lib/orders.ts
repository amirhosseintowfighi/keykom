import "server-only";
import { randomBytes } from "node:crypto";
import { all, one, run, tx } from "./db";
import { isPurchasable } from "./catalog";
import type { Discount, Order, OrderStatus, Product, ShippingMethod } from "./types";

export const MAX_QTY = 20;

export interface CartLine { id: number; qty: number }
export interface QuoteLine { productId: number; name: string; weight_label: string; unitPrice: number; qty: number; lineTotal: number }
export interface Quote {
  lines: QuoteLine[]; problems: string[]; subtotal: number; shipping: ShippingMethod | null; shippingCost: number;
  discount: Discount | null; discountAmount: number; discountError: string | null; total: number;
}

export function activeShippingMethods(): ShippingMethod[] {
  return all("SELECT * FROM shipping_methods WHERE is_active = 1 ORDER BY sort_order, id");
}

export function normalizeCart(raw: unknown): CartLine[] {
  if (!Array.isArray(raw)) return [];
  const map = new Map<number, number>();
  for (const it of raw.slice(0, 50)) {
    const id = Number((it as CartLine)?.id), qty = Number((it as CartLine)?.qty);
    if (Number.isInteger(id) && id > 0 && Number.isInteger(qty) && qty > 0) map.set(id, Math.min(MAX_QTY, (map.get(id) ?? 0) + qty));
  }
  return [...map].map(([id, qty]) => ({ id, qty }));
}

export function discountProblem(d: Discount | undefined, subtotal: number): string | null {
  const t = Date.now();
  if (!d || !d.is_active) return "کد تخفیف معتبر نیست.";
  if (d.starts_at && d.starts_at > t) return "این کد تخفیف هنوز فعال نشده است.";
  if (d.ends_at && d.ends_at < t) return "مهلت استفاده از این کد تخفیف تمام شده است.";
  if (d.max_uses != null && d.used_count >= d.max_uses) return "ظرفیت استفاده از این کد تخفیف تکمیل شده است.";
  if (subtotal < d.min_subtotal) return "مبلغ سبد برای این کد تخفیف کافی نیست.";
  return null;
}

/** Server-side source of truth for every price: the client never sends amounts. */
export function quote(cart: CartLine[], shippingId?: number | null, code?: string | null): Quote {
  const problems: string[] = [];
  const lines: QuoteLine[] = [];
  for (const { id, qty } of cart) {
    const p = one<Product>("SELECT * FROM products WHERE id = ?", id);
    if (!p || !isPurchasable(p)) { problems.push(p ? `«${p.name}» در حال حاضر قابل سفارش نیست.` : "یکی از کالاهای سبد دیگر موجود نیست."); continue; }
    let q = qty;
    if (q > p.stock) { problems.push(`از «${p.name}» فقط ${p.stock} عدد موجود است.`); q = p.stock; }
    lines.push({ productId: p.id, name: p.name, weight_label: p.weight_label, unitPrice: p.price!, qty: q, lineTotal: p.price! * q });
  }
  const subtotal = lines.reduce((s, l) => s + l.lineTotal, 0);
  const methods = activeShippingMethods();
  const shipping = methods.find((m) => m.id === shippingId) ?? null;
  const shippingCost = shipping ? (shipping.free_over != null && subtotal >= shipping.free_over ? 0 : shipping.cost) : 0;
  let discount: Discount | null = null, discountAmount = 0, discountError: string | null = null;
  if (code && code.trim()) {
    const d = one<Discount>("SELECT * FROM discounts WHERE code = ?", code.trim());
    discountError = discountProblem(d, subtotal);
    if (!discountError && d) {
      discount = d;
      discountAmount = d.kind === "percent" ? Math.floor((subtotal * Math.min(100, d.value)) / 100) : Math.min(d.value, subtotal);
    }
  }
  return { lines, problems, subtotal, shipping, shippingCost, discount, discountAmount, discountError, total: subtotal - discountAmount + shippingCost };
}

export interface OrderInput {
  fullName: string; phone: string; email: string | null; province: string; city: string; address: string; postalCode: string; note: string;
  shippingId: number; discountCode: string | null; customerId: number | null; provider: string;
}

export function newCode() {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const bytes = randomBytes(8);
  return "KK-" + [...bytes].map((b) => alphabet[b % alphabet.length]).join("");
}

/** Creates the order and reserves stock atomically. Stock is released again if payment fails or the order is cancelled. */
export function createOrder(cart: CartLine[], input: OrderInput): { order?: Order; error?: string } {
  return tx(() => {
    const q = quote(cart, input.shippingId, input.discountCode);
    if (!q.lines.length) return { error: "سبد خرید خالی است یا کالاهای آن موجود نیستند." };
    if (q.problems.length) return { error: q.problems.join(" ") };
    if (!q.shipping) return { error: "روش ارسال را انتخاب کنید." };
    if (input.discountCode && q.discountError) return { error: q.discountError };
    for (const l of q.lines) {
      const r = run("UPDATE products SET stock = stock - ? WHERE id = ? AND stock >= ?", l.qty, l.productId, l.qty);
      if (r.changes !== 1) throw new Error("stock_race");
    }
    if (q.discount) run("UPDATE discounts SET used_count = used_count + 1 WHERE id = ?", q.discount.id);
    const t = Date.now();
    const code = newCode();
    const info = run(`INSERT INTO orders (code, access_token, customer_id, status, full_name, phone, email, province, city, address, postal_code, note,
      shipping_method_id, shipping_name, shipping_cost, subtotal, discount_code, discount_amount, total, payment_provider, created_at, updated_at)
      VALUES (?, ?, ?, 'pending_payment', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      code, randomBytes(18).toString("base64url"), input.customerId, input.fullName, input.phone, input.email, input.province, input.city,
      input.address, input.postalCode, input.note, q.shipping.id, q.shipping.name, q.shippingCost, q.subtotal,
      q.discount?.code ?? null, q.discountAmount, q.total, input.provider, t, t);
    const orderId = Number(info.lastInsertRowid);
    for (const l of q.lines) {
      run("INSERT INTO order_items (order_id, product_id, name, weight_label, unit_price, quantity) VALUES (?, ?, ?, ?, ?, ?)",
        orderId, l.productId, l.name, l.weight_label, l.unitPrice, l.qty);
    }
    return { order: one<Order>("SELECT * FROM orders WHERE id = ?", orderId)! };
  });
}

/** Returns reserved stock and discount usage once (idempotent). */
export function releaseOrder(orderId: number) {
  tx(() => {
    const o = one<Order>("SELECT * FROM orders WHERE id = ?", orderId);
    if (!o || o.stock_released) return;
    for (const it of all<{ product_id: number | null; quantity: number }>("SELECT product_id, quantity FROM order_items WHERE order_id = ?", orderId)) {
      if (it.product_id) run("UPDATE products SET stock = stock + ? WHERE id = ?", it.quantity, it.product_id);
    }
    if (o.discount_code) run("UPDATE discounts SET used_count = MAX(0, used_count - 1) WHERE code = ?", o.discount_code);
    run("UPDATE orders SET stock_released = 1, updated_at = ? WHERE id = ?", Date.now(), orderId);
  });
}

export function orderItems(orderId: number) {
  return all<{ id: number; product_id: number | null; name: string; weight_label: string; unit_price: number; quantity: number }>(
    "SELECT * FROM order_items WHERE order_id = ? ORDER BY id", orderId);
}

export const PENDING_TTL_MS = 60 * 60_000;

/** Cancels unpaid orders older than the TTL so reserved stock is not held forever. */
export function expireStaleOrders() {
  const stale = all<{ id: number }>("SELECT id FROM orders WHERE status = 'pending_payment' AND created_at < ?", Date.now() - PENDING_TTL_MS);
  for (const { id } of stale) {
    run("UPDATE orders SET status = 'cancelled', admin_note = TRIM(admin_note || ' لغو خودکار: پرداخت در مهلت انجام نشد.'), updated_at = ? WHERE id = ? AND status = 'pending_payment'", Date.now(), id);
    releaseOrder(id);
  }
}

/** Marks an order paid. If its stock had already been released (late payment) it is re-deducted and flagged for review. */
export function markPaid(orderId: number, refId: string) {
  tx(() => {
    const o = one<Order>("SELECT * FROM orders WHERE id = ?", orderId)!;
    let note = o.admin_note;
    if (o.stock_released) {
      for (const it of orderItems(orderId)) if (it.product_id) run("UPDATE products SET stock = MAX(0, stock - ?) WHERE id = ?", it.quantity, it.product_id);
      if (o.discount_code) run("UPDATE discounts SET used_count = used_count + 1 WHERE code = ?", o.discount_code);
      note = `${note} پرداخت پس از لغو خودکار تأیید شد؛ موجودی را بررسی کنید.`.trim();
    }
    run("UPDATE orders SET status = 'paid', payment_ref = ?, stock_released = 0, admin_note = ?, updated_at = ? WHERE id = ?", refId, note, Date.now(), orderId);
  });
}

/** Allowed manual status changes in the admin panel. */
export const TRANSITIONS: Record<OrderStatus, OrderStatus[]> = {
  pending_payment: ["paid", "cancelled"],
  payment_failed: ["cancelled"],
  paid: ["processing", "shipped", "cancelled"],
  processing: ["shipped", "cancelled"],
  shipped: ["delivered"],
  delivered: [],
  cancelled: [],
};

/** Cheapest active shipping cost and the lowest free-shipping threshold, for transparent display before checkout. */
export function shippingSummary(): { minCost: number; freeOver: number | null } | null {
  const ms = activeShippingMethods();
  if (!ms.length) return null;
  const thresholds = ms.map((m) => m.free_over).filter((v): v is number => v != null);
  return { minCost: Math.min(...ms.map((m) => m.cost)), freeOver: thresholds.length ? Math.min(...thresholds) : null };
}
