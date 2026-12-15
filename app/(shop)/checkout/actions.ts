"use server";
import { redirect } from "next/navigation";
import { currentCustomer } from "@/lib/auth/customer";
import { productsByIds } from "@/lib/catalog";
import { run } from "@/lib/db";
import { createOrder, expireStaleOrders, normalizeCart, quote, releaseOrder } from "@/lib/orders";
import { paymentProvider } from "@/lib/payments";
import { clientIp, hit } from "@/lib/rate-limit";
import { getSettings, siteUrl } from "@/lib/settings";
import { mediaUrl } from "@/lib/uploads";
import { checkoutSchema, fieldErrors, formObject, type FormState } from "@/lib/validation";

export async function cartView(raw: unknown) {
  const lines = normalizeCart(raw);
  const products = productsByIds(lines.map((l) => l.id));
  return products.map((p) => ({
    id: p.id, slug: p.slug, name: p.name, weight: p.weight_label, price: p.price, stock: p.stock,
    image: p.image_file ? mediaUrl(p.image_file, 600) : null, illustration: p.illustration, isSample: p.is_sample === 1,
  }));
}

export async function previewQuote(raw: unknown, shippingId: number | null, code: string | null) {
  const q = quote(normalizeCart(raw), shippingId, code ? String(code).slice(0, 40) : null);
  return {
    lines: q.lines, problems: q.problems, subtotal: q.subtotal, shippingCost: q.shippingCost, hasShipping: Boolean(q.shipping),
    discountAmount: q.discountAmount, discountError: code ? q.discountError : null, total: q.total,
  };
}

export async function placeOrder(_prev: FormState, fd: FormData): Promise<FormState> {
  const values = formObject(fd);
  const settings = getSettings();
  if (settings.orders_enabled !== "1") return { message: "ثبت سفارش موقتاً غیرفعال است.", values };
  const provider = paymentProvider();
  if (!provider) return { message: "درگاه پرداخت هنوز پیکربندی نشده است؛ امکان ثبت سفارش آنلاین وجود ندارد.", values };

  const ip = await clientIp();
  if (!hit(`checkout:${ip}`, ip === "direct" ? 300 : 15, 10 * 60_000).ok) return { message: "درخواست‌های زیادی ثبت شد. چند دقیقهٔ دیگر دوباره تلاش کنید.", values };

  const parsed = checkoutSchema.safeParse(values);
  if (!parsed.success) return { errors: fieldErrors(parsed.error), message: "لطفاً خطاهای فرم را برطرف کنید.", values };
  const d = parsed.data;
  let cart: unknown;
  try { cart = JSON.parse(d.cart); } catch { cart = []; }

  expireStaleOrders();
  const customer = await currentCustomer();
  let result;
  try {
    result = createOrder(normalizeCart(cart), {
      fullName: d.fullName, phone: d.phone, email: d.email || null, province: d.province, city: d.city, address: d.address,
      postalCode: d.postalCode, note: d.note, shippingId: d.shippingId, discountCode: d.discountCode || null,
      customerId: customer?.id ?? null, provider: provider.id,
    });
  } catch {
    return { message: "موجودی برخی کالاها همین حالا تغییر کرد. سبد را بررسی و دوباره تلاش کنید.", values };
  }
  if (!result.order) return { message: result.error, values };
  const order = result.order;

  let redirectUrl: string;
  try {
    const start = await provider.start({
      orderCode: order.code, amount: order.total, description: `سفارش ${order.code} از ${settings.store_name}`,
      callbackUrl: `${siteUrl()}/api/payment/callback?order=${encodeURIComponent(order.code)}`, mobile: order.phone, email: order.email,
    });
    run("UPDATE orders SET payment_authority = ?, updated_at = ? WHERE id = ?", start.authority, Date.now(), order.id);
    redirectUrl = start.redirectUrl;
  } catch {
    run("UPDATE orders SET status = 'payment_failed', updated_at = ? WHERE id = ?", Date.now(), order.id);
    releaseOrder(order.id);
    return { message: "اتصال به درگاه پرداخت برقرار نشد. لطفاً دوباره تلاش کنید.", values };
  }
  redirect(redirectUrl);
}
