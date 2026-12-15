import { requireAdmin, ROLE_LABEL } from "@/lib/auth/admin";
import { AdminForm, AField, Submit } from "@/components/admin/AdminForm";
import { changeOwnPassword } from "../../actions";

export const metadata = { title: "حساب من" };

export default async function Profile() {
  const me = await requireAdmin("dashboard");
  return (
    <>
      <div className="admin-top"><h1>حساب من</h1></div>
      <section className="admin-card" style={{ maxWidth: 520 }}>
        <p>{me.name} · <span className="ltr">{me.email}</span> · {ROLE_LABEL[me.role]}</p>
        <h2>تغییر گذرواژه</h2>
        <AdminForm action={changeOwnPassword} resetOnSuccess className="form-grid">
          <AField name="current" label="گذرواژهٔ فعلی" type="password" dir="ltr" required />
          <AField name="next" label="گذرواژهٔ جدید" type="password" dir="ltr" hint="دست‌کم ۱۰ نویسه" required />
          <AField name="confirm" label="تکرار گذرواژهٔ جدید" type="password" dir="ltr" required />
          <div><Submit>تغییر گذرواژه</Submit></div>
        </AdminForm>
      </section>
    </>
  );
}
