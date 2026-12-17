/**
 * Seeds starter content. Everything inserted here is flagged as sample/draft and must be replaced
 * with real data before launch. No real prices, contact details, reviews or certifications are invented.
 *
 *   npm run db:seed                 -> sample catalogue WITHOUT prices/stock; online ordering disabled
 *   npm run db:seed -- --demo       -> also sets obviously-test prices/stock and enables ordering (for local testing only)
 *
 * Seeding only fills empty tables, so it never overwrites edited content.
 */
import { openDb } from "./db";

const demo = process.argv.includes("--demo");
const db = openDb();
const t = Date.now();
const empty = (table: string) => (db.prepare(`SELECT COUNT(*) AS n FROM ${table}`).get() as { n: number }).n === 0;

const settings: Record<string, string> = {
  store_name: "کیکم",
  tagline: "مزرعهٔ گردشگری کیکم",
  announcement: "",
  home_story_title: "کیکم؛ دری رو به باغ",
  home_story_body: "[پیش‌نویس] اینجا چند جمله دربارهٔ مزرعه بنویسید: کجاست، از چه سالی فعال است، چه کسانی در آن کار می‌کنند و محصولات چگونه آماده می‌شوند.\n\nاین متن از «تنظیمات فروشگاه» در پنل مدیریت قابل ویرایش است.",
  seo_home_title: "کیکم | محصولات مزرعهٔ گردشگری؛ سرکه، میوهٔ خشک، قره‌قروت و گلاب",
  seo_home_description: "فروشگاه اینترنتی مزرعهٔ گردشگری کیکم: سرکه، میوهٔ خشک، قره‌قروت، سرمه، گلاب و فرآورده‌های محلی.",
  orders_enabled: demo ? "1" : "0",
  stays_enabled: demo ? "1" : "0",
  stay_deposit_percent: "100",
  stay_max_advance_days: "180",
  stay_policy: "[پیش‌نویس — پیش از انتشار بر اساس رویهٔ واقعی تکمیل شود]\n\n## ورود و خروج\n\n[ساعت تحویل و تخلیهٔ اتاق و مدارک لازم هنگام پذیرش را بنویسید.]\n\n## لغو رزرو\n\n[مثلاً: لغو تا چند روز پیش از ورود با چه درصد کسر، و پس از آن چه می‌شود.]\n\n## مقررات اقامت\n\n[حیوان خانگی، استعمال دخانیات، ساعت سکوت و سایر مقررات.]",
  sample_notice: "1",
};
const setStmt = db.prepare("INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO NOTHING");
for (const [k, v] of Object.entries(settings)) setStmt.run(k, v);

if (empty("categories")) {
  const cats = [
    ["vinegar", "سرکه", "سرکه‌هایی که در مزرعه و به روش تخمیر طبیعی آماده می‌شوند.", "vinegar"],
    ["dried-fruit", "میوهٔ خشک", "میوه‌های باغ که پس از برداشت خشک و بسته‌بندی می‌شوند.", "dried"],
    ["qaraqurut", "قره‌قروت", "قره‌قروت محلی، از فرآورده‌های لبنی سنتی.", "qaraqurut"],
    ["sormeh", "سرمه", "سرمهٔ سنتی در سرمه‌دان.", "sormeh"],
    ["rosewater", "گلاب و عرقیات", "گلاب و عرقیات گیاهی تقطیرشده.", "rosewater"],
    ["local", "محصولات محلی", "دیگر فرآورده‌های محلی مزرعه.", "basket"],
  ];
  const s = db.prepare("INSERT INTO categories (slug, name, description, illustration, sort_order) VALUES (?, ?, ?, ?, ?)");
  cats.forEach((c, i) => s.run(c[0], c[1], c[2], c[3], i));
}

