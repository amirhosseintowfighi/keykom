import { all } from "@/lib/db";
import { requireAdmin } from "@/lib/auth/admin";
import { todayTehran } from "@/lib/dates";
import { toFa } from "@/lib/format";
import { AdminForm, AField, ACheck, Submit } from "@/components/admin/AdminForm";
import { AdminRange } from "@/components/stay/AdminRange";
import { createAdminBooking } from "../../../stay-actions";

export const metadata = { title: "ثبت رزرو دستی" };

export default async function NewBooking({ searchParams }: { searchParams: Promise<{ room?: string; in?: string }> }) {
  await requireAdmin("stays");
  const sp = await searchParams;
  const rooms = all<{ id: number; name: string; max_guests: number }>("SELECT id, name, max_guests FROM rooms ORDER BY sort_order, id");
  return (
    <>
      <div className="admin-top"><h1>ثبت رزرو دستی</h1></div>
      <p className="muted small">برای رزروهای تلفنی یا حضوری. مبلغ از قیمت‌های اتاق محاسبه می‌شود مگر مبلغ دلخواه وارد کنید.</p>
      <AdminForm action={createAdminBooking} className="admin-card form-grid cols-2">
        <AField name="room_id" label="اتاق" defaultValue={sp.room ?? rooms[0]?.id ?? ""} options={rooms.map((r) => ({ value: r.id, label: `${r.name} (تا ${toFa(r.max_guests)} نفر)` }))} className="span-2" required />
        <AdminRange today={todayTehran()} label="تاریخ اقامت" checkIn={sp.in ?? ""} />
        <AField name="adults" label="بزرگسال" defaultValue={2} inputMode="numeric" dir="ltr" />
        <AField name="children" label="کودک" defaultValue={0} inputMode="numeric" dir="ltr" />
        <AField name="full_name" label="نام مهمان" required />
        <AField name="phone" label="موبایل" dir="ltr" type="tel" required />
        <AField name="email" label="ایمیل (اختیاری)" dir="ltr" type="email" />
        <AField name="national_id" label="کد ملی (اختیاری)" dir="ltr" inputMode="numeric" />
        <AField name="arrival_time" label="ساعت رسیدن" />
        <AField name="note" label="درخواست مهمان" />
        <AField name="custom_total" label="مبلغ دلخواه کل (اختیاری، تومان)" dir="ltr" inputMode="numeric" hint="خالی = محاسبهٔ خودکار" />
        <AField name="paid_amount" label="مبلغ دریافت‌شده (تومان)" defaultValue={0} dir="ltr" inputMode="numeric" />
        <AField name="status" label="وضعیت" defaultValue="confirmed" options={[{ value: "confirmed", label: "قطعی" }, { value: "pending_payment", label: "نگه‌داشته، در انتظار پرداخت" }]} />
        <AField name="admin_note" label="یادداشت داخلی" />
        <ACheck name="force" label="ثبت بدون بررسی ظرفیت (حتی اگر پر یا بسته است)" />
        <div className="span-2"><Submit>ثبت رزرو</Submit></div>
      </AdminForm>
    </>
  );
}
