import Link from "next/link";
import { all, one } from "@/lib/db";
import { requireAdmin, ROLE_LABEL } from "@/lib/auth/admin";
import { formatDate } from "@/lib/format";
import type { AdminUser } from "@/lib/types";
import { AdminForm, AField, ACheck, ActionButton, Submit } from "@/components/admin/AdminForm";
import { deleteAdminUser, saveAdminUser } from "../../actions";

export const metadata = { title: "کاربران پنل" };

export default async function Users({ searchParams }: { searchParams: Promise<{ edit?: string }> }) {
  await requireAdmin("users");
  const { edit } = await searchParams;
  const rows = all<AdminUser>("SELECT id, name, email, role, is_active, last_login_at, created_at FROM admin_users ORDER BY id");
  const cur = edit ? one<AdminUser>("SELECT id, name, email, role, is_active, last_login_at, created_at FROM admin_users WHERE id = ?", Number(edit)) : undefined;
  return (
    <>
      <div className="admin-top"><h1>کاربران پنل</h1></div>
      <div className="admin-grid">
        <div>
          <div className="table-wrap"><table className="table">
            <thead><tr><th>نام</th><th>ایمیل</th><th>نقش</th><th>آخرین ورود</th><th>وضعیت</th><th></th></tr></thead>
            <tbody>{rows.map((u) => (
              <tr key={u.id}><td>{u.name}</td><td className="ltr">{u.email}</td><td>{ROLE_LABEL[u.role]}</td><td>{u.last_login_at ? formatDate(u.last_login_at) : "—"}</td><td>{u.is_active ? "فعال" : "غیرفعال"}</td>
                <td><div className="row-actions"><Link href={`?edit=${u.id}`}>ویرایش</Link><ActionButton action={deleteAdminUser} id={u.id} label="حذف" confirm={`کاربر «${u.name}» حذف شود؟`} /></div></td></tr>
            ))}</tbody>
          </table></div>
          <div className="admin-card small" style={{ marginTop: "1rem" }}>
            <h2>سطوح دسترسی</h2>
            <ul>
              <li><b>مالک:</b> همهٔ بخش‌ها، از جمله مدیریت کاربران پنل</li>
              <li><b>مدیر فروشگاه:</b> همه‌چیز به‌جز کاربران پنل</li>
              <li><b>ویراستار:</b> محصولات، دسته‌ها، محتوا و پیام‌ها</li>
              <li><b>مسئول سفارش‌ها:</b> سفارش‌ها، مشتریان و پیام‌ها</li>
            </ul>
          </div>
        </div>
        <section className="admin-card">
          <h2>{cur ? "ویرایش کاربر" : "کاربر جدید"}</h2>
          <AdminForm action={saveAdminUser} key={cur?.id ?? "new"} resetOnSuccess={!cur} className="form-grid">
            <input type="hidden" name="id" value={cur?.id ?? ""} />
            <AField name="name" label="نام" defaultValue={cur?.name} required />
            <AField name="email" label="ایمیل" type="email" defaultValue={cur?.email} dir="ltr" required />
            <AField name="role" label="نقش" defaultValue={cur?.role ?? "editor"} options={Object.entries(ROLE_LABEL).map(([value, label]) => ({ value, label }))} />
            <AField name="password" label={cur ? "گذرواژهٔ جدید (خالی = بدون تغییر)" : "گذرواژه"} type="password" dir="ltr" hint="دست‌کم ۱۰ نویسه" required={!cur} />
            <ACheck name="is_active" label="فعال" defaultChecked={cur ? cur.is_active : 1} />
            <div className="row-actions"><Submit />{cur && <Link href="/admin/users" className="btn btn-ghost">انصراف</Link>}</div>
          </AdminForm>
        </section>
      </div>
    </>
  );
}
