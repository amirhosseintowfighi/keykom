"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { all, one, run, tx } from "@/lib/db";
import { audit, currentAdmin, requireAdmin } from "@/lib/auth/admin";
import { dummyVerify, hashPassword, verifyPassword } from "@/lib/auth/password";
import { createSession, destroyAllSessions, destroySession } from "@/lib/auth/session";
import { clearLimit, clientIp, hit } from "@/lib/rate-limit";
import { bool, crudDelete, crudSave, idStr, type AdminResult } from "@/lib/admin/crud";
import { deleteImage, saveImage } from "@/lib/uploads";
import { releaseOrder, TRANSITIONS } from "@/lib/orders";
import { SETTING_FIELDS } from "@/lib/settings";
import { ILLUSTRATIONS } from "@/components/illustrations";
import { email, fieldErrors, formObject, intStr, opt, optIntStr, password, req, slug } from "@/lib/validation";
import type { Order, OrderStatus, Role } from "@/lib/types";
import { toEn } from "@/lib/format";

const ALL = ["/"];
const href = z.string().transform((s) => s.trim()).pipe(z.union([z.literal(""), z.string().regex(/^\/(?!\/)[^\s]*$/, "فقط مسیر داخلی مثل /products مجاز است.").max(200)]));

/* ---------------- Auth ---------------- */

export async function adminLogin(_p: AdminResult | null, fd: FormData): Promise<AdminResult> {
  const v = formObject(fd);
  const em = (v.email ?? "").trim().toLowerCase().slice(0, 120);
  const pw = (v.password ?? "").slice(0, 128);
  const ip = await clientIp();
  const key = `alogin:${ip}:${em}`;
  const ipKey = `alogin-ip:${ip}`;
  const a = hit(key, 5, 15 * 60_000), b = hit(ipKey, ip === "direct" ? 200 : 30, 15 * 60_000);
  if (!a.ok || !b.ok) return { message: `تلاش‌های ناموفق زیاد بود. ${Math.ceil(Math.max(a.retryAfterSec, b.retryAfterSec) / 60)} دقیقهٔ دیگر دوباره امتحان کنید.`, values: { email: em } };
  const u = one<{ id: number; password_hash: string; is_active: number }>("SELECT id, password_hash, is_active FROM admin_users WHERE email = ?", em);
  const ok = u ? await verifyPassword(pw, u.password_hash) : await dummyVerify(pw);
  if (!u || !ok || !u.is_active) return { message: "ایمیل یا گذرواژه نادرست است.", values: { email: em } };
  clearLimit(key);
  run("UPDATE admin_users SET last_login_at = ? WHERE id = ?", Date.now(), u.id);
  await createSession("admin", u.id);
  audit(u.id, "login", "admin_users", u.id);
  redirect("/admin");
}

export async function adminLogout() {
  await destroySession("admin");
  redirect("/admin/login");
}

export async function changeOwnPassword(fd: FormData): Promise<AdminResult> {
  const me = await currentAdmin();
  if (!me) redirect("/admin/login");
  const v = formObject(fd);
  const row = one<{ password_hash: string }>("SELECT password_hash FROM admin_users WHERE id = ?", me.id)!;
  if (!(await verifyPassword(v.current ?? "", row.password_hash))) return { errors: { current: "گذرواژهٔ فعلی نادرست است." } };
  const p = password.safeParse(v.next ?? "");
  if (!p.success) return { errors: { next: p.error.issues[0].message } };
  if (v.next !== v.confirm) return { errors: { confirm: "تکرار گذرواژه یکسان نیست." } };
  run("UPDATE admin_users SET password_hash = ? WHERE id = ?", await hashPassword(p.data), me.id);
  destroyAllSessions("admin", me.id);
  await createSession("admin", me.id);
  audit(me.id, "password_change", "admin_users", me.id);
  return { ok: true, message: "گذرواژه تغییر کرد و نشست‌های دیگر بسته شدند." };
}

