"use server";
import { redirect } from "next/navigation";
import { z } from "zod";
import { one, run } from "@/lib/db";
import { dummyVerify, hashPassword, verifyPassword } from "@/lib/auth/password";
import { createSession, destroySession } from "@/lib/auth/session";
import { clearLimit, clientIp, hit } from "@/lib/rate-limit";
import { email, fieldErrors, formObject, password, phone, req, type FormState } from "@/lib/validation";

const safeNext = (n: string | undefined) => (n && /^\/(?!\/)[\w\-/?=&.%]*$/.test(n) && !n.startsWith("/admin") ? n : "/account");

export async function registerCustomer(_p: FormState, fd: FormData): Promise<FormState> {
  const values = formObject(fd);
  const ip = await clientIp();
  if (!hit(`register:${ip}`, ip === "direct" ? 200 : 10, 60 * 60_000).ok) return { message: "تعداد تلاش‌ها زیاد است؛ کمی بعد دوباره امتحان کنید.", values: { ...values, password: "" } };
  const r = z.object({ name: req(80, "نام را وارد کنید."), phone, email, password }).safeParse(values);
  if (!r.success) return { errors: fieldErrors(r.error), values: { ...values, password: "" } };
  if (one("SELECT id FROM customers WHERE phone = ?", r.data.phone)) {
    return { errors: { phone: "با این شماره قبلاً حساب ساخته شده است؛ وارد شوید." }, values: { ...values, password: "" } };
  }
  const info = run("INSERT INTO customers (name, phone, email, password_hash, created_at) VALUES (?, ?, ?, ?, ?)",
    r.data.name, r.data.phone, r.data.email || null, await hashPassword(r.data.password), Date.now());
  await createSession("customer", Number(info.lastInsertRowid));
  redirect(safeNext(values.next));
}

export async function loginCustomer(_p: FormState, fd: FormData): Promise<FormState> {
  const values = formObject(fd);
  const keep = { phone: values.phone ?? "", next: values.next ?? "" };
  const r = z.object({ phone, password: z.string().min(1).max(128) }).safeParse(values);
  if (!r.success) return { message: "شماره موبایل یا گذرواژه نادرست است.", values: keep };
  const ip = await clientIp();
  const key = `clogin:${ip}:${r.data.phone}`;
  const lim = hit(key, 8, 15 * 60_000);
  if (!lim.ok) return { message: `تلاش‌های ناموفق زیاد بود. ${Math.ceil(lim.retryAfterSec / 60)} دقیقهٔ دیگر دوباره تلاش کنید.`, values: keep };
  const c = one<{ id: number; password_hash: string; is_active: number }>("SELECT id, password_hash, is_active FROM customers WHERE phone = ?", r.data.phone);
  const ok = c ? await verifyPassword(r.data.password, c.password_hash) : await dummyVerify(r.data.password);
  if (!c || !ok || !c.is_active) return { message: "شماره موبایل یا گذرواژه نادرست است.", values: keep };
  clearLimit(key);
  await createSession("customer", c.id);
  redirect(safeNext(values.next));
}

export async function logoutCustomer() {
  await destroySession("customer");
  redirect("/");
}