if (empty("products")) {
  const cat = (slug: string) => (db.prepare("SELECT id FROM categories WHERE slug = ?").get(slug) as { id: number }).id;
  type P = [slug: string, name: string, cat: string, weight: string, short: string, desc: string, ingredients: string, storage: string, demoPrice: number, featured: number];
  const products: P[] = [
    ["apple-vinegar", "سرکهٔ سیب", "vinegar", "۱ لیتر", "سرکهٔ سیب تخمیر طبیعی، تهیه‌شده در مزرعه.",
      "## دربارهٔ این سرکه\n\n[پیش‌نویس] سرکهٔ سیب از تخمیر آب سیب به دست می‌آید. روش و زمان تخمیر، نوع سیب و جزئیات تولید در مزرعهٔ کیکم را اینجا بنویسید.\n\n- کاربرد: سالاد، ترشی، سس‌ها",
      "سیب [ترکیبات دقیق را تأیید کنید]", "در جای خنک و دور از نور مستقیم نگهداری شود. پس از باز کردن، در بطری را محکم ببندید.", 180000, 1],
    ["grape-vinegar", "سرکهٔ انگور", "vinegar", "۱ لیتر", "سرکهٔ انگور به روش سنتی.",
      "[پیش‌نویس] توضیح کامل محصول را از پنل مدیریت تکمیل کنید.", "انگور [ترکیبات دقیق را تأیید کنید]", "در جای خنک و تاریک نگهداری شود.", 160000, 1],
    ["dried-apricot", "برگهٔ زردآلو", "dried-fruit", "۵۰۰ گرم", "زردآلوی باغ، خشک‌شده پس از برداشت.",
      "[پیش‌نویس] روش خشک‌کردن (آفتابی/سایه/دستگاه) و فصل برداشت را بنویسید.", "زردآلو", "در ظرف دربسته، جای خشک و خنک نگهداری شود.", 290000, 1],
    ["dried-mulberry", "توت خشک", "dried-fruit", "۵۰۰ گرم", "توت سفید خشک‌شده.",
      "[پیش‌نویس] توضیحات محصول را تکمیل کنید.", "توت سفید", "در ظرف دربسته و دور از رطوبت نگهداری شود.", 240000, 0],
    ["dried-apple", "چیپس سیب", "dried-fruit", "۲۵۰ گرم", "برش‌های نازک سیب خشک.",
      "[پیش‌نویس] توضیحات محصول را تکمیل کنید.", "سیب", "در ظرف دربسته نگهداری شود.", 150000, 0],
    ["qaraqurut-local", "قره‌قروت محلی", "qaraqurut", "۲۰۰ گرم", "قره‌قروت به شیوهٔ محلی.",
      "[پیش‌نویس] نوع شیر/دوغ مصرفی و روش تهیه را بنویسید.", "[ترکیبات را تأیید کنید]", "در یخچال نگهداری شود.", 120000, 1],
    ["sormeh-traditional", "سرمهٔ سنتی", "sormeh", "سرمه‌دان کوچک", "سرمهٔ سنتی همراه با میل.",
      "[پیش‌نویس] منشأ و روش تهیه را بنویسید. از ادعاهای درمانی تأییدنشده پرهیز کنید.", "[ترکیبات را تأیید کنید]", "دور از رطوبت و دسترس کودکان نگهداری شود.", 95000, 0],
    ["rosewater", "گلاب", "rosewater", "۱ لیتر", "گلاب تقطیرشده.",
      "[پیش‌نویس] نوع گل، زمان برداشت و روش تقطیر را بنویسید.", "گل محمدی، آب", "در جای خنک و دور از نور نگهداری شود.", 210000, 1],
    ["mint-distillate", "عرق نعناع", "rosewater", "۱ لیتر", "عرق نعناع تقطیرشده.",
      "[پیش‌نویس] توضیحات محصول را تکمیل کنید.", "نعناع، آب", "در جای خنک نگهداری شود.", 110000, 0],
    ["local-jam", "مربای محلی", "local", "۴۵۰ گرم", "مربای میوه‌های فصل.",
      "[پیش‌نویس] نوع میوه و روش پخت را بنویسید.", "[ترکیبات را تأیید کنید]", "پس از باز کردن در یخچال نگهداری شود.", 170000, 0],
  ];
  const s = db.prepare(`INSERT INTO products (slug, name, category_id, weight_label, short_description, description, ingredients, storage, price, stock,
    faqs, is_active, is_featured, is_sample, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?, 1, ?, ?)`);
  products.forEach((p, i) => {
    const faqs = JSON.stringify([{ q: "زمان ارسال این محصول چقدر است؟", a: "[پیش‌نویس] پاسخ را بر اساس روش‌های ارسال واقعی تکمیل کنید." }]);
    s.run(p[0], p[1], cat(p[2]), p[3], p[4], p[5], p[6], p[7], demo ? p[8] : null, demo ? (i === 4 ? 0 : 12) : 0, faqs, p[9], t - i * 1000, t - i * 1000);
  });
}

