import { requireAdmin } from "@/lib/auth/admin";
import { getSettings, SETTING_FIELDS } from "@/lib/settings";
import { paymentProvider } from "@/lib/payments";
import { AdminForm, AField, ACheck, Submit } from "@/components/admin/AdminForm";
import { saveSettings } from "../../actions";

export const metadata = { title: "تنظیمات فروشگاه" };

export default async function SettingsPage() {
  await requireAdmin("settings");
  const s = getSettings();
  const provider = paymentProvider();
  return (
    <>
      <div className="admin-top"><h1>تنظیمات فروشگاه</h1></div>
      <div className="admin-grid">
        <AdminForm action={saveSettings} className="admin-card form-grid">
          {SETTING_FIELDS.map((f) => f.type === "bool"
            ? <ACheck key={f.key} name={f.key} label={f.label} defaultChecked={s[f.key] === "1"} />
            : <AField key={f.key} name={f.key} label={f.label} defaultValue={s[f.key]} textarea={f.type === "textarea"} dir={["email", "instagram", "telegram", "enamad_url", "phone", "whatsapp"].includes(f.key) ? "ltr" : undefined} />)}
          <div><Submit /></div>
        </AdminForm>
        <section className="admin-card small">
          <h2>درگاه پرداخت و کلیدها</h2>
          <p>درگاه فعلی: <strong>{provider ? provider.label : "پیکربندی نشده"}</strong></p>
          <p className="muted">کلیدهای درگاه، آدرس سایت و سایر اطلاعات حساس از طریق متغیرهای محیطی سرور (فایل <span className="ltr">.env</span>) تنظیم می‌شوند و عمداً از این فرم قابل تغییر نیستند.</p>
        </section>
      </div>
    </>
  );
}
