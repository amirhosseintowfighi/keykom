import Link from "next/link";
import { all } from "@/lib/db";
import { requireAdmin } from "@/lib/auth/admin";
import { expireStaleOrders } from "@/lib/orders";
import { formatDate, formatPrice, ORDER_STATUS_LABEL } from "@/lib/format";
import type { Order } from "@/lib/types";

export const metadata = { title: "سفارش‌ها" };

export default async function Orders({ searchParams }: { searchParams: Promise<{ status?: string; q?: string }> }) {
  await requireAdmin("orders");
  expireStaleOrders();
  const { status = "", q = "" } = await searchParams;
  const where: string[] = []; const params: unknown[] = [];
  if (status && status in ORDER_STATUS_LABEL) { where.push("status = ?"); params.push(status); }
  if (q) { where.push("(code LIKE ? OR full_name LIKE ? OR phone LIKE ?)"); const l = `%${q.slice(0, 60)}%`; params.push(l, l, l); }
  const rows = all<Order>(`SELECT * FROM orders ${where.length ? `WHERE ${where.join(" AND ")}` : ""} ORDER BY created_at DESC LIMIT 300`, ...params);
  return (
    <>
      <div className="admin-top"><h1>سفارش‌ها</h1></div>
      <form className="toolbar" method="get">
        <input name="q" className="input" defaultValue={q} placeholder="کد، نام یا موبایل" style={{ maxWidth: 260 }} aria-label="جست‌وجو" />
        <select name="status" className="select" defaultValue={status} style={{ width: "auto" }} aria-label="وضعیت">
          <option value="">همهٔ وضعیت‌ها</option>
          {Object.entries(ORDER_STATUS_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </select>
        <button className="btn btn-dark btn-sm">اعمال فیلتر</button>
      </form>
      <div className="table-wrap"><table className="table">
        <thead><tr><th>کد</th><th>مشتری</th><th>موبایل</th><th>مبلغ</th><th>وضعیت</th><th>تاریخ</th></tr></thead>
        <tbody>
          {rows.map((o) => (
            <tr key={o.id}><td><Link href={`/admin/orders/${o.id}`} className="ltr">{o.code}</Link></td><td>{o.full_name}</td><td className="ltr">{o.phone}</td>
              <td className="num">{formatPrice(o.total)}</td><td>{ORDER_STATUS_LABEL[o.status]}{o.payment_provider === "mock" && <span className="badge badge-sample" style={{ marginInlineStart: 4 }}>آزمایشی</span>}</td><td>{formatDate(o.created_at)}</td></tr>
          ))}
          {!rows.length && <tr><td colSpan={6} className="muted">سفارشی پیدا نشد.</td></tr>}
        </tbody>
      </table></div>
    </>
  );
}
