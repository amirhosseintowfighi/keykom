import { notFound } from "next/navigation";
import { one } from "@/lib/db";
import { paymentProvider } from "@/lib/payments";
import { formatPrice } from "@/lib/format";
import type { Order } from "@/lib/types";

export const metadata = { title: "درگاه آزمایشی", robots: { index: false } };

/** Simulated gateway page — only reachable when the mock provider is active. */
export default async function MockGateway({ searchParams }: { searchParams: Promise<{ order?: string; authority?: string }> }) {
  const sp = await searchParams;
  const provider = paymentProvider();
  if (provider?.id !== "mock") notFound();
  const order = one<Order>("SELECT * FROM orders WHERE code = ? AND payment_authority = ?", sp.order ?? "", sp.authority ?? "");
  if (!order || order.status !== "pending_payment") notFound();
  const cb = (s: string) => `/api/payment/callback?order=${encodeURIComponent(order.code)}&Authority=${encodeURIComponent(order.payment_authority!)}&Status=${s}`;
  return (
    <div className="container status-page">
      <div className="panel" style={{ maxWidth: 480 }}>
        <span className="badge badge-sample">درگاه آزمایشی — پول واقعی جابه‌جا نمی‌شود</span>
        <h1 style={{ fontSize: "1.4rem", marginTop: "1rem" }}>پرداخت سفارش <span className="ltr">{order.code}</span></h1>
        <p className="price" style={{ fontSize: "1.4rem" }}>{formatPrice(order.total)}</p>
        <div style={{ display: "flex", gap: ".75rem", justifyContent: "center", flexWrap: "wrap" }}>
          <a className="btn" href={cb("OK")}>شبیه‌سازی پرداخت موفق</a>
          <a className="btn btn-ghost" href={cb("NOK")}>شبیه‌سازی انصراف</a>
        </div>
      </div>
    </div>
  );
}
