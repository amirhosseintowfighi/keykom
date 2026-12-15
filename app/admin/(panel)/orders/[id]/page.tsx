import { notFound } from "next/navigation";
import { one } from "@/lib/db";
import { requireAdmin } from "@/lib/auth/admin";
import { orderItems, TRANSITIONS } from "@/lib/orders";
import { formatDate, formatPrice, ORDER_STATUS_LABEL, toFa } from "@/lib/format";
import type { Order } from "@/lib/types";
import { AdminForm, AField, Submit } from "@/components/admin/AdminForm";
import { updateOrder } from "../../../actions";

export const metadata = { title: "جزئیات سفارش" };

export default async function OrderDetail({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin("orders");
  const o = one<Order>("SELECT * FROM orders WHERE id = ?", Number((await params).id));
  if (!o) notFound();
  const items = orderItems(o.id);
  const next = TRANSITIONS[o.status];
  return (
    <>
      <div className="admin-top"><h1>سفارش <span className="ltr">{o.code}</span></h1><span className="badge badge-leaf">{ORDER_STATUS_LABEL[o.status]}</span></div>
      <div className="admin-grid">
        <div>
          <section className="admin-card">
            <h2>اقلام</h2>
            <div className="table-wrap"><table className="table">
              <thead><tr><th>کالا</th><th>قیمت واحد</th><th>تعداد</th><th>جمع</th></tr></thead>
              <tbody>{items.map((i) => <tr key={i.id}><td>{i.name} <span className="muted small">{i.weight_label}</span></td><td className="num">{formatPrice(i.unit_price)}</td><td className="num">{toFa(i.quantity)}</td><td className="num">{formatPrice(i.unit_price * i.quantity)}</td></tr>)}</tbody>
            </table></div>
            <div style={{ maxWidth: 340, marginInlineStart: "auto", marginTop: "1rem" }}>
              <div className="sum-row"><span>جمع کالاها</span><span>{formatPrice(o.subtotal)}</span></div>
              <div className="sum-row"><span>ارسال: {o.shipping_name}</span><span>{formatPrice(o.shipping_cost)}</span></div>
              {o.discount_amount > 0 && <div className="sum-row"><span>تخفیف ({o.discount_code})</span><span>−{formatPrice(o.discount_amount)}</span></div>}
              <div className="sum-row total"><span>جمع کل</span><span>{formatPrice(o.total)}</span></div>
            </div>
          </section>
          <section className="admin-card">
            <h2>گیرنده</h2>
            <dl className="spec-list">
              <dt>نام</dt><dd>{o.full_name}</dd>
              <dt>موبایل</dt><dd className="ltr">{o.phone}</dd>
              {o.email && (<><dt>ایمیل</dt><dd className="ltr">{o.email}</dd></>)}
              <dt>نشانی</dt><dd>{o.province}، {o.city}، {o.address}</dd>
              <dt>کد پستی</dt><dd className="ltr">{o.postal_code}</dd>
              {o.note && (<><dt>یادداشت مشتری</dt><dd>{o.note}</dd></>)}
            </dl>
          </section>
        </div>
        <section className="admin-card">
          <h2>مدیریت سفارش</h2>
          <dl className="spec-list small">
            <dt>ثبت</dt><dd>{formatDate(o.created_at)}</dd>
            <dt>درگاه</dt><dd>{o.payment_provider === "mock" ? "آزمایشی" : o.payment_provider}</dd>
            <dt>کد پیگیری پرداخت</dt><dd className="ltr">{o.payment_ref ?? "—"}</dd>
          </dl>
          <AdminForm action={updateOrder} className="form-grid" key={o.updated_at}>
            <input type="hidden" name="id" value={o.id} />
            <AField name="status" label="وضعیت" defaultValue={o.status} options={[{ value: o.status, label: `${ORDER_STATUS_LABEL[o.status]} (فعلی)` }, ...next.map((s) => ({ value: s, label: ORDER_STATUS_LABEL[s] }))]}
              hint={o.status === "pending_payment" ? "تأیید دستی پرداخت فقط وقتی پرداخت را خارج از سایت دریافت کرده‌اید. لغو، موجودی را برمی‌گرداند." : "لغو سفارش، موجودی کالاها را برمی‌گرداند (بازپرداخت وجه باید جداگانه انجام شود)."} />
            <AField name="tracking_code" label="کد رهگیری مرسوله" defaultValue={o.tracking_code} dir="ltr" />
            <AField name="admin_note" label="یادداشت داخلی" defaultValue={o.admin_note} textarea rows={3} />
            <Submit>به‌روزرسانی</Submit>
          </AdminForm>
        </section>
      </div>
    </>
  );
}
