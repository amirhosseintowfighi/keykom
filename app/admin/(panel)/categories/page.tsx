import Link from "next/link";
import { all, one } from "@/lib/db";
import { requireAdmin } from "@/lib/auth/admin";
import { formatNumber } from "@/lib/format";
import type { Category } from "@/lib/types";
import { ILLUSTRATIONS } from "@/components/illustrations";
import { AdminForm, AField, ACheck, ActionButton, Submit } from "@/components/admin/AdminForm";
import { deleteCategory, saveCategory } from "../../actions";

export const metadata = { title: "دسته‌بندی‌ها" };

export default async function Categories({ searchParams }: { searchParams: Promise<{ edit?: string }> }) {
  await requireAdmin("categories");
  const { edit } = await searchParams;
  const rows = all<Category & { n: number }>("SELECT c.*, (SELECT COUNT(*) FROM products p WHERE p.category_id = c.id) AS n FROM categories c ORDER BY sort_order, id");
  const cur = edit ? one<Category>("SELECT * FROM categories WHERE id = ?", Number(edit)) : undefined;
  return (
    <>
      <div className="admin-top"><h1>دسته‌بندی‌ها</h1></div>
      <div className="admin-grid">
        <div className="table-wrap"><table className="table">
          <thead><tr><th>نام</th><th>نامک</th><th>محصولات</th><th>وضعیت</th><th></th></tr></thead>
          <tbody>{rows.map((c) => (
            <tr key={c.id}><td>{c.name}</td><td className="ltr">{c.slug}</td><td className="num">{formatNumber(c.n)}</td><td>{c.is_active ? "فعال" : "غیرفعال"}</td>
              <td><div className="row-actions"><Link href={`?edit=${c.id}`}>ویرایش</Link><ActionButton action={deleteCategory} id={c.id} label="حذف" confirm={`دستهٔ «${c.name}» حذف شود؟ محصولات آن بدون دسته می‌شوند.`} /></div></td></tr>
          ))}</tbody>
        </table></div>
        <section className="admin-card">
          <h2>{cur ? `ویرایش «${cur.name}»` : "دستهٔ جدید"}</h2>
          <AdminForm action={saveCategory} key={cur?.id ?? "new"} resetOnSuccess={!cur} className="form-grid">
            <input type="hidden" name="id" value={cur?.id ?? ""} />
            <AField name="name" label="نام" defaultValue={cur?.name} required />
            <AField name="slug" label="نامک" defaultValue={cur?.slug} dir="ltr" required />
            <AField name="description" label="توضیح" defaultValue={cur?.description} textarea rows={3} />
            <AField name="illustration" label="تصویرسازی" defaultValue={cur?.illustration ?? "basket"} options={ILLUSTRATIONS.map((i) => ({ value: i.key, label: i.label }))} />
            <AField name="seo_title" label="عنوان سئو" defaultValue={cur?.seo_title} />
            <AField name="seo_description" label="توضیح متا" defaultValue={cur?.seo_description} textarea rows={2} />
            <AField name="sort_order" label="ترتیب" defaultValue={cur?.sort_order ?? 0} dir="ltr" inputMode="numeric" />
            <ACheck name="is_active" label="فعال" defaultChecked={cur ? cur.is_active : 1} />
            <div className="row-actions"><Submit />{cur && <Link href="/admin/categories" className="btn btn-ghost">انصراف</Link>}</div>
          </AdminForm>
        </section>
      </div>
    </>
  );
}