if (empty("shipping_methods")) {
  db.prepare("INSERT INTO shipping_methods (name, description, cost, free_over, is_active, sort_order) VALUES (?, ?, ?, ?, 1, 0)")
    .run("ارسال پستی (نمونه)", "[پیش‌نویس] هزینه و زمان واقعی ارسال را از پنل مدیریت تعیین کنید.", demo ? 60000 : 0, null);
}

if (empty("pages")) {
  const pages: [string, string, string][] = [
    ["story", "داستان مزرعه", "[پیش‌نویس — با داستان واقعی جایگزین شود]\n\n## از کجا شروع شد\n\nاینجا از آغاز مزرعه بنویسید: مکان، سال شروع، خانواده یا کسانی که مزرعه را می‌گردانند.\n\n## در مزرعه چه می‌گذرد\n\nاز باغ‌ها، برداشت فصلی و روش آماده‌سازی هر محصول بگویید.\n\n## بازدید از مزرعه\n\nاگر امکان بازدید گردشگری وجود دارد، شرایط و راه هماهنگی را بنویسید."],
    ["contact", "تماس با ما", "[پیش‌نویس] برای پرسش دربارهٔ سفارش‌ها، خرید عمده یا بازدید از مزرعه با ما در تماس باشید. اطلاعات تماس از «تنظیمات فروشگاه» نمایش داده می‌شود."],
    ["faq", "پرسش‌های متداول", "پاسخ رایج‌ترین پرسش‌ها دربارهٔ خرید، ارسال و محصولات."],
    ["shipping", "قوانین خرید و ارسال", "[پیش‌نویس — پیش از انتشار با مشاور حقوقی و بر اساس رویهٔ واقعی تکمیل شود]\n\n## ثبت سفارش\n\nسفارش پس از پرداخت موفق ثبت و در حساب کاربری یا صفحهٔ پیگیری قابل مشاهده است.\n\n## زمان و هزینهٔ ارسال\n\n[زمان آماده‌سازی و ارسال، محدودهٔ جغرافیایی و هزینه را بنویسید.]\n\n## بازگرداندن کالا\n\n[شرایط مرجوعی، به‌ویژه برای مواد غذایی، و مهلت آن را بنویسید.]\n\n## آسیب در حمل\n\n[روش اعلام آسیب و جبران آن را بنویسید.]"],
    ["privacy", "حریم خصوصی", "[پیش‌نویس — با مشاور حقوقی بازبینی شود]\n\n## چه اطلاعاتی دریافت می‌کنیم\n\nنام، شمارهٔ موبایل، ایمیل (اختیاری) و نشانی برای ارسال سفارش.\n\n## اطلاعات پرداخت\n\nاطلاعات کارت بانکی فقط در صفحهٔ درگاه پرداخت وارد می‌شود و نزد فروشگاه ذخیره نمی‌شود.\n\n## استفاده از اطلاعات\n\nاطلاعات فقط برای پردازش و ارسال سفارش و پاسخ به پیام‌ها استفاده می‌شود و به اشخاص دیگر فروخته نمی‌شود.\n\n## کوکی‌ها\n\nسایت فقط از کوکی‌های ضروری برای ورود به حساب استفاده می‌کند. سبد خرید در مرورگر خودتان نگهداری می‌شود."],
    ["terms", "شرایط استفاده", "[پیش‌نویس — با مشاور حقوقی بازبینی شود]\n\n## پذیرش شرایط\n\nاستفاده از این وب‌سایت به معنای پذیرش این شرایط است.\n\n## قیمت‌ها و موجودی\n\nقیمت و موجودی ممکن است تغییر کند؛ مبلغ نهایی همان است که هنگام پرداخت نمایش داده می‌شود.\n\n## مالکیت محتوا\n\nلوگو، تصاویر و متن‌های سایت متعلق به کیکم است."],
  ];
  const s = db.prepare("INSERT INTO pages (slug, title, body, is_sample, updated_at) VALUES (?, ?, ?, ?, ?)");
  for (const [slug, title, body] of pages) s.run(slug, title, body, 1, t);
}

