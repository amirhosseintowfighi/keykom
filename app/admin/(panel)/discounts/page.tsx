import Link from "next/link";
import { all, one } from "@/lib/db";
import { requireAdmin } from "@/lib/auth/admin";
import { formatDay, formatNumber, formatPrice } from "@/lib/format";
import type { Discount } from "@/lib/types";
import { AdminForm, AField, ACheck, ActionButton, Submit } from "@/components/admin/AdminForm";
import { deleteDiscount, saveDiscount } from "../../actions";

export const metadata = { title: "کدهای تخفیف" };
const iso = (t: number | null) => (t ? new Date(t + 3.5 * 3600_000).toISOString().slice(0, 10) : "");

export default async function Discounts({ searchParams }: { searchParams: Promise<{ edit?: string }> }) {
  await requireAdmin("discounts");
  const { edit } = await searchParams;
  const rows = all<Discount>("SELECT * FROM discounts ORDER BY id DESC");
  const cur = edit ? one<Discount>("SELECT * FROM discounts WHERE id = ?", Number(edit)) : undefined;
  return (
    <>
      <div className="admin-top"><h1>کدهای تخفیف</h1></div>
      <div className="admin-grid">
        <div className="table-wrap"><table className="table">
          <thead><tr><th>کد</th><th>مقدار</th><th>استفاده</th><th>بازه</th><th>وضعیت</th><th></th></tr></thead>
          <tbody>{rows.map((d) => (
            <tr key={d.id}><td className="ltr">{d.code}</td><td>{d.kind === "percent" ? `${formatNumber(d.value)}٪` : formatPrice(d.value)}</td>
              <td className="num">{formatNumber(d.used_count)}{d.max_uses ? ` از ${formatNumber(d.max_uses)}` : ""}</td>
              <td className="small">{d.starts_at ? formatDay(d.starts_at) : "—"} تا {d.ends_at ? formatDay(d.ends_at) : "—"}</td>
              <td>{d.is_active ? "فعال" : "غیرفعال"}</td>
              <td><div className="row-actions"><Link href={`?edit=${d.id}`}>ویرایش</Link><ActionButton action={deleteDiscount} id={d.id} label="حذف" confirm={`کد تخفیف «${d.code}» حذف شود؟`} /></div></td></tr>
          ))}{!rows.length && <tr><td colSpan={6} className="muted">کدی تعریف نشده است.</td></tr>}</tbody>
        </table></div>
        <section className="admin-card">
          <h2>{cur ? "ویرایش کد" : "کد جدید"}</h2>
          <AdminForm action={saveDiscount} key={cur?.id ?? "new"} resetOnSuccess={!cur} className="form-grid">
            <input type="hidden" name="id" value={cur?.id ?? ""} />
            <AField name="code" label="کد" defaultValue={cur?.code} dir="ltr" required />
            <AField name="kind" label="نوع" defaultValue={cur?.kind ?? "percent"} options={[{ value: "percent", label: "درصدی" }, { value: "fixed", label: "مبلغ ثابت (تومان)" }]} />
            <AField name="value" label="مقدار" defaultValue={cur?.value} dir="ltr" inputMode="numeric" required />
            <AField name="min_subtotal" label="حداقل مبلغ سبد (تومان)" defaultValue={cur?.min_subtotal ?? 0} dir="ltr" inputMode="numeric" />
            <AField name="max_uses" label="سقف دفعات استفاده (خالی = نامحدود)" defaultValue={cur?.max_uses ?? ""} dir="ltr" inputMode="numeric" />
            <AField name="starts_at" label="تاریخ شروع" type="date" defaultValue={iso(cur?.starts_at ?? null)} />
            <AField name="ends_at" label="تاریخ پایان" type="date" defaultValue={iso(cur?.ends_at ?? null)} />
            <ACheck name="is_active" label="فعال" defaultChecked={cur ? cur.is_active : 1} />
            <div className="row-actions"><Submit />{cur && <Link href="/admin/discounts" className="btn btn-ghost">انصراف</Link>}</div>
          </AdminForm>
        </section>
      </div>
    </>
  );
}