/* ---------------- Products ---------------- */

const productSchema = z.object({
  name: req(120, "نام محصول الزامی است."),
  slug,
  category_id: optIntStr(1),
  short_description: opt(300),
  description: opt(8000),
  ingredients: opt(2000),
  storage: opt(2000),
  weight_label: opt(60),
  price: optIntStr(0, 1_000_000_000),
  compare_at_price: optIntStr(0, 1_000_000_000),
  stock: intStr(0, 1_000_000),
  is_active: bool, is_featured: bool, is_sample: bool,
  seo_title: opt(70), seo_description: opt(170),
  faqs: z.string().max(20000).transform((s, ctx) => {
    try {
      const arr = JSON.parse(s || "[]");
      if (!Array.isArray(arr)) throw 0;
      return JSON.stringify(arr.filter((x) => x && typeof x.q === "string" && typeof x.a === "string" && x.q.trim() && x.a.trim())
        .slice(0, 30).map((x) => ({ q: x.q.trim().slice(0, 300), a: x.a.trim().slice(0, 2000) })));
    } catch { ctx.addIssue({ code: "custom", message: "فرمت پرسش‌ها نامعتبر است." }); return z.NEVER; }
  }),
});

export async function saveProduct(fd: FormData): Promise<AdminResult> {
  const admin = await requireAdmin("products");
  const raw = formObject(fd);
  const id = idStr.parse(raw.id);
  const r = productSchema.safeParse(raw);
  if (!r.success) return { errors: fieldErrors(r.error), message: "لطفاً خطاهای فرم را برطرف کنید." };
  const d = r.data;
  if (d.compare_at_price != null && d.price != null && d.compare_at_price <= d.price) return { errors: { compare_at_price: "قیمت قبل از تخفیف باید بیشتر از قیمت فعلی باشد." } };
  if (d.category_id && !one("SELECT 1 FROM categories WHERE id = ?", d.category_id)) return { errors: { category_id: "دسته نامعتبر است." } };
  const dup = one<{ id: number }>("SELECT id FROM products WHERE slug = ?", d.slug);
  if (dup && dup.id !== id) return { errors: { slug: "این نامک قبلاً استفاده شده است." } };

  // Validate new uploads before touching the DB.
  const files = fd.getAll("images").filter((f): f is File => f instanceof File && f.size > 0).slice(0, 10);
  const saved: { file: string; width: number; height: number }[] = [];
  try {
    for (const f of files) saved.push(await saveImage(f));
  } catch (e) {
    for (const s of saved) await deleteImage(s.file);
    return { errors: { images: (e as Error).message } };
  }

  const t = Date.now();
  const cols = Object.keys(d) as (keyof typeof d)[];
  const productId = tx(() => {
    let pid = id;
    if (pid) {
      if (!one("SELECT 1 FROM products WHERE id = ?", pid)) return null;
      run(`UPDATE products SET ${cols.map((c) => `${c} = ?`).join(", ")}, updated_at = ? WHERE id = ?`, ...cols.map((c) => d[c]), t, pid);
    } else {
      pid = Number(run(`INSERT INTO products (${cols.join(", ")}, created_at, updated_at) VALUES (${cols.map(() => "?").join(", ")}, ?, ?)`, ...cols.map((c) => d[c]), t, t).lastInsertRowid);
    }
    const maxSort = one<{ m: number | null }>("SELECT MAX(sort_order) AS m FROM product_images WHERE product_id = ?", pid)!.m ?? 0;
    saved.forEach((s, i) => run("INSERT INTO product_images (product_id, file, width, height, alt, sort_order) VALUES (?, ?, ?, ?, ?, ?)", pid, s.file, s.width, s.height, d.name, maxSort + i + 1));
    // existing image alt / order updates
    for (const img of all<{ id: number }>("SELECT id FROM product_images WHERE product_id = ?", pid)) {
      const alt = raw[`alt_${img.id}`];
      const order = raw[`order_${img.id}`];
      if (alt !== undefined) run("UPDATE product_images SET alt = ? WHERE id = ?", alt.trim().slice(0, 200), img.id);
      if (order !== undefined && /^\d{1,3}$/.test(order)) run("UPDATE product_images SET sort_order = ? WHERE id = ?", Number(order), img.id);
    }
    return pid;
  });
  if (!productId) return { message: "محصول پیدا نشد." };
  // image removals
  const toDelete = fd.getAll("remove_image").map(String).filter((x) => /^\d+$/.test(x)).map(Number);
  for (const imgId of toDelete) {
    const img = one<{ file: string }>("SELECT file FROM product_images WHERE id = ? AND product_id = ?", imgId, productId);
    if (img) { run("DELETE FROM product_images WHERE id = ?", imgId); await deleteImage(img.file); }
  }
  audit(admin.id, id ? "update" : "create", "products", productId);
  revalidatePath("/", "layout");
  if (!id) redirect(`/admin/products/${productId}?saved=1`);
  return { ok: true, message: "محصول ذخیره شد." };
}

