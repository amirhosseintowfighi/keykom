import Link from "next/link";
import { all } from "@/lib/db";
import { requireAdmin } from "@/lib/auth/admin";
import { formatNumber, formatPrice } from "@/lib/format";

export const metadata = { title: "محصولات" };

export default async function AdminProducts({ searchParams }: { searchParams: Promise<{ q?: string; deleted?: string }> }) {
  await requireAdmin("products");
  const { q = "", deleted } = await searchParams;
  const like = `%${q.slice(0, 80)}%`;
  const rows = all<{ id: number; name: string; slug: string; price: number | null; stock: number; is_active: number; is_featured: number; is_sample: number; cat: string | null }>(
    `SELECT p.id, p.name, p.slug, p.price, p.stock, p.is_active, p.is_featured, p.is_sample, c.name AS cat FROM products p LEFT JOIN categories c ON c.id = p.category_id
     WHERE p.name LIKE ? OR p.slug LIKE ? ORDER BY p.updated_at DESC LIMIT 300`, like, like);
  return (
    <>
      <div className="admin-top"><h1>محصولات</h1><Link href="/admin/products/new" className="btn">افزودن محصول</Link></div>
      {deleted && <div className="alert alert-success" style={{ marginBottom: "1rem" }}>محصول حذف شد.</div>}
      <form className="toolbar" method="get"><input name="q" className="input" defaultValue={q} placeholder="جست‌وجوی نام یا نامک" style={{ maxWidth: 320 }} aria-label="جست‌وجو" /><button className="btn btn-dark btn-sm">جست‌وجو</button></form>
      <div className="table-wrap">
        <table className="table">
          <thead><tr><th>نام</th><th>دسته</th><th>قیمت</th><th>موجودی</th><th>وضعیت</th></tr></thead>
          <tbody>
            {rows.map((p) => (
              <tr key={p.id}>
                <td><Link href={`/admin/products/${p.id}`}>{p.name}</Link> {p.is_sample === 1 && <span className="badge badge-sample">نمونه</span>}</td>
                <td>{p.cat ?? "—"}</td>
                <td className="num">{p.price == null ? <span className="badge badge-amber">بدون قیمت</span> : formatPrice(p.price)}</td>
                <td className="num">{p.stock <= 0 ? <span className="badge badge-danger">ناموجود</span> : formatNumber(p.stock)}</td>
                <td>{p.is_active ? <span className="badge badge-leaf">فعال</span> : <span className="badge">پیش‌نویس</span>} {p.is_featured === 1 && <span className="badge badge-amber">منتخب</span>}</td>
              </tr>
            ))}
            {!rows.length && <tr><td colSpan={5} className="muted">محصولی پیدا نشد.</td></tr>}
          </tbody>
        </table>
      </div>
    </>
  );
}
