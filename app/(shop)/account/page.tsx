import Link from "next/link";
import { redirect } from "next/navigation";
import { all } from "@/lib/db";
import { currentCustomer } from "@/lib/auth/customer";
import { BOOKING_STATUS_LABEL, formatDate, formatPrice, ORDER_STATUS_LABEL, toFa } from "@/lib/format";
import { faDate } from "@/lib/dates";
import type { Booking, Order } from "@/lib/types";
import { logoutCustomer } from "./actions";

export const metadata = { title: "حساب کاربری", robots: { index: false } };

export default async function AccountPage() {
  const c = await currentCustomer();
  if (!c) redirect("/account/login");
  const orders = all<Order>("SELECT * FROM orders WHERE customer_id = ? ORDER BY created_at DESC LIMIT 100", c.id);
  const bookings = all<Booking>("SELECT * FROM bookings WHERE customer_id = ? ORDER BY check_in DESC LIMIT 100", c.id);
  return (
    <div className="container" style={{ paddingBlock: "2.5rem 3rem" }}>
      <div className="section-head">
        <div><h1>سلام {c.name}</h1><p className="muted ltr">{toFa(c.phone)}</p></div>
        <form action={logoutCustomer}><button className="btn btn-ghost btn-sm">خروج از حساب</button></form>
      </div>
      {bookings.length > 0 && (
        <section style={{ marginBottom: "2.5rem" }} aria-labelledby="my-stays">
          <h2 id="my-stays">رزروهای اقامتگاه</h2>
          <div className="table-wrap">
            <table className="table">
              <thead><tr><th>کد رزرو</th><th>اتاق</th><th>ورود</th><th>شب</th><th>وضعیت</th><th><span className="sr-only">جزئیات</span></th></tr></thead>
              <tbody>
                {bookings.map((b) => (
                  <tr key={b.id}><td className="ltr">{b.code}</td><td>{b.room_name}</td><td>{faDate(b.check_in)}</td><td className="num">{toFa(b.nights)}</td>
                    <td>{BOOKING_STATUS_LABEL[b.status]}</td><td><Link href={`/booking/${b.code}`}>جزئیات</Link></td></tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
      <h2>سفارش‌های من</h2>
      {orders.length ? (
        <div className="table-wrap">
          <table className="table">
            <thead><tr><th>کد سفارش</th><th>تاریخ</th><th>مبلغ</th><th>وضعیت</th><th><span className="sr-only">جزئیات</span></th></tr></thead>
            <tbody>
              {orders.map((o) => (
                <tr key={o.id}>
                  <td className="ltr">{o.code}</td><td>{formatDate(o.created_at)}</td><td className="num">{formatPrice(o.total)}</td>
                  <td>{ORDER_STATUS_LABEL[o.status]}</td><td><Link href={`/order/${o.code}`}>جزئیات</Link></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="empty"><h2>هنوز سفارشی ثبت نکرده‌اید</h2><Link href="/products" className="btn">شروع خرید</Link></div>
      )}
    </div>
  );
}