export async function deleteProduct(fd: FormData): Promise<AdminResult> {
  const admin = await requireAdmin("products");
  const id = idStr.parse(formObject(fd).id);
  if (!id) return { message: "شناسه نامعتبر است." };
  const imgs = all<{ file: string }>("SELECT file FROM product_images WHERE product_id = ?", id);
  run("DELETE FROM products WHERE id = ?", id);
  for (const i of imgs) await deleteImage(i.file);
  audit(admin.id, "delete", "products", id);
  revalidatePath("/", "layout");
  redirect("/admin/products?deleted=1");
}

/* ---------------- Categories ---------------- */

const illustrationKeys = ILLUSTRATIONS.map((i) => i.key) as [string, ...string[]];
const categorySchema = z.object({
  name: req(80, "نام دسته الزامی است."), slug, description: opt(600),
  illustration: z.enum(illustrationKeys), seo_title: opt(70), seo_description: opt(170),
  sort_order: intStr(0, 9999), is_active: bool,
});
export async function saveCategory(fd: FormData) {
  return crudSave({ table: "categories", perm: "categories", schema: categorySchema, paths: ALL }, fd);
}
export async function deleteCategory(fd: FormData) {
  return crudDelete("categories", "categories", fd, ALL);
}

/* ---------------- Orders ---------------- */


export async function updateOrder(fd: FormData): Promise<AdminResult> {
  const admin = await requireAdmin("orders");
  const v = formObject(fd);
  const id = idStr.parse(v.id);
  const o = id ? one<Order>("SELECT * FROM orders WHERE id = ?", id) : undefined;
  if (!o) return { message: "سفارش پیدا نشد." };
  const status = (v.status || o.status) as OrderStatus;
  if (status !== o.status && !TRANSITIONS[o.status].includes(status)) return { message: "تغییر وضعیت انتخاب‌شده مجاز نیست." };
  if (status === "paid" && o.status === "pending_payment" && admin.role !== "owner" && admin.role !== "manager") return { message: "تأیید دستی پرداخت فقط برای مالک یا مدیر مجاز است." };
  const tracking = (v.tracking_code ?? "").trim().slice(0, 60) || null;
  const note = (v.admin_note ?? "").trim().slice(0, 2000);
  run("UPDATE orders SET status = ?, tracking_code = ?, admin_note = ?, updated_at = ? WHERE id = ?", status, tracking, note, Date.now(), o.id);
  if (status === "cancelled" && o.status !== "cancelled") releaseOrder(o.id);
  if (status === "paid" && o.status === "pending_payment") run("UPDATE orders SET payment_ref = COALESCE(payment_ref, 'MANUAL') WHERE id = ?", o.id);
  audit(admin.id, `order:${o.status}->${status}`, "orders", o.id);
  revalidatePath("/admin/orders", "layout");
  return { ok: true, message: "سفارش به‌روزرسانی شد." };
}

