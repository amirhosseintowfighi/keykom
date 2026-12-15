import Link from "next/link";
import { all, one } from "@/lib/db";
import { requireAdmin } from "@/lib/auth/admin";
import type { Banner } from "@/lib/types";
import { AdminForm, AField, ACheck, ActionButton, Submit } from "@/components/admin/AdminForm";
import { deleteBanner, saveBanner } from "../../actions";

export const metadata = { title: "بنرها" };

export default async function Banners({ searchParams }: { searchParams: Promise<{ edit?: string }> }) {
  await requireAdmin("content");
  const { edit } = await searchParams;
  const rows = all<Banner>("SELECT * FROM banners ORDER BY sort_order, id");
  const cur = edit ? one<Banner>("SELECT * FROM banners WHERE id = ?", Number(edit)) : undefined;
  return (
    <>
      <div className="admin-top"><h1>بنر صفحهٔ اصلی</h1></div>
      <p className="muted">اولین بنر فعال (بر اساس ترتیب) در بخش ابتدایی صفحهٔ اصلی نمایش داده می‌شود.</p>
      <div className="admin-grid">
        <div className="table-wrap"><table className="table">
          <thead><tr><th>عنوان</th><th>دکمه</th><th>وضعیت</th><th></th></tr></thead>
          <tbody>{rows.map((b) => (
            <tr key={b.id}><td>{b.title}</td><td>{b.cta_text} <span className="ltr muted small">{b.cta_href}</span></td><td>{b.is_active ? "فعال" : "غیرفعال"}</td>
              <td><div className="row-actions"><Link href={`?edit=${b.id}`}>ویرایش</Link><ActionButton action={deleteBanner} id={b.id} label="حذف" confirm="بنر حذف شود؟" /></div></td></tr>
          ))}{!rows.length && <tr><td colSpan={4} className="muted">بنری وجود ندارد؛ متن پیش‌فرض نمایش داده می‌شود.</td></tr>}</tbody>
        </table></div>
        <section className="admin-card">
          <h2>{cur ? "ویرایش بنر" : "بنر جدید"}</h2>
          <AdminForm action={saveBanner} key={cur?.id ?? "new"} resetOnSuccess={!cur} className="form-grid">
            <input type="hidden" name="id" value={cur?.id ?? ""} />
            <input type="hidden" name="placement" value="home_hero" />
            <AField name="title" label="عنوان" defaultValue={cur?.title} required />
            <AField name="subtitle" label="زیرعنوان" defaultValue={cur?.subtitle} textarea rows={3} />
            <AField name="cta_text" label="متن دکمه" defaultValue={cur?.cta_text} />
            <AField name="cta_href" label="لینک دکمه" defaultValue={cur?.cta_href} dir="ltr" hint="مسیر داخلی، مثل /products یا /category/vinegar" />
            <AField name="sort_order" label="ترتیب" defaultValue={cur?.sort_order ?? 0} dir="ltr" inputMode="numeric" />
            <ACheck name="is_active" label="فعال" defaultChecked={cur ? cur.is_active : 1} />
            <div className="row-actions"><Submit />{cur && <Link href="/admin/banners" className="btn btn-ghost">انصراف</Link>}</div>
          </AdminForm>
        </section>
      </div>
    </>
  );
}
