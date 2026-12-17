import Link from "next/link";
import { all, one } from "@/lib/db";
import { requireAdmin } from "@/lib/auth/admin";
import type { Testimonial } from "@/lib/types";
import { AdminForm, AField, ACheck, ActionButton, Submit } from "@/components/admin/AdminForm";
import { deleteTestimonial, saveTestimonial } from "../../actions";

export const metadata = { title: "نظرات مشتریان" };

export default async function Testimonials({ searchParams }: { searchParams: Promise<{ edit?: string }> }) {
  await requireAdmin("content");
  const { edit } = await searchParams;
  const rows = all<Testimonial>("SELECT * FROM testimonials ORDER BY sort_order, id");
  const cur = edit ? one<Testimonial>("SELECT * FROM testimonials WHERE id = ?", Number(edit)) : undefined;
  return (
    <>
      <div className="admin-top"><h1>نظرات مشتریان</h1></div>
      <div className="alert alert-info" style={{ marginBottom: "1rem" }}>فقط نظرات واقعی و با رضایت مشتری منتشر کنید. موارد نمونه در سایت با برچسب «متن نمونه» نمایش داده می‌شوند.</div>
      <div className="admin-grid">
        <div className="table-wrap"><table className="table">
          <thead><tr><th>نام</th><th>متن</th><th>وضعیت</th><th></th></tr></thead>
          <tbody>{rows.map((t) => (
            <tr key={t.id}><td>{t.name} {t.is_sample === 1 && <span className="badge badge-sample">نمونه</span>}</td><td className="small">{t.body.slice(0, 80)}</td><td>{t.is_active ? "فعال" : "غیرفعال"}</td>
              <td><div className="row-actions"><Link href={`?edit=${t.id}`}>ویرایش</Link><ActionButton action={deleteTestimonial} id={t.id} label="حذف" confirm={`نظر «${t.name}» حذف شود؟`} /></div></td></tr>
          ))}</tbody>
        </table></div>
        <section className="admin-card">
          <h2>{cur ? "ویرایش نظر" : "نظر جدید"}</h2>
          <AdminForm action={saveTestimonial} key={cur?.id ?? "new"} resetOnSuccess={!cur} className="form-grid">
            <input type="hidden" name="id" value={cur?.id ?? ""} />
            <AField name="name" label="نام مشتری" defaultValue={cur?.name} required />
            <AField name="city" label="شهر" defaultValue={cur?.city} />
            <AField name="body" label="متن نظر" defaultValue={cur?.body} textarea required />
            <AField name="sort_order" label="ترتیب" defaultValue={cur?.sort_order ?? 0} dir="ltr" inputMode="numeric" />
            <ACheck name="is_active" label="نمایش در سایت" defaultChecked={cur ? cur.is_active : 1} />
            <ACheck name="is_sample" label="این متن نمونه است (واقعی نیست)" defaultChecked={cur?.is_sample} />
            <div className="row-actions"><Submit />{cur && <Link href="/admin/testimonials" className="btn btn-ghost">انصراف</Link>}</div>
          </AdminForm>
        </section>
      </div>
    </>
  );
}