/* ---------------- Customers ---------------- */

export async function toggleCustomer(fd: FormData): Promise<AdminResult> {
  const admin = await requireAdmin("customers");
  const id = idStr.parse(formObject(fd).id);
  if (!id) return { message: "شناسه نامعتبر است." };
  run("UPDATE customers SET is_active = 1 - is_active WHERE id = ?", id);
  destroyAllSessions("customer", id);
  audit(admin.id, "toggle_active", "customers", id);
  revalidatePath("/admin/customers");
  return { ok: true, message: "وضعیت حساب تغییر کرد." };
}

/* ---------------- Discounts ---------------- */

const dateStr = z.string().optional().transform((s, ctx) => {
  if (!s) return null;
  const t = Date.parse(`${s}T00:00:00+03:30`);
  if (Number.isNaN(t)) { ctx.addIssue({ code: "custom", message: "تاریخ نامعتبر است." }); return z.NEVER; }
  return t;
});
const discountSchema = z.object({
  code: z.string().transform((s) => s.trim().toUpperCase()).pipe(z.string().regex(/^[A-Z0-9_-]{3,40}$/, "کد فقط حروف لاتین، عدد، - و _ (۳ تا ۴۰ نویسه).")),
  kind: z.enum(["percent", "fixed"]),
  value: intStr(1, 1_000_000_000),
  min_subtotal: intStr(0, 1_000_000_000),
  max_uses: optIntStr(1, 1_000_000),
  starts_at: dateStr, ends_at: dateStr, is_active: bool,
});
export async function saveDiscount(fd: FormData) {
  return crudSave({
    table: "discounts", perm: "discounts", schema: discountSchema, paths: ["/admin/discounts"],
    check: (d): Record<string, string> | null => (d.kind === "percent" && d.value > 100 ? { value: "درصد تخفیف حداکثر ۱۰۰ است." } : d.starts_at && d.ends_at && d.ends_at < d.starts_at ? { ends_at: "تاریخ پایان باید بعد از شروع باشد." } : null),
  }, fd);
}
export async function deleteDiscount(fd: FormData) { return crudDelete("discounts", "discounts", fd, ["/admin/discounts"]); }

/* ---------------- Shipping ---------------- */

const shippingSchema = z.object({
  name: req(80, "نام روش ارسال الزامی است."), description: opt(300), cost: intStr(0, 100_000_000),
  free_over: optIntStr(0, 1_000_000_000), sort_order: intStr(0, 9999), is_active: bool,
});
export async function saveShipping(fd: FormData) { return crudSave({ table: "shipping_methods", perm: "shipping", schema: shippingSchema, paths: ["/admin/shipping", "/checkout"] }, fd); }
export async function deleteShipping(fd: FormData) { return crudDelete("shipping_methods", "shipping", fd, ["/admin/shipping"]); }

/* ---------------- Content: pages, banners, testimonials, FAQs ---------------- */

const PAGE_SLUGS = ["story", "contact", "faq", "shipping", "privacy", "terms"];
export async function savePage(fd: FormData): Promise<AdminResult> {
  const admin = await requireAdmin("content");
  const v = formObject(fd);
  if (!PAGE_SLUGS.includes(v.slug)) return { message: "صفحه نامعتبر است." };
  const r = z.object({ title: req(120, "عنوان الزامی است."), body: opt(30000), seo_title: opt(70), seo_description: opt(170), is_sample: bool }).safeParse(v);
  if (!r.success) return { errors: fieldErrors(r.error) };
  const d = r.data;
  run(`INSERT INTO pages (slug, title, body, seo_title, seo_description, is_sample, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?)
       ON CONFLICT(slug) DO UPDATE SET title = excluded.title, body = excluded.body, seo_title = excluded.seo_title,
       seo_description = excluded.seo_description, is_sample = excluded.is_sample, updated_at = excluded.updated_at`,
    v.slug, d.title, d.body, d.seo_title, d.seo_description, d.is_sample, Date.now());
  audit(admin.id, "update", "pages", v.slug);
  revalidatePath("/", "layout");
  return { ok: true, message: "صفحه ذخیره شد." };
}

