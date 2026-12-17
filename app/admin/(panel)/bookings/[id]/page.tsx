import Link from "next/link";
import { notFound } from "next/navigation";
import { all, one } from "@/lib/db";
import { requireAdmin } from "@/lib/auth/admin";
import { BOOKING_TRANSITIONS } from "@/lib/stays";
import { faDate, todayTehran } from "@/lib/dates";
import { BOOKING_STATUS_LABEL, formatDate, formatPrice, toFa } from "@/lib/format";
import type { Booking } from "@/lib/types";
import { AdminForm, AField, ACheck, Submit } from "@/components/admin/AdminForm";
import { AdminRange } from "@/components/stay/AdminRange";
import { moveBooking, updateBooking, updateBookingGuest } from "../../../stay-actions";

export const metadata = { title: "جزئیات رزرو" };

export default async function BookingDetail({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ created?: string }> }) {
  await requireAdmin("stays");
  const b = one<Booking>("SELECT * FROM bookings WHERE id = ?", Number((await params).id));
  if (!b) notFound();
  const { created } = await searchParams;
  const rooms = all<{ id: number; name: string; max_guests: number }>("SELECT id, name, max_guests FROM rooms ORDER BY sort_order, id");
  const next = BOOKING_TRANSITIONS[b.status];
  const due = b.total - b.paid_amount;
  return (
    <>
      <div className="admin-top">
        <h1>رزرو <span className="ltr">{b.code}</span></h1>
        <div className="row-actions"><span className="badge badge-leaf">{BOOKING_STATUS_LABEL[b.status]}</span>{b.cancel_requested === 1 && <span className="badge badge-rose">مهمان درخواست لغو داده</span>}</div>
      </div>
      {created && <div className="alert alert-success" style={{ marginBottom: "1rem" }}>رزرو ثبت شد.</div>}
      {b.cancel_requested === 1 && <div className="alert alert-warn" style={{ marginBottom: "1rem" }}>درخواست لغو مهمان{b.cancel_reason ? `: «${b.cancel_reason}»` : " (بدون توضیح)"}. پس از بررسی، وضعیت را «لغوشده» کنید و مبلغ بازپرداخت را ثبت کنید.</div>}
      <div className="admin-grid">
        <div>
          <section className="admin-card">
            <h2>خلاصه</h2>
            <dl className="spec-list">
              <dt>اتاق</dt><dd>{b.room_name}</dd>
              <dt>ورود</dt><dd>{faDate(b.check_in, "weekday")}</dd>
              <dt>خروج</dt><dd>{faDate(b.check_out, "weekday")}</dd>
              <dt>مدت</dt><dd>{toFa(b.nights)} شب، {toFa(b.adults)} بزرگسال{b.children ? `، ${toFa(b.children)} کودک` : ""}</dd>
              <dt>ثبت</dt><dd>{formatDate(b.created_at)}، {b.source === "admin" ? "دستی از پنل" : "آنلاین"}</dd>
              <dt>درگاه / پیگیری</dt><dd className="ltr">{b.payment_provider || "—"} / {b.payment_ref ?? "—"}</dd>
            </dl>
            <div style={{ maxWidth: 360, marginInlineStart: "auto" }}>
              <div className="sum-row"><span>اقامت</span><span>{formatPrice(b.nights_total)}</span></div>
              {b.extra_total > 0 && <div className="sum-row"><span>نفر اضافه</span><span>{formatPrice(b.extra_total)}</span></div>}
              {b.discount_amount > 0 && <div className="sum-row"><span>تخفیف ({b.discount_code ?? "—"})</span><span>−{formatPrice(b.discount_amount)}</span></div>}
              <div className="sum-row total"><span>جمع کل</span><span>{formatPrice(b.total)}</span></div>
              <div className="sum-row"><span>دریافت‌شده</span><span>{formatPrice(b.paid_amount)}</span></div>
              {b.refund_amount > 0 && <div className="sum-row"><span>بازپرداخت‌شده</span><span>{formatPrice(b.refund_amount)}</span></div>}
              {due > 0 && b.status !== "cancelled" && <div className="sum-row"><span>مانده</span><strong>{formatPrice(due)}</strong></div>}
            </div>
          </section>
          <section className="admin-card">
            <h2>تغییر اتاق، تاریخ یا تعداد مهمان</h2>
            <AdminForm action={moveBooking} className="form-grid cols-2" confirm="رزرو با این مشخصات جدید ذخیره شود؟">
              <input type="hidden" name="id" value={b.id} />
              <AField name="room_id" label="اتاق" defaultValue={b.room_id ?? ""} options={rooms.map((r) => ({ value: r.id, label: `${r.name} (تا ${toFa(r.max_guests)} نفر)` }))} className="span-2" />
              <AdminRange today={todayTehran()} label="تاریخ اقامت" checkIn={b.check_in} checkOut={b.check_out} />
              <AField name="adults" label="بزرگسال" defaultValue={b.adults} inputMode="numeric" dir="ltr" />
              <AField name="children" label="کودک" defaultValue={b.children} inputMode="numeric" dir="ltr" />
              <ACheck name="reprice" label="مبلغ با قیمت‌های فعلی دوباره محاسبه شود" />
              <ACheck name="force" label="بدون بررسی ظرفیت (حتی اگر پر یا بسته است)" />
              <div className="span-2"><Submit>ذخیرهٔ جابه‌جایی</Submit></div>
            </AdminForm>
          </section>
          <section className="admin-card">
            <h2>اطلاعات مهمان</h2>
            <AdminForm action={updateBookingGuest} className="form-grid cols-2">
              <input type="hidden" name="id" value={b.id} />
              <AField name="full_name" label="نام" defaultValue={b.full_name} required />
              <AField name="phone" label="موبایل" defaultValue={b.phone} dir="ltr" type="tel" required />
              <AField name="email" label="ایمیل" defaultValue={b.email} dir="ltr" type="email" />
              <AField name="national_id" label="کد ملی" defaultValue={b.national_id} dir="ltr" inputMode="numeric" />
              <AField name="arrival_time" label="ساعت رسیدن" defaultValue={b.arrival_time} />
              <AField name="note" label="درخواست مهمان" defaultValue={b.note} textarea rows={2} />
              <div className="span-2"><Submit>ذخیرهٔ اطلاعات مهمان</Submit></div>
            </AdminForm>
          </section>
        </div>
        <section className="admin-card">
          <h2>وضعیت و پرداخت</h2>
          <AdminForm action={updateBooking} className="form-grid">
            <input type="hidden" name="id" value={b.id} />
            <AField name="status" label="وضعیت" defaultValue={b.status} options={[{ value: b.status, label: `${BOOKING_STATUS_LABEL[b.status]} (فعلی)` }, ...next.map((s) => ({ value: s, label: BOOKING_STATUS_LABEL[s] }))]}
              hint="«قطعی» برای رزروی که پولش را خارج از سایت گرفته‌اید؛ «لغوشده» اتاق را آزاد می‌کند (بازپرداخت را جداگانه انجام دهید و مبلغش را پایین ثبت کنید)." />
            <AField name="paid_amount" label="مبلغ دریافت‌شده (تومان)" defaultValue={b.paid_amount} dir="ltr" inputMode="numeric" hint="پرداخت هنگام ورود را اینجا اضافه کنید." />
            <AField name="refund_amount" label="مبلغ بازپرداخت‌شده (تومان)" defaultValue={b.refund_amount} dir="ltr" inputMode="numeric" />
            <AField name="cancel_reason" label="دلیل لغو (به مهمان نشان داده می‌شود)" defaultValue={b.cancel_reason} textarea rows={2} />
            <AField name="admin_note" label="یادداشت داخلی" defaultValue={b.admin_note} textarea rows={3} />
            {b.cancel_requested === 1 && <ACheck name="clear_request" label="درخواست لغو بررسی شد (برچسبش برداشته شود)" />}
            <ACheck name="force" label="قطعی‌کردن بدون بررسی ظرفیت" />
            <Submit>به‌روزرسانی</Submit>
          </AdminForm>
          <p className="small muted" style={{ marginTop: "1rem" }}><Link href={`/booking/${b.code}?t=${b.access_token}`} target="_blank">صفحهٔ رزرو از دید مهمان</Link> — این لینک را می‌توانید برای مهمان بفرستید.</p>
        </section>
      </div>
    </>
  );
}
