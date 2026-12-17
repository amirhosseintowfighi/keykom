import "server-only";
import { cache } from "react";
import { all } from "./db";

/** Every editable store setting. Secrets (gateway keys etc.) are NOT here: they live in server env only. */
export const SETTING_GROUPS = ["فروشگاه و تماس", "صفحهٔ اصلی", "اقامتگاه و رزرو", "سئو و نمایش"] as const;

export const SETTING_FIELDS = [
  { key: "store_name", label: "نام فروشگاه", type: "text", group: 0 },
  { key: "tagline", label: "شعار کوتاه", type: "text", group: 0 },
  { key: "announcement", label: "نوار اطلاع‌رسانی بالای سایت (خالی = مخفی)", type: "text", group: 0 },
  { key: "phone", label: "تلفن تماس", type: "text", group: 0 },
  { key: "whatsapp", label: "شمارهٔ واتس‌اپ/پیام‌رسان", type: "text", group: 0 },
  { key: "email", label: "ایمیل", type: "text", group: 0 },
  { key: "address", label: "نشانی مزرعه", type: "textarea", group: 0 },
  { key: "working_hours", label: "ساعات پاسخ‌گویی", type: "text", group: 0 },
  { key: "instagram", label: "نام کاربری اینستاگرام (بدون @)", type: "text", group: 0 },
  { key: "telegram", label: "نام کاربری تلگرام (بدون @)", type: "text", group: 0 },
  { key: "enamad_url", label: "لینک صفحهٔ نماد اعتماد الکترونیکی (در صورت دریافت)", type: "text", group: 0 },
  { key: "orders_enabled", label: "پذیرش سفارش فعال است", type: "bool", group: 0 },
  { key: "home_cats_title", label: "عنوان بخش دسته‌ها", type: "text", group: 1, placeholder: "از سفرهٔ مزرعه چه می‌خواهید؟" },
  { key: "home_featured_title", label: "عنوان بخش محصولات منتخب", type: "text", group: 1, placeholder: "محصولات منتخب" },
  { key: "home_featured_text", label: "توضیح بخش محصولات منتخب", type: "text", group: 1, placeholder: "محصولاتی که این فصل آماده و در دسترس‌اند." },
  { key: "home_stay_title", label: "عنوان بخش اقامتگاه", type: "text", group: 1, placeholder: "اقامت در کیکم" },
  { key: "home_stay_text", label: "توضیح بخش اقامتگاه", type: "textarea", group: 1, placeholder: "چند شب را در دل باغ بگذرانید؛ اتاق و تاریخ را انتخاب کنید و آنلاین رزرو کنید." },
  { key: "home_story_title", label: "عنوان بخش داستان", type: "text", group: 1 },
  { key: "home_story_body", label: "متن بخش داستان", type: "textarea", group: 1 },
  { key: "home_why_title", label: "عنوان بخش ویژگی‌ها", type: "text", group: 1, placeholder: "ساده، شفاف، از دل مزرعه" },
  { key: "home_features", label: "ویژگی‌ها (هر خط یک مورد: عنوان | توضیح)", type: "textarea", group: 1 },
  { key: "home_quotes_title", label: "عنوان بخش نظرات", type: "text", group: 1, placeholder: "از کسانی که طعم کیکم را چشیده‌اند" },
  { key: "home_visit_title", label: "عنوان بخش بازدید", type: "text", group: 1, placeholder: "کیکم را از نزدیک ببینید" },
  { key: "home_visit_text", label: "متن بخش بازدید", type: "textarea", group: 1 },
  { key: "stays_enabled", label: "رزرو آنلاین اقامتگاه فعال است", type: "bool", group: 2 },
  { key: "stay_intro", label: "متن معرفی صفحهٔ اقامتگاه", type: "textarea", group: 2 },
  { key: "stay_checkin_time", label: "ساعت ورود (تحویل اتاق)", type: "text", group: 2, placeholder: "۱۴:۰۰" },
  { key: "stay_checkout_time", label: "ساعت خروج (تخلیهٔ اتاق)", type: "text", group: 2, placeholder: "۱۲:۰۰" },
  { key: "stay_deposit_percent", label: "درصد پیش‌پرداخت آنلاین (۱۰ تا ۱۰۰؛ ۱۰۰ یعنی پرداخت کامل)", type: "number", group: 2, placeholder: "100" },
  { key: "stay_max_advance_days", label: "حداکثر چند روز جلوتر می‌توان رزرو کرد", type: "number", group: 2, placeholder: "180" },
  { key: "stay_policy", label: "قوانین اقامت و لغو رزرو", type: "textarea", group: 2 },
  { key: "seo_home_title", label: "عنوان سئوی صفحهٔ اصلی", type: "text", group: 3 },
  { key: "seo_home_description", label: "توضیح سئوی صفحهٔ اصلی", type: "textarea", group: 3 },
  { key: "sample_notice", label: "نمایش نوار «محتوای آزمایشی» در سایت", type: "bool", group: 3 },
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