const bannerSchema = z.object({
  placement: z.enum(["home_hero"]), title: req(120, "عنوان الزامی است."), subtitle: opt(300),
  cta_text: opt(40), cta_href: href, sort_order: intStr(0, 9999), is_active: bool,
});
export async function saveBanner(fd: FormData) { return crudSave({ table: "banners", perm: "content", schema: bannerSchema, paths: ALL }, fd); }
export async function deleteBanner(fd: FormData) { return crudDelete("banners", "content", fd, ALL); }

const testimonialSchema = z.object({
  name: req(60, "نام الزامی است."), city: opt(40), body: req(600, "متن نظر الزامی است."),
  is_sample: bool, is_active: bool, sort_order: intStr(0, 9999),
});
export async function saveTestimonial(fd: FormData) { return crudSave({ table: "testimonials", perm: "content", schema: testimonialSchema, paths: ALL }, fd); }
export async function deleteTestimonial(fd: FormData) { return crudDelete("testimonials", "content", fd, ALL); }

const faqSchema = z.object({ question: req(300, "پرسش الزامی است."), answer: req(3000, "پاسخ الزامی است."), is_active: bool, sort_order: intStr(0, 9999) });
export async function saveFaq(fd: FormData) { return crudSave({ table: "faqs", perm: "content", schema: faqSchema, paths: ["/faq", "/admin/faqs"] }, fd); }
export async function deleteFaq(fd: FormData) { return crudDelete("faqs", "content", fd, ["/faq", "/admin/faqs"]); }

/* ---------------- Messages ---------------- */

export async function markMessage(fd: FormData): Promise<AdminResult> {
  await requireAdmin("messages");
  const id = idStr.parse(formObject(fd).id);
  if (id) run("UPDATE contact_messages SET is_read = 1 - is_read WHERE id = ?", id);
  revalidatePath("/admin/messages");
  return { ok: true };
}
export async function deleteMessage(fd: FormData) { return crudDelete("contact_messages", "messages", fd, ["/admin/messages"]); }

/* ---------------- Settings ---------------- */

export async function saveSettings(fd: FormData): Promise<AdminResult> {
  const admin = await requireAdmin("settings");
  const v = formObject(fd);
  const errors: Record<string, string> = {};
  tx(() => {
    for (const f of SETTING_FIELDS) {
      let val = f.type === "bool" ? (v[f.key] === "on" ? "1" : "0") : (v[f.key] ?? "").trim().slice(0, f.type === "textarea" ? 4000 : 300);
      if (f.key === "email" && val && !z.email().safeParse(val).success) { errors[f.key] = "ایمیل معتبر نیست."; continue; }
      if (f.key === "enamad_url" && val && !/^https:\/\/trustseal\.enamad\.ir\/\S+$/.test(val)) { errors[f.key] = "فقط نشانی صفحهٔ trustseal.enamad.ir پذیرفته می‌شود."; continue; }
      if (f.type === "number" && val) {
        val = toEn(val).replace(/[,٬\s]/g, "");
        if (!/^\d{1,4}$/.test(val)) { errors[f.key] = "عدد معتبر وارد کنید."; continue; }
        if (f.key === "stay_deposit_percent" && (Number(val) < 10 || Number(val) > 100)) { errors[f.key] = "عددی بین ۱۰ تا ۱۰۰ وارد کنید."; continue; }
      }
      if ((f.key === "instagram" || f.key === "telegram") && val) val = val.replace(/^@/, "");
      if ((f.key === "instagram" || f.key === "telegram") && val && !/^[A-Za-z0-9_.]{2,40}$/.test(val)) { errors[f.key] = "نام کاربری معتبر نیست."; continue; }
      run("INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value", f.key, val);
    }
  });
  audit(admin.id, "update", "settings");
  revalidatePath("/", "layout");
  if (Object.keys(errors).length) return { errors, message: "سایر تنظیمات ذخیره شد؛ موارد مشخص‌شده را اصلاح کنید." };
  return { ok: true, message: "تنظیمات ذخیره شد." };
}

