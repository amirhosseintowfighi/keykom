import Link from "next/link";
import { all } from "@/lib/db";
import { requireAdmin } from "@/lib/auth/admin";
import { formatPrice, toFa } from "@/lib/format";
import type { Room } from "@/lib/types";

export const metadata = { title: "اتاق‌ها" };

export default async function AdminRooms({ searchParams }: { searchParams: Promise<{ deleted?: string }> }) {
  await requireAdmin("stays");
  const { deleted } = await searchParams;
  const rows = all<Room & { upcoming: number }>(`SELECT r.*, (SELECT COUNT(*) FROM bookings b WHERE b.room_id = r.id AND b.status IN ('confirmed','checked_in') AND b.check_out >= date('now')) AS upcoming
    FROM rooms r ORDER BY r.sort_order, r.id`);
  return (
    <>
      <div className="admin-top">
        <h1>اتاق‌ها</h1>
        <div className="row-actions"><Link href="/admin/rooms/pricing" className="btn btn-ghost">قیمت فصلی و روزهای بسته</Link><Link href="/admin/rooms/new" className="btn">افزودن اتاق</Link></div>
      </div>
      {deleted && <div className="alert alert-success" style={{ marginBottom: "1rem" }}>اتاق حذف شد.</div>}
      <div className="table-wrap">
        <table className="table">
          <thead><tr><th>نام</th><th>ظرفیت</th><th>شب عادی</th><th>شب آخر هفته</th><th>تعداد واحد</th><th>رزرو پیش رو</th><th>وضعیت</th></tr></thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.id}>
                <td><Link href={`/admin/rooms/${r.id}`}>{r.name}</Link> {r.is_sample === 1 && <span className="badge badge-sample">نمونه</span>}</td>
                <td className="num">{toFa(r.base_guests)} تا {toFa(r.max_guests)} نفر</td>
                <td className="num">{r.price_weekday == null ? <span className="badge badge-amber">بدون قیمت</span> : formatPrice(r.price_weekday)}</td>
                <td className="num">{r.price_weekend == null ? "همان" : formatPrice(r.price_weekend)}</td>
                <td className="num">{toFa(r.units)}</td>
                <td className="num"><Link href={`/admin/bookings?room=${r.id}`}>{toFa(r.upcoming)}</Link></td>
                <td>{r.is_active ? <span className="badge badge-leaf">فعال</span> : <span className="badge">غیرفعال</span>}</td>
              </tr>
            ))}
            {!rows.length && <tr><td colSpan={7} className="muted">هنوز اتاقی تعریف نشده است.</td></tr>}
          </tbody>
        </table>
      </div>
    </>
  );
}
