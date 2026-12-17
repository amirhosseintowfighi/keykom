import Link from "next/link";
import { all, one } from "@/lib/db";
import { can, requireAdmin } from "@/lib/auth/admin";
import { expireStaleOrders } from "@/lib/orders";
import { paymentProvider } from "@/lib/payments";
import { formatDate, formatNumber, formatPrice, ORDER_STATUS_LABEL } from "@/lib/format";
import type { Booking, Order } from "@/lib/types";
import { expireStaleBookings } from "@/lib/stays";
import { faDate, todayTehran } from "@/lib/dates";
import { toFa } from "@/lib/format";

export const metadata = { title: "داشبورد" };

export default async function Dashboard({ searchParams }: { searchParams: Promise<{ denied?: string }> }) {
  const me = await requireAdmin("dashboard");
  const { denied } = await searchParams;
  expireStaleOrders();
  const dayStart = new Date(); dayStart.setHours(0, 0, 0, 0);
  const n = (sql: string, ...p: unknown[]) => one<{ n: number }>(sql, ...p)!.n ?? 0;
  const toShip = n("SELECT COUNT(*) AS n FROM orders WHERE status IN ('paid','processing')");
  const today = n("SELECT COUNT(*) AS n FROM orders WHERE created_at >= ? AND status NOT IN ('pending_payment','payment_failed','cancelled')", dayStart.getTime());
  const revenue30 = n("SELECT COALESCE(SUM(total),0) AS n FROM orders WHERE created_at >= ? AND status IN ('paid','processing','shipped','delivered')", Date.now() - 30 * 86400_000);
  const lowStock = all<{ id: number; name: string; stock: number }>("SELECT id, name, stock FROM products WHERE is_active = 1 AND stock <= 3 ORDER BY stock LIMIT 8");
  const unread = n("SELECT COUNT(*) AS n FROM contact_messages WHERE is_read = 0");
  const noPrice = n("SELECT COUNT(*) AS n FROM products WHERE is_active = 1 AND price IS NULL");
  const samples = n("SELECT COUNT(*) AS n FROM products WHERE is_sample = 1") + n("SELECT COUNT(*) AS n FROM pages WHERE is_sample = 1") + n("SELECT COUNT(*) AS n FROM testimonials WHERE is_sample = 1");
  const recent = can(me.role, "orders") ? all<Order>("SELECT * FROM orders ORDER BY created_at DESC LIMIT 8") : [];
  const provider = paymentProvider();
  const stays = can(me.role, "stays");
  if (stays) expireStaleBookings();
  const tday = todayTehran();
  const arrivals = stays ? all<Booking>("SELECT * FROM bookings WHERE check_in = ? AND status IN ('confirmed','pending_payment') ORDER BY room_name", tday) : [];
  const departures = stays ? n("SELECT COUNT(*) AS n FROM bookings WHERE check_out = ? AND status IN ('checked_in','confirmed')", tday) : 0;
  const inHouse = stays ? n("SELECT COUNT(*) AS n FROM bookings WHERE status = 'checked_in'") : 0;
  const cancelReqs = stays ? n("SELECT COUNT(*) AS n FROM bookings WHERE cancel_requested = 1 AND status NOT IN ('cancelled','completed')") : 0;
  const stayRevenue = stays ? n("SELECT COALESCE(SUM(paid_amount - refund_amount),0) AS n FROM bookings WHERE created_at >= ?", Date.now() - 30 * 86400_000) : 0;

  return (
    <>
      <div className="admin-top"><h1>داشبورد</h1></div>
      {denied && <div className="alert alert-warn" style={{ marginBottom: "1rem" }}>به آن بخش دسترسی ندارید.</div>}
      {!provider && <div className="alert alert-error" style={{ marginBottom: "1rem" }}>درگاه پرداخت پیکربندی نشده است؛ ثبت سفارش آنلاین بسته است. متغیرهای PAYMENT_PROVIDER و ZARINPAL_MERCHANT_ID را در محیط سرور تنظیم کنید.</div>}
      {provider?.isTest && <div className="alert alert-warn" style={{ marginBottom: "1rem" }}>درگاه در حالت آزمایشی است ({provider.label}). پیش از راه‌اندازی، درگاه واقعی را فعال کنید.</div>}
      {samples > 0 && <div className="alert alert-info" style={{ marginBottom: "1rem" }}>{formatNumber(samples)} مورد محتوای نمونه (محصول/صفحه/نظر) هنوز با دادهٔ واقعی جایگزین نشده است.</div>}
      <div className="stat-grid">
        <div className="stat stat-lead"><b>{formatNumber(revenue30)} <small>تومان</small></b><span>فروش ۳۰ روز اخیر</span></div>
        <div className="stat"><b>{formatNumber(toShip)}</b><span>سفارش آمادهٔ ارسال</span></div>
        <div className="stat"><b>{formatNumber(today)}</b><span>سفارش پرداخت‌شدهٔ امروز</span></div>
        <div className="stat"><b>{formatNumber(unread)}</b><span>پیام خوانده‌نشده</span></div>
        <div className="stat"><b>{formatNumber(noPrice)}</b><span>محصول فعال بدون قیمت</span></div>
      </div>
      {stays && (
        <>
          {cancelReqs > 0 && <div className="alert alert-warn" style={{ marginBottom: "1rem" }}><Link href="/admin/bookings?view=requests">{toFa(cancelReqs)} درخواست لغو رزرو</Link> منتظر بررسی است.</div>}
          <div className="stat-grid">
            <div className="stat"><b>{formatNumber(stayRevenue)} <small>تومان</small></b><span>دریافتی رزرو ۳۰ روز اخیر</span></div>
            <div className="stat"><b>{formatNumber(arrivals.length)}</b><span><Link href="/admin/bookings?view=arrivals">ورود امروز</Link></span></div>
            <div className="stat"><b>{formatNumber(departures)}</b><span><Link href="/admin/bookings?view=departures">خروج امروز</Link></span></div>
            <div className="stat"><b>{formatNumber(inHouse)}</b><span><Link href="/admin/bookings?view=inhouse">مهمان در اقامت</Link></span></div>
          </div>
        </>
      )}
      <div className="admin-grid">
        {stays && arrivals.length > 0 && (
          <section className="admin-card">
            <h2>ورودهای امروز، {faDate(tday)}</h2>
            <ul>{arrivals.map((b) => <li key={b.id}><Link href={`/admin/bookings/${b.id}`}>{b.full_name}</Link> — {b.room_name}، {toFa(b.nights)} شب{b.arrival_time ? `، رسیدن ${b.arrival_time}` : ""}</li>)}</ul>
          </section>
        )}
        {can(me.role, "orders") && (
          <section className="admin-card">
            <h2>آخرین سفارش‌ها</h2>
            {recent.length ? (
              <div className="table-wrap"><table className="table"><thead><tr><th>کد</th><th>مشتری</th><th>مبلغ</th><th>وضعیت</th><th>تاریخ</th></tr></thead><tbody>
                {recent.map((o) => <tr key={o.id}><td><Link href={`/admin/orders/${o.id}`} className="ltr">{o.code}</Link></td><td>{o.full_name}</td><td className="num">{formatPrice(o.total)}</td><td>{ORDER_STATUS_LABEL[o.status]}</td><td>{formatDate(o.created_at)}</td></tr>)}
              </tbody></table></div>
            ) : <p className="muted">هنوز سفارشی ثبت نشده است.</p>}
          </section>
        )}
        {can(me.role, "products") && (
          <section className="admin-card">
            <h2>موجودی کم</h2>
            {lowStock.length ? <ul>{lowStock.map((p) => <li key={p.id}><Link href={`/admin/products/${p.id}`}>{p.name}</Link> — {formatNumber(p.stock)}</li>)}</ul> : <p className="muted">موردی نیست.</p>}
          </section>
        )}
      </div>
    </>
  );
}