/* ---------------- Admin users (owner only) ---------------- */

const ROLES = ["owner", "manager", "editor", "orders"] as const;
export async function saveAdminUser(fd: FormData): Promise<AdminResult> {
  const me = await requireAdmin("users");
  const v = formObject(fd);
  const id = idStr.parse(v.id);
  const r = z.object({ name: req(80, "نام الزامی است."), email: email.pipe(z.string().min(3, "ایمیل الزامی است.")), role: z.enum(ROLES), is_active: bool }).safeParse(v);
  if (!r.success) return { errors: fieldErrors(r.error) };
  const d = r.data;
  const dup = one<{ id: number }>("SELECT id FROM admin_users WHERE email = ?", d.email);
  if (dup && dup.id !== id) return { errors: { email: "این ایمیل قبلاً ثبت شده است." } };
  if (id) {
    const target = one<{ role: Role; is_active: number }>("SELECT role, is_active FROM admin_users WHERE id = ?", id);
    if (!target) return { message: "کاربر پیدا نشد." };
    const owners = one<{ n: number }>("SELECT COUNT(*) AS n FROM admin_users WHERE role = 'owner' AND is_active = 1")!.n;
    if (target.role === "owner" && target.is_active && (d.role !== "owner" || !d.is_active) && owners <= 1) return { message: "دست‌کم یک مالک فعال باید باقی بماند." };
    if (id === me.id && !d.is_active) return { message: "نمی‌توانید حساب خودتان را غیرفعال کنید." };
    let hash: string | null = null;
    if (v.password) {
      const p = password.safeParse(v.password);
      if (!p.success) return { errors: { password: p.error.issues[0].message } };
      hash = await hashPassword(p.data);
    }
    run("UPDATE admin_users SET name = ?, email = ?, role = ?, is_active = ? WHERE id = ?", d.name, d.email, d.role, d.is_active, id);
    if (hash) run("UPDATE admin_users SET password_hash = ? WHERE id = ?", hash, id);
    if (hash || !d.is_active || d.role !== target.role) destroyAllSessions("admin", id);
    audit(me.id, "update", "admin_users", id);
  } else {
    const p = password.safeParse(v.password ?? "");
    if (!p.success) return { errors: { password: p.error.issues[0].message } };
    const info = run("INSERT INTO admin_users (name, email, password_hash, role, is_active, created_at) VALUES (?, ?, ?, ?, ?, ?)",
      d.name, d.email, await hashPassword(p.data), d.role, d.is_active, Date.now());
    audit(me.id, "create", "admin_users", Number(info.lastInsertRowid));
  }
  revalidatePath("/admin/users");
  return { ok: true, message: "کاربر ذخیره شد." };
}

export async function deleteAdminUser(fd: FormData): Promise<AdminResult> {
  const me = await requireAdmin("users");
  const id = idStr.parse(formObject(fd).id);
  if (!id) return { message: "شناسه نامعتبر است." };
  if (id === me.id) return { message: "نمی‌توانید حساب خودتان را حذف کنید." };
  const target = one<{ role: Role }>("SELECT role FROM admin_users WHERE id = ?", id);
  if (target?.role === "owner" && one<{ n: number }>("SELECT COUNT(*) AS n FROM admin_users WHERE role = 'owner' AND is_active = 1")!.n <= 1) return { message: "آخرین مالک قابل حذف نیست." };
  destroyAllSessions("admin", id);
  run("DELETE FROM admin_users WHERE id = ?", id);
  audit(me.id, "delete", "admin_users", id);
  revalidatePath("/admin/users");
  return { ok: true, message: "کاربر حذف شد." };
}
