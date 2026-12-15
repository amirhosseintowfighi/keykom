import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/auth/admin";
import { getPage, PAGE_PATHS } from "@/lib/pages";
import { AdminForm, AField, ACheck, Submit } from "@/components/admin/AdminForm";
import { savePage } from "../../../actions";

export const metadata = { title: "ویرایش صفحه" };

export default async function EditPage({ params }: { params: Promise<{ slug: string }> }) {
  await requireAdmin("content");
  const { slug } = await params;
  if (!PAGE_PATHS[slug]) notFound();
  const p = getPage(slug);
  return (
    <>
      <div className="admin-top"><h1>ویرایش: {p?.title ?? slug}</h1><a href={PAGE_PATHS[slug]} target="_blank" className="btn btn-ghost btn-sm">مشاهده</a></div>
      <AdminForm action={savePage} className="admin-card form-grid" key={p?.updated_at}>
        <input type="hidden" name="slug" value={slug} />
        <AField name="title" label="عنوان" defaultValue={p?.title} required />
        <AField name="body" label="متن" defaultValue={p?.body} textarea rows={18} hint="## تیتر، ### زیرتیتر، - فهرست، **پررنگ**؛ پاراگراف‌ها را با یک خط خالی جدا کنید. HTML پذیرفته نمی‌شود." />
        <AField name="seo_title" label="عنوان سئو" defaultValue={p?.seo_title} />
        <AField name="seo_description" label="توضیح متا" defaultValue={p?.seo_description} textarea rows={2} />
        <ACheck name="is_sample" label="متن پیش‌نویس/نمونه است (برچسب می‌خورد و ایندکس نمی‌شود)" defaultChecked={p?.is_sample} />
        <div><Submit /></div>
      </AdminForm>
    </>
  );
}