if (empty("faqs")) {
  const faqs = [
    ["چطور سفارش ثبت کنم؟", "محصول را به سبد اضافه کنید، نشانی و روش ارسال را وارد کنید و از طریق درگاه بانکی پرداخت کنید. خرید بدون ثبت‌نام هم ممکن است."],
    ["چطور وضعیت سفارشم را پیگیری کنم؟", "پس از پرداخت، صفحهٔ وضعیت سفارش نمایش داده می‌شود. اگر با حساب کاربری خرید کرده باشید، همهٔ سفارش‌ها در بخش «حساب کاربری» دیده می‌شوند."],
    ["هزینه و زمان ارسال چقدر است؟", "[پیش‌نویس] بر اساس روش‌های ارسال واقعی تکمیل شود."],
    ["آیا امکان بازدید از مزرعه وجود دارد؟", "[پیش‌نویس] شرایط بازدید گردشگری و راه هماهنگی را بنویسید."],
  ];
  const s = db.prepare("INSERT INTO faqs (question, answer, sort_order) VALUES (?, ?, ?)");
  faqs.forEach((f, i) => s.run(f[0], f[1], i));
}

if (empty("testimonials")) {
  const s = db.prepare("INSERT INTO testimonials (name, city, body, is_sample, is_active, sort_order) VALUES (?, ?, ?, 1, 1, ?)");
  s.run("مشتری نمونه", "", "این جای خالی برای نظر واقعی یک مشتری است؛ پس از دریافت نظر واقعی و رضایت مشتری، آن را از پنل جایگزین کنید.", 0);
  s.run("مشتری نمونه", "", "نظرات نمونه با برچسب «متن نمونه» نمایش داده می‌شوند تا با نظر واقعی اشتباه گرفته نشوند.", 1);
}

if (empty("rooms")) {
  // Sample rooms: clearly flagged, with prices only in --demo mode.
  const rooms: [string, string, string, string, number, number, number, number, number, number, number][] = [
    ["garden-room", "اتاق باغ (نمونه)", "اتاق دونفره رو به باغ.", "سرویس بهداشتی اختصاصی\nصبحانهٔ محلی\nپارکینگ", 2, 3, 900000, 1100000, 350000, 1, 2],
    ["family-suite", "سوئیت خانوادگی (نمونه)", "سوئیت دوخوابه برای خانواده.", "دو اتاق خواب\nآشپزخانهٔ کوچک\nسرویس بهداشتی اختصاصی\nپارکینگ", 4, 6, 1800000, 2200000, 400000, 2, 1],
    ["cottage", "کلبهٔ چوبی (نمونه)", "کلبهٔ کوچک دونفره کنار درختان.", "بخاری هیزمی\nایوان\nسرویس بهداشتی اختصاصی", 2, 2, 1300000, 1600000, 0, 1, 1],
  ];
  const s = db.prepare(`INSERT INTO rooms (slug, name, summary, description, amenities, base_guests, max_guests, price_weekday, price_weekend, extra_guest_price,
    min_nights, units, is_active, is_sample, sort_order, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, 1, ?, ?, ?)`);
  rooms.forEach((r, i) => s.run(r[0], r[1], r[2], "[پیش‌نویس] توضیح واقعی اتاق، چیدمان و چشم‌انداز را بنویسید و عکس‌های واقعی بارگذاری کنید.", r[3], r[4], r[5],
    demo ? r[6] : null, demo ? r[7] : null, r[8], r[9], r[10], i, t, t));
}

if (demo && empty("discounts")) {
  db.prepare("INSERT INTO discounts (code, kind, value, min_subtotal, is_active) VALUES ('TEST10', 'percent', 10, 0, 1)").run();
}

db.close();
console.log(`Seed complete${demo ? " (demo prices/stock enabled — for local testing only)" : ""}.`);
