import Link from "next/link";
import { all, one } from "@/lib/db";
import { requireAdmin } from "@/lib/auth/admin";
import { formatPrice } from "@/lib/format";
import type { ShippingMethod } from "@/lib/types";
import { AdminForm, AField, ACheck, ActionButton, Submit } from "@/components/admin/AdminForm";
import { deleteShipping, saveShipping } from "../../actions";

export const metadata = { title: "روش‌های ارسال" };

export default async function Shipping({ searchParams }: { searchParams: Promise<{ edit?: string }> }) {
  await requireAdmin("shipping");
  const { edit } = await searchParams;
  const rows = all<ShippingMethod>("SELECT * FROM shipping_methods ORDER BY sort_order, id");
  const cur = edit ? one<ShippingMethod>("SELECT * FROM shipping_methods WHERE id = ?", Number(edit)) : undefined;
  return (
    <>
      <div className="admin-top"><h1>روش‌های ارسال</h1></div>
      <div className="admin-grid">
        <div className="table-wrap"><table className="table">
          <thead><tr><th>نام</th><th>هزینه</th><th>ارسال رایگان از</th><th>وضعیت</th><th></th></tr></thead>
          <tbody>{rows.map((m) => (
            <tr key={m.id}><td>{m.name}</td><td className="num">{m.cost ? formatPrice(m.cost) : "رایگان"}</td><td className="num">{m.free_over != null ? formatPrice(m.free_over) : "—"}</td>
              <td>{m.is_active ? "فعال" : "غیرفعال"}</td>
              <td><div className="row-actions"><Link href={`?edit=${m.id}`}>ویرایش</Link><ActionButton action={deleteShipping} id={m.id} label="حذف" confirm={`روش ارسال «${m.name}» حذف شود؟`} /></div></td></tr>
          ))}{!rows.length && <tr><td colSpan={5} className="muted">روشی تعریف نشده است.</td></tr>}</tbody>
        </table></div>
        <section className="admin-card">
          <h2>{cur ? "ویرایش روش ارسال" : "روش جدید"}</h2>
          <AdminForm action={saveShipping} key={cur?.id ?? "new"} resetOnSuccess={!cur} className="form-grid">
            <input type="hidden" name="id" value={cur?.id ?? ""} />
            <AField name="name" label="نام" defaultValue={cur?.name} required />
            <AField name="description" label="توضیح (زمان تقریبی، محدودهٔ ارسال…)" defaultValue={cur?.description} textarea rows={2} />
            <AField name="cost" label="هزینه (تومان)" defaultValue={cur?.cost ?? 0} dir="ltr" inputMode="numeric" required />
            <AField name="free_over" label="رایگان برای سفارش بالای (اختیاری)" defaultValue={cur?.free_over ?? ""} dir="ltr" inputMode="numeric" />
            <AField name="sort_order" label="ترتیب" defaultValue={cur?.sort_order ?? 0} dir="ltr" inputMode="numeric" />
            <ACheck name="is_active" label="فعال" defaultChecked={cur ? cur.is_active : 1} />
            <div className="row-actions"><Submit />{cur && <Link href="/admin/shipping" className="btn btn-ghost">انصراف</Link>}</div>
          </AdminForm>
        </section>
      </div>
    </>
  );
}
