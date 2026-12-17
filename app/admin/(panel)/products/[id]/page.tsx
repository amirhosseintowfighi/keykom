import Link from "next/link";
import { notFound } from "next/navigation";
import { all, one } from "@/lib/db";
import { requireAdmin } from "@/lib/auth/admin";
import { parseFaqs } from "@/lib/catalog";
import { mediaUrl } from "@/lib/uploads";
import type { Category, Product, ProductImage } from "@/lib/types";
import { AdminForm, AField, ACheck, ActionButton, Submit } from "@/components/admin/AdminForm";
import { FaqEditor } from "@/components/admin/FaqEditor";
import { deleteProduct, saveProduct } from "../../../actions";

export const metadata = { title: "ویرایش محصول" };

export default async function EditProduct({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ saved?: string }> }) {
  await requireAdmin("products");
  const { id } = await params;
  const { saved } = await searchParams;
  const isNew = id === "new";
  const p = isNew ? undefined : one<Product>("SELECT * FROM products WHERE id = ?", Number(id));
  if (!isNew && !p) notFound();
  const cats = all<Category>("SELECT * FROM categories ORDER BY sort_order, id");
  const imgs = p ? all<ProductImage>("SELECT * FROM product_images WHERE product_id = ? ORDER BY sort_order, id", p.id) : [];

  return (
    <>
      <div className="admin-top">
        <h1>{isNew ? "محصول جدید" : p!.name}</h1>
        <div className="row-actions">
          {p && p.is_active === 1 && <Link href={`/product/${p.slug}`} className="btn btn-ghost btn-sm" target="_blank">مشاهده در سایت</Link>}
          {p && <ActionButton action={deleteProduct} id={p.id} label="حذف محصول" variant="btn-danger btn-sm" confirm={`محصول «${p.name}» برای همیشه حذف شود؟`} />}
        </div>
      </div>
      {saved && <div className="alert alert-success" style={{ marginBottom: "1rem" }}>محصول ساخته شد.</div>}
      <AdminForm action={saveProduct} key={p?.id ?? "new"}>
        <input type="hidden" name="id" value={p?.id ?? ""} />
        <div className="admin-grid">
          <div>
            <section className="admin-card form-grid cols-2">
              <h2 className="span-2">اطلاعات اصلی</h2>
              <AField name="name" label="نام محصول" defaultValue={p?.name} required />
              <AField name="slug" label="نامک (URL)" defaultValue={p?.slug} dir="ltr" hint="مثال: apple-vinegar — فقط حروف، عدد و خط تیره" required />
              <AField name="category_id" label="دسته" defaultValue={p?.category_id ?? ""} options={[{ value: "", label: "بدون دسته" }, ...cats.map((c) => ({ value: c.id, label: c.name }))]} />
              <AField name="weight_label" label="وزن / اندازه" defaultValue={p?.weight_label} placeholder="مثلاً ۱ لیتر یا ۵۰۰ گرم" />
              <AField name="short_description" label="توضیح کوتاه" defaultValue={p?.short_description} textarea rows={2} className="span-2" />
              <AField name="description" label="توضیحات کامل" defaultValue={p?.description} textarea rows={8} className="span-2" hint="## تیتر، - فهرست، **پررنگ** و خط خالی برای پاراگراف" />
              <AField name="ingredients" label="مواد تشکیل‌دهنده" defaultValue={p?.ingredients} textarea rows={3} />
              <AField name="storage" label="روش نگهداری" defaultValue={p?.storage} textarea rows={3} />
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
              <AField name="images" label="افزودن تصویر" type="file" multiple accept="image/jpeg,image/png,image/webp,image/avif" hint="JPG، PNG، WebP یا AVIF، هر فایل حداکثر ۵ مگابایت؛ تصاویر به‌طور خودکار بهینه و به WebP تبدیل می‌شوند." />
              <p className="small muted">برای انتخاب چند فایل، کلید Ctrl/Cmd را نگه دارید.</p>
            </section>
            <section className="admin-card">
              <h2>پرسش‌های متداول این محصول</h2>
              <FaqEditor initial={p ? parseFaqs(p.faqs) : []} />
            </section>
          </div>
          <div>
            <section className="admin-card form-grid">
              <h2>قیمت و موجودی</h2>
              <AField name="price" label="قیمت (تومان)" defaultValue={p?.price ?? ""} inputMode="numeric" dir="ltr" hint="خالی = «قیمت به‌زودی» و غیرقابل خرید" />
              <AField name="compare_at_price" label="قیمت قبل از تخفیف (اختیاری)" defaultValue={p?.compare_at_price ?? ""} inputMode="numeric" dir="ltr" />
              <AField name="stock" label="موجودی" defaultValue={p?.stock ?? 0} inputMode="numeric" dir="ltr" required />
              <ACheck name="is_active" label="منتشر شود" defaultChecked={p ? p.is_active : 1} />
              <ACheck name="is_featured" label="در محصولات منتخب صفحهٔ اصلی" defaultChecked={p?.is_featured} />
              <ACheck name="is_sample" label="دادهٔ نمونه/آزمایشی است (در سایت برچسب می‌خورد و ایندکس نمی‌شود)" defaultChecked={p ? p.is_sample : 0} />
            </section>
            <section className="admin-card form-grid">
              <h2>سئو</h2>
              <AField name="seo_title" label="عنوان سئو" defaultValue={p?.seo_title} hint="حداکثر ۷۰ نویسه؛ خالی = نام محصول" />
              <AField name="seo_description" label="توضیح متا" defaultValue={p?.seo_description} textarea rows={3} hint="حداکثر ۱۷۰ نویسه" />
            </section>
            <div style={{ marginTop: "1.25rem" }}><Submit variant="btn-block">ذخیرهٔ محصول</Submit></div>
          </div>
        </div>
      </AdminForm>
    </>
  );
}
