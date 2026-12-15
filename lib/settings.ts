import "server-only";
import { cache } from "react";
import { all } from "./db";

/** Every editable store setting. Secrets (gateway keys etc.) are NOT here: they live in server env only. */
export const SETTING_FIELDS = [
  { key: "store_name", label: "نام فروشگاه", type: "text" },
  { key: "tagline", label: "شعار کوتاه", type: "text" },
  { key: "announcement", label: "نوار اطلاع‌رسانی بالای سایت (خالی = مخفی)", type: "text" },
  { key: "phone", label: "تلفن تماس", type: "text" },
  { key: "whatsapp", label: "شمارهٔ واتس‌اپ/پیام‌رسان", type: "text" },
  { key: "email", label: "ایمیل", type: "text" },
  { key: "address", label: "نشانی مزرعه", type: "textarea" },
  { key: "working_hours", label: "ساعات پاسخ‌گویی", type: "text" },
  { key: "instagram", label: "نام کاربری اینستاگرام (بدون @)", type: "text" },
  { key: "telegram", label: "نام کاربری تلگرام (بدون @)", type: "text" },
  { key: "enamad_url", label: "لینک صفحهٔ نماد اعتماد الکترونیکی (در صورت دریافت)", type: "text" },
  { key: "home_story_title", label: "عنوان بخش داستان در صفحهٔ اصلی", type: "text" },
  { key: "home_story_body", label: "متن بخش داستان در صفحهٔ اصلی", type: "textarea" },
  { key: "seo_home_title", label: "عنوان سئوی صفحهٔ اصلی", type: "text" },
  { key: "seo_home_description", label: "توضیح سئوی صفحهٔ اصلی", type: "textarea" },
  { key: "orders_enabled", label: "پذیرش سفارش فعال است", type: "bool" },
  { key: "sample_notice", label: "نمایش نوار «محتوای آزمایشی» در سایت", type: "bool" },
] as const;

export type SettingKey = (typeof SETTING_FIELDS)[number]["key"];
export type Settings = Record<SettingKey, string>;

export const getSettings = cache((): Settings => {
  const rows = all<{ key: string; value: string }>("SELECT key, value FROM settings");
  const map = Object.fromEntries(SETTING_FIELDS.map((f) => [f.key, ""])) as Settings;
  for (const r of rows) if (r.key in map) map[r.key as SettingKey] = r.value;
  if (!map.store_name) map.store_name = "کیکم";
  return map;
});

export function siteUrl(): string {
  return (process.env.SITE_URL || "http://localhost:3000").replace(/\/+$/, "");
}
