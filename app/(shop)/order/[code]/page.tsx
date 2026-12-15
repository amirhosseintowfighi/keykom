import Link from "next/link";
import { notFound } from "next/navigation";
import { timingSafeEqual } from "node:crypto";
import { one } from "@/lib/db";
import { currentCustomer } from "@/lib/auth/customer";
import { orderItems } from "@/lib/orders";
import { formatDate, formatPrice, ORDER_STATUS_LABEL, toFa } from "@/lib/format";
import type { Order } from "@/lib/types";
import { ClearCartOnSuccess } from "@/components/cart/ClearCart";

export const metadata = { title: "وضعیت سفارش", robots: { index: false } };

function tokenOk(a: string, b: string) {
  const x = Buffer.from(a), y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
}

export default async function OrderPage({ params, searchParams }: { params: Promise<{ code: string }>; searchParams: Promise<{ t?: string }> }) {
  const { code } = await params;
  const { t } = await searchParams;
  const order = one<Order>("SELECT * FROM orders WHERE code = ?", code);
  if (!order) notFound();
  const customer = await currentCustomer();
  const allowed = (t && tokenOk(t, order.access_token)) || (customer && order.customer_id === customer.id);
  if (!allowed) notFound();
  const items = orderItems(order.id);
  const paid = !["pending_payment", "payment_failed", "cancelled"].includes(order.status);

  return (
    <div className="container" style={{ maxWidth: 820, paddingBottom: "3rem" }}>
      {paid && <ClearCartOnSuccess />}
      <header className="page-head">
        {paid ? (
          <div className="alert alert-success" role="status"><strong>سفارش شما با موفقیت ثبت و پرداخت شد.</strong> سپاس از خریدتان. کد سفارش را نگه دارید؛ با آن و شمارهٔ موبایلتان می‌توانید هر زمان از صفحهٔ <Link href="/track">پیگیری سفارش</Link> وضعیت ارسال را ببینید.</div>
        ) : order.status === "payment_failed" ? (
          <div className="alert alert-error" role="alert"><strong>پرداخت انجام نشد.</strong> مبلغی از حساب شما کسر نشده یا طی ۷۲ ساعت از سوی بانک بازمی‌گردد. سبد خرید شما حفظ شده است. <Link href="/cart">بازگشت به سبد</Link></div>
        ) : order.status === "cancelled" ? (
          <div className="alert alert-warn" role="status">این سفارش لغو شده است.</div>
        ) : (
          <div className="alert alert-info" role="status">این سفارش در انتظار پرداخت است.</div>
        )}
        <h1 style={{ marginTop: "1.25rem" }}>سفارش <span className="ltr">{order.code}</span></h1>
        <p className="muted">ثبت‌شده در {formatDate(order.created_at)} · وضعیت: <strong>{ORDER_STATUS_LABEL[order.status]}</strong>
          {order.payment_ref && <> · کد پیگیری پرداخت: <span className="ltr">{toFa(order.payment_ref)}</span></>}
          {order.tracking_code && <> · کد رهگیری مرسوله: <span className="ltr">{toFa(order.tracking_code)}</span></>}</p>
      </header>
      <div className="panel">
        <div className="table-wrap" style={{ border: 0 }}>
          <table className="table">
            <thead><tr><th>کالا</th><th>تعداد</th><th>مبلغ</th></tr></thead>
            <tbody>
              {items.map((i) => <tr key={i.id}><td>{i.name} {i.weight_label && <span className="muted small">({i.weight_label})</span>}</td><td className="num">{toFa(i.quantity)}</td><td className="num">{formatPrice(i.unit_price * i.quantity)}</td></tr>)}
            </tbody>
          </table>
        </div>
        <div style={{ maxWidth: 360, marginInlineStart: "auto", marginTop: "1rem" }}>
          <div className="sum-row"><span>جمع کالاها</span><span>{formatPrice(order.subtotal)}</span></div>
          <div className="sum-row"><span>ارسال ({order.shipping_name})</span><span>{order.shipping_cost ? formatPrice(order.shipping_cost) : "رایگان"}</span></div>
          {order.discount_amount > 0 && <div className="sum-row"><span>تخفیف</span><span>−{formatPrice(order.discount_amount)}</span></div>}
          <div className="sum-row total"><span>جمع کل</span><span>{formatPrice(order.total)}</span></div>
        </div>
        <p className="small muted" style={{ marginTop: "1rem" }}>گیرنده: {order.full_name} · {order.province}، {order.city}</p>
      </div>
      <p style={{ marginTop: "1.5rem" }}><Link href="/products" className="btn btn-ghost">بازگشت به فروشگاه</Link></p>
    </div>
  );
}
