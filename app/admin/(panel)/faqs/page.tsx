import Link from "next/link";
import { all, one } from "@/lib/db";
import { requireAdmin } from "@/lib/auth/admin";
import type { Faq } from "@/lib/types";
import { AdminForm, AField, ACheck, ActionButton, Submit } from "@/components/admin/AdminForm";
import { deleteFaq, saveFaq } from "../../actions";

export const metadata = { title: "پرسش‌های متداول" };

export default async function Faqs({ searchParams }: { searchParams: Promise<{ edit?: string }> }) {
  await requireAdmin("content");
  const { edit } = await searchParams;
  const rows = all<Faq>("SELECT * FROM faqs ORDER BY sort_order, id");
  const cur = edit ? one<Faq>("SELECT * FROM faqs WHERE id = ?", Number(edit)) : undefined;
  return (
    <>
      <div className="admin-top"><h1>پرسش‌های متداول</h1><Link href="/admin/pages/faq" className="btn btn-ghost btn-sm">ویرایش متن مقدمهٔ صفحه</Link></div>
      <div className="admin-grid">
        <div className="table-wrap"><table className="table">
          <thead><tr><th>پرسش</th><th>وضعیت</th><th></th></tr></thead>
          <tbody>{rows.map((f) => (
            <tr key={f.id}><td>{f.question}</td><td>{f.is_active ? "فعال" : "غیرفعال"}</td>
              <td><div className="row-actions"><Link href={`?edit=${f.id}`}>ویرایش</Link><ActionButton action={deleteFaq} id={f.id} label="حذف" confirm="حذف شود؟" /></div></td></tr>
          ))}</tbody>
        </table></div>
        <section className="admin-card">
          <h2>{cur ? "ویرایش پرسش" : "پرسش جدید"}</h2>
          <AdminForm action={saveFaq} key={cur?.id ?? "new"} resetOnSuccess={!cur} className="form-grid">
            <input type="hidden" name="id" value={cur?.id ?? ""} />
            <AField name="question" label="پرسش" defaultValue={cur?.question} required />
            <AField name="answer" label="پاسخ" defaultValue={cur?.answer} textarea rows={5} required />
            <AField name="sort_order" label="ترتیب" defaultValue={cur?.sort_order ?? 0} dir="ltr" inputMode="numeric" />
            <ACheck name="is_active" label="فعال" defaultChecked={cur ? cur.is_active : 1} />
            <div className="row-actions"><Submit />{cur && <Link href="/admin/faqs" className="btn btn-ghost">انصراف</Link>}</div>
          </AdminForm>
        </section>
      </div>
    </>
  );
}
