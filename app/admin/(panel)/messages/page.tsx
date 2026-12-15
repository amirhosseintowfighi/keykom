import { all } from "@/lib/db";
import { requireAdmin } from "@/lib/auth/admin";
import { formatDate } from "@/lib/format";
import type { ContactMessage } from "@/lib/types";
import { ActionButton } from "@/components/admin/AdminForm";
import { deleteMessage, markMessage } from "../../actions";

export const metadata = { title: "پیام‌های تماس" };

export default async function Messages() {
  await requireAdmin("messages");
  const rows = all<ContactMessage>("SELECT * FROM contact_messages ORDER BY created_at DESC LIMIT 300");
  return (
    <>
      <div className="admin-top"><h1>پیام‌های تماس</h1></div>
      {!rows.length && <p className="muted">پیامی دریافت نشده است.</p>}
      {rows.map((m) => (
        <article key={m.id} className="admin-card" style={{ borderInlineStart: m.is_read ? undefined : "4px solid var(--leaf)" }}>
          <div className="admin-top" style={{ marginBottom: ".5rem" }}>
            <h2 style={{ margin: 0 }}>{m.name} <span className="muted small ltr">{m.contact}</span></h2>
            <div className="row-actions"><span className="small muted">{formatDate(m.created_at)}</span>
              <ActionButton action={markMessage} id={m.id} label={m.is_read ? "خوانده‌نشده" : "خوانده شد"} />
              <ActionButton action={deleteMessage} id={m.id} label="حذف" confirm="پیام حذف شود؟" /></div>
          </div>
          <p style={{ whiteSpace: "pre-wrap", margin: 0 }}>{m.body}</p>
        </article>
      ))}
    </>
  );
}
