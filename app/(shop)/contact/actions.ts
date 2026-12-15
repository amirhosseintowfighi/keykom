"use server";
import { z } from "zod";
import { run } from "@/lib/db";
import { clientIp, hit } from "@/lib/rate-limit";
import { fieldErrors, formObject, req, type FormState } from "@/lib/validation";

const schema = z.object({
  name: req(80, "نام خود را وارد کنید."),
  contact: req(120, "شماره یا ایمیل برای پاسخ لازم است.").pipe(z.string().min(5, "راه ارتباطی معتبر نیست.")),
  body: req(2000, "متن پیام را بنویسید.").pipe(z.string().min(10, "پیام کوتاه است.")),
});

export async function sendMessage(_p: FormState, fd: FormData): Promise<FormState> {
  const values = formObject(fd);
  if (values.website) return { ok: true, message: "پیام شما دریافت شد." }; // honeypot
  const ip = await clientIp();
  if (!hit(`contact:${ip}`, ip === "direct" ? 100 : 5, 60 * 60_000).ok) return { message: "تعداد پیام‌ها زیاد است؛ کمی بعد دوباره تلاش کنید.", values };
  const r = schema.safeParse(values);
  if (!r.success) return { errors: fieldErrors(r.error), values };
  run("INSERT INTO contact_messages (name, contact, body, created_at) VALUES (?, ?, ?, ?)", r.data.name, r.data.contact, r.data.body, Date.now());
  return { ok: true, message: "پیام شما دریافت شد؛ به‌زودی پاسخ می‌دهیم." };
}
