import Link from "next/link";
import { all, one } from "@/lib/db";
import { requireAdmin } from "@/lib/auth/admin";
import { addDays, faDate, todayTehran } from "@/lib/dates";
import { formatPrice, toFa } from "@/lib/format";
import type { RoomRate } from "@/lib/types";
import { AdminForm, AField, ACheck, ActionButton, Submit } from "@/components/admin/AdminForm";
import { AdminRange } from "@/components/stay/AdminRange";
import { deleteBlock, deleteRate, saveBlock, saveRate } from "../../../stay-actions";

export const metadata = { title: "قیمت فصلی و روزهای بسته" };

export default async function Pricing({ searchParams }: { searchParams: Promise<{ edit?: string; past?: string }> }) {
  await requireAdmin("stays");
  const { edit, past } = await searchParams;
  const today = todayTehran();
  const rooms = all<{ id: number; name: string }>("SELECT id, name FROM rooms ORDER BY sort_order, id");
  const roomOpts = [{ value: "", label: "همهٔ اتاق‌ها" }, ...rooms.map((r) => ({ value: r.id, label: r.name }))];
  const rates = all<RoomRate & { room_name: string | null }>(`SELECT x.*, r.name AS room_name FROM room_rates x LEFT JOIN rooms r ON r.id = x.room_id
    ${past ? "" : "WHERE x.ends_on >= ?"} ORDER BY x.starts_on`, ...(past ? [] : [today]));
  const blocks = all<{ id: number; room_name: string | null; starts_on: string; ends_on: string; reason: string }>(`SELECT b.*, r.name AS room_name FROM room_blocks b
    LEFT JOIN rooms r ON r.id = b.room_id ${past ? "" : "WHERE b.ends_on >= ?"} ORDER BY b.starts_on`, ...(past ? [] : [today]));
  const cur = edit ? one<RoomRate>("SELECT * FROM room_rates WHERE id = ?", Number(edit)) : undefined;

  return (
    <>
      <div className="admin-top">
        <h1>قیمت فصلی و روزهای بسته</h1>
        <div className="row-actions"><Link href={past ? "?" : "?past=1"} className="btn btn-ghost btn-sm">{past ? "فقط موارد پیش رو" : "نمایش موارد گذشته"}</Link><Link href="/admin/rooms" className="btn btn-ghost btn-sm">اتاق‌ها</Link></div>
      </div>
      <div className="admin-grid">
        <div>
          <section className="admin-card">
            <h2>قیمت‌های فصلی و مناسبتی</h2>
            <p className="small muted">برای نوروز، تعطیلات یا فصل کم‌مسافر. اگر چند قانون روی یک شب باشد، قانونی که دیرتر ساخته شده اعمال می‌شود.</p>
            <div className="table-wrap"><table className="table">
              <thead><tr><th>عنوان</th><th>اتاق</th><th>بازه</th><th>قیمت</th><th>حداقل شب</th><th></th></tr></thead>
              <tbody>{rates.map((r) => (
                <tr key={r.id}>
                  <td>{r.label || "—"} {!r.is_active && <span className="badge">غیرفعال</span>}</td><td>{r.room_name ?? "همه"}</td>
                  <td>{faDate(r.starts_on, "short")} تا {faDate(r.ends_on, "short")}</td>
                  <td className="num">{r.kind === "fixed" ? formatPrice(r.value) : `${r.value > 0 ? "+" : ""}${toFa(r.value)}٪`}</td>
                  <td className="num">{r.min_nights ? toFa(r.min_nights) : "—"}</td>
                  <td><div className="row-actions"><Link href={`?edit=${r.id}`}>ویرایش</Link><ActionButton action={deleteRate} id={r.id} label="حذف" confirm={`قیمت‌گذاری «${r.label || "بدون عنوان"}» حذف شود؟`} /></div></td>
                </tr>
              ))}{!rates.length && <tr><td colSpan={6} className="muted">قیمت فصلی تعریف نشده است.</td></tr>}</tbody>
            </table></div>
          </section>
          <section className="admin-card">
            <h2>روزهای بسته</h2>
            <p className="small muted">در این شب‌ها رزرو آنلاین ممکن نیست؛ برای تعمیرات، رزرو تلفنی خارج از سایت یا تعطیلی کل اقامتگاه.</p>
            <div className="table-wrap"><table className="table">
              <thead><tr><th>اتاق</th><th>شب‌ها</th><th>دلیل</th><th></th></tr></thead>
              <tbody>{blocks.map((b) => (
                <tr key={b.id}><td>{b.room_name ?? <strong>کل اقامتگاه</strong>}</td><td>{faDate(b.starts_on, "short")} تا {faDate(b.ends_on, "short")}</td><td>{b.reason || "—"}</td>
                  <td><ActionButton action={deleteBlock} id={b.id} label="بازکردن" confirm="این روزها دوباره قابل رزرو شوند؟" /></td></tr>
              ))}{!blocks.length && <tr><td colSpan={4} className="muted">روز بسته‌ای ثبت نشده است.</td></tr>}</tbody>
            </table></div>
          </section>
        </div>
        <div>
          <section className="admin-card">
            <h2>{cur ? "ویرایش قیمت‌گذاری" : "قیمت‌گذاری جدید"}</h2>
            <AdminForm action={saveRate} key={cur?.id ?? "new"} resetOnSuccess={!cur} className="form-grid">
              <input type="hidden" name="id" value={cur?.id ?? ""} />
              <AField name="label" label="عنوان (مثلاً نوروز)" defaultValue={cur?.label} />
              <AField name="room_id" label="اتاق" defaultValue={cur?.room_id ?? ""} options={roomOpts} />
              <AdminRange today={today} label="شب‌های مشمول" checkIn={cur?.starts_on} checkOut={cur ? addDays(cur.ends_on, 1) : ""} />
              <AField name="kind" label="نوع" defaultValue={cur?.kind ?? "fixed"} options={[{ value: "fixed", label: "قیمت ثابت هر شب (تومان)" }, { value: "percent", label: "درصد تغییر نسبت به قیمت عادی" }]} />
              <AField name="value" label="مقدار" defaultValue={cur?.value ?? ""} dir="ltr" inputMode="numeric" hint="برای درصد: ۲۰ یعنی ۲۰٪ گران‌تر، ۱۵- یعنی ۱۵٪ ارزان‌تر" required />
              <AField name="min_nights" label="حداقل شب در این بازه (اختیاری)" defaultValue={cur?.min_nights ?? ""} dir="ltr" inputMode="numeric" />
              <ACheck name="is_active" label="فعال" defaultChecked={cur ? cur.is_active : 1} />
              <div className="row-actions"><Submit />{cur && <Link href="/admin/rooms/pricing" className="btn btn-ghost">انصراف</Link>}</div>
            </AdminForm>
          </section>
          <section className="admin-card">
            <h2>بستن روزها</h2>
            <AdminForm action={saveBlock} resetOnSuccess className="form-grid">
              <AField name="room_id" label="اتاق" defaultValue="" options={[{ value: "", label: "کل اقامتگاه (همهٔ اتاق‌ها)" }, ...rooms.map((r) => ({ value: r.id, label: r.name }))]} />
              <AdminRange today={today} label="شب‌های بسته" />
              <AField name="reason" label="دلیل (فقط برای شما)" />
              <Submit>بستن این شب‌ها</Submit>
            </AdminForm>
          </section>
        </div>
      </div>
    </>
  );
}
