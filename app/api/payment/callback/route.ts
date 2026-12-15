import { NextResponse, type NextRequest } from "next/server";
import { one, run } from "@/lib/db";
import { markPaid, releaseOrder } from "@/lib/orders";
import { paymentProvider } from "@/lib/payments";
import { siteUrl } from "@/lib/settings";
import type { Order } from "@/lib/types";

/** Gateway return URL. Amount and authority are always checked against our own DB record, never the query string. */
export async function GET(req: NextRequest) {
  const sp = req.nextUrl.searchParams;
  const code = (sp.get("order") ?? "").slice(0, 20);
  const authority = (sp.get("Authority") ?? sp.get("authority") ?? "").slice(0, 80);
  const status = (sp.get("Status") ?? sp.get("status") ?? "").slice(0, 10);
  const order = one<Order>("SELECT * FROM orders WHERE code = ?", code);
  const back = (o?: Order) => NextResponse.redirect(o ? `${siteUrl()}/order/${o.code}?t=${o.access_token}` : `${siteUrl()}/cart`, 303);
  if (!order || !authority || order.payment_authority !== authority) return back();
  if (order.status !== "pending_payment" && !(order.status === "cancelled" && order.stock_released)) return back(order);

  const provider = paymentProvider();
  if (!provider || provider.id !== order.payment_provider) return back(order);
  const result = await provider.verify({ amount: order.total, authority, status }).catch(() => ({ ok: false as const }));
  if (result.ok) {
    markPaid(order.id, result.refId || "");
  } else if (order.status === "pending_payment") {
    run("UPDATE orders SET status = 'payment_failed', updated_at = ? WHERE id = ? AND status = 'pending_payment'", Date.now(), order.id);
    releaseOrder(order.id);
  }
  return back(order);
}
