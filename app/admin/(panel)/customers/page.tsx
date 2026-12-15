import { all } from "@/lib/db";
import { requireAdmin } from "@/lib/auth/admin";
import { formatDate, formatNumber, formatPrice } from "@/lib/format";
import { ActionButton } from "@/components/admin/AdminForm";
import { toggleCustomer } from "../../actions";

export const metadata = { title: "مشتریان" };

export default async function Customers({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  await requireAdmin("customers");
  const { q = "" } = await searchParams;
  const l = `%${q.slice(0, 60)}%`;
  const rows = all<{ id: number; name: string; phone: string; email: string | null; is_active: number; created_at: number; orders: number; spent: number }>(
    `SELECT c.id, c.name, c.phone, c.email, c.is_active, c.created_at,
      (SELECT COUNT(*) FROM orders o WHERE o.customer_id = c.id) AS orders,
      (SELECT COALESCE(SUM(total),0) FROM orders o WHERE o.customer_id = c.id AND o.status IN ('paid','processing','shipped','delivered')) AS spent
     FROM customers c WHERE c.name LIKE ? OR c.phone LIKE ? ORDER BY c.created_at DESC LIMIT 300`, l, l);
  return (
    <>
      <div className="admin-top"><h1>مشتریان</h1></div>
      <form className="toolbar" method="get"><input name="q" className="input" defaultValue={q} placeholder="نام یا موبایل" style={{ maxWidth: 260 }} aria-label="جست‌وجو" /><button className="btn btn-dark btn-sm">جست‌وجو</button></form>
      <div className="table-wrap"><table className="table">
        <thead><tr><th>نام</th><th>موبایل</th><th>ایمیل</th><th>سفارش‌ها</th><th>خرید موفق</th><th>عضویت</th><th>وضعیت</th></tr></thead>
        <tbody>{rows.map((c) => (
          <tr key={c.id}><td>{c.name}</td><td className="ltr">{c.phone}</td><td className="ltr">{c.email ?? "—"}</td><td className="num">{formatNumber(c.orders)}</td><td className="num">{formatPrice(c.spent)}</td><td>{formatDate(c.created_at)}</td>
            <td><ActionButton action={toggleCustomer} id={c.id} label={c.is_active ? "مسدودکردن" : "فعال‌سازی"} confirm={c.is_active ? "حساب این مشتری مسدود و از همهٔ دستگاه‌ها خارج شود؟" : undefined} /></td></tr>
        ))}{!rows.length && <tr><td colSpan={7} className="muted">مشتری‌ای ثبت نشده است.</td></tr>}</tbody>
      </table></div>
    </>
  );
}
