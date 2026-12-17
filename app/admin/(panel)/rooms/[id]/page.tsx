import Link from "next/link";
import { notFound } from "next/navigation";
import { all, one } from "@/lib/db";
import { requireAdmin } from "@/lib/auth/admin";
import { mediaUrl } from "@/lib/uploads";
import type { Room, RoomImage } from "@/lib/types";
import { AdminForm, AField, ACheck, ActionButton, Submit } from "@/components/admin/AdminForm";
import { deleteRoom, saveRoom } from "../../../stay-actions";

export const metadata = { title: "ویرایش اتاق" };

export default async function EditRoom({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ saved?: string }> }) {
  await requireAdmin("stays");
  const { id } = await params;
  const { saved } = await searchParams;
  const isNew = id === "new";
  const r = isNew ? undefined : one<Room>("SELECT * FROM rooms WHERE id = ?", Number(id));
  if (!isNew && !r) notFound();
  const imgs = r ? all<RoomImage>("SELECT * FROM room_images WHERE room_id = ? ORDER BY sort_order, id", r.id) : [];
  return (
    <>
      <div className="admin-top">
        <h1>{isNew ? "اتاق جدید" : r!.name}</h1>
        <div className="row-actions">
          {r && r.is_active === 1 && <Link href={`/stay/${r.slug}`} className="btn btn-ghost btn-sm" target="_blank">مشاهده در سایت</Link>}
          {r && <ActionButton action={deleteRoom} id={r.id} label="حذف اتاق" variant="btn-danger btn-sm" confirm={`اتاق «${r.name}» برای همیشه حذف شود؟ سابقهٔ رزروهای گذشته حفظ می‌شود.`} />}
        </div>
      </div>
      {saved && <div className="alert alert-success" style={{ marginBottom: "1rem" }}>اتاق ساخته شد.</div>}
      <AdminForm action={saveRoom} key={r?.id ?? "new"}>
        <input type="hidden" name="id" value={r?.id ?? ""} />
        <div className="admin-grid">
          <div>
            <section className="admin-card form-grid cols-2">
              <h2 className="span-2">اطلاعات اتاق</h2>
              <AField name="name" label="نام اتاق" defaultValue={r?.name} required />
              <AField name="slug" label="نامک (URL)" defaultValue={r?.slug} dir="ltr" hint="مثال: garden-room" required />
              <AField name="summary" label="توضیح کوتاه" defaultValue={r?.summary} textarea rows={2} className="span-2" />
              <AField name="description" label="توضیحات کامل" defaultValue={r?.description} textarea rows={7} className="span-2" hint="## تیتر، - فهرست، **پررنگ** و خط خالی برای پاراگراف" />
              <AField name="amenities" label="امکانات (هر خط یک مورد)" defaultValue={r?.amenities} textarea rows={5} placeholder={"سرویس بهداشتی اختصاصی\nآشپزخانهٔ کوچک\nپارکینگ"} />
              <div className="form-grid">
                <AField name="beds" label="تخت‌ها" defaultValue={r?.beds} placeholder="یک تخت دونفره و یک تخت یک‌نفره" />
                <AField name="size_label" label="متراژ" defaultValue={r?.size_label} placeholder="۳۵ متر" />
              </div>
            </section>
            <section className="admin-card">
              <h2>تصاویر</h2>
              {imgs.length > 0 && (
                <div className="img-edit" style={{ marginBottom: "1rem" }}>
                  {imgs.map((im) => (
                    <figure key={im.id}>
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={mediaUrl(im.file, 600)} alt={im.alt} width={600} height={600} loading="lazy" />
                      <figcaption>
                        <label className="small">متن جایگزین<input name={`alt_${im.id}`} className="input" defaultValue={im.alt} /></label>
                        <label className="small">ترتیب<input name={`order_${im.id}`} className="input" defaultValue={im.sort_order} inputMode="numeric" dir="ltr" /></label>
                        <label className="check small"><input type="checkbox" name="remove_image" value={im.id} /> حذف تصویر</label>
                      </figcaption>
                    </figure>
                  ))}
                </div>
              )}
              <AField name="images" label="افزودن تصویر" type="file" multiple accept="image/jpeg,image/png,image/webp,image/avif" hint="JPG، PNG، WebP یا AVIF، هر فایل حداکثر ۵ مگابایت." />
            </section>
          </div>
          <div>
            <section className="admin-card form-grid">
              <h2>قیمت و ظرفیت</h2>
              <AField name="price_weekday" label="قیمت هر شب، روزهای عادی (تومان)" defaultValue={r?.price_weekday ?? ""} inputMode="numeric" dir="ltr" hint="خالی = رزرو آنلاین بسته" />
              <AField name="price_weekend" label="قیمت شب‌های پنجشنبه و جمعه (اختیاری)" defaultValue={r?.price_weekend ?? ""} inputMode="numeric" dir="ltr" hint="خالی = همان قیمت عادی" />
              <AField name="base_guests" label="ظرفیت پایه (نفر)" defaultValue={r?.base_guests ?? 2} inputMode="numeric" dir="ltr" required />
              <AField name="max_guests" label="حداکثر ظرفیت (نفر)" defaultValue={r?.max_guests ?? 2} inputMode="numeric" dir="ltr" required />
              <AField name="extra_guest_price" label="هزینهٔ هر نفر اضافه، هر شب (تومان)" defaultValue={r?.extra_guest_price ?? 0} inputMode="numeric" dir="ltr" />
              <AField name="min_nights" label="حداقل شب" defaultValue={r?.min_nights ?? 1} inputMode="numeric" dir="ltr" />
              <AField name="max_nights" label="حداکثر شب" defaultValue={r?.max_nights ?? 14} inputMode="numeric" dir="ltr" />
              <AField name="units" label="تعداد واحد مشابه" defaultValue={r?.units ?? 1} inputMode="numeric" dir="ltr" hint="اگر چند اتاق کاملاً یکسان دارید، یک‌جا تعریف کنید." />
              <AField name="sort_order" label="ترتیب نمایش" defaultValue={r?.sort_order ?? 0} inputMode="numeric" dir="ltr" />
              <ACheck name="is_active" label="منتشر شود" defaultChecked={r ? r.is_active : 1} />
              <ACheck name="is_sample" label="دادهٔ نمونه/آزمایشی است" defaultChecked={r ? r.is_sample : 0} />
            </section>
            <section className="admin-card form-grid">
              <h2>سئو</h2>
              <AField name="seo_title" label="عنوان سئو" defaultValue={r?.seo_title} />
              <AField name="seo_description" label="توضیح متا" defaultValue={r?.seo_description} textarea rows={3} />
            </section>
            <div style={{ marginTop: "1.25rem" }}><Submit variant="btn-block">ذخیرهٔ اتاق</Submit></div>
          </div>
        </div>
      </AdminForm>
    </>
  );
}
