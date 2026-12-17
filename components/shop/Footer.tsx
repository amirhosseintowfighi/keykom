import Link from "next/link";
import { getSettings } from "@/lib/settings";
import { toFa } from "@/lib/format";
import { MadeBy } from "./MadeBy";
import { activeCategories } from "@/lib/catalog";

export function Footer() {
  const s = getSettings();
  const cats = activeCategories();
  const year = new Intl.DateTimeFormat("fa-IR-u-ca-persian", { year: "numeric" }).format(new Date());
  return (
    <footer className="site-footer">
      <div className="container footer-grid">
        <div className="brand-col">
          <span className="logo" role="img" aria-label={s.store_name} />
          {s.tagline && <p className="small" style={{ marginTop: "1rem" }}>{s.tagline}</p>}
        </div>
        <div>
          <h2>محصولات مزرعه</h2>
          <ul>
            {cats.map((c) => <li key={c.id}><Link href={`/category/${c.slug}`}>{c.name}</Link></li>)}
            <li><Link href="/products">همهٔ محصولات</Link></li>
          </ul>
        </div>
        <div>
          <h2>راهنما</h2>
          <ul>
            <li><Link href="/stay">اقامتگاه و رزرو</Link></li>
            <li><Link href="/story">داستان مزرعه</Link></li>
            <li><Link href="/info/shipping">قوانین خرید و ارسال</Link></li>
            <li><Link href="/info/privacy">حریم خصوصی</Link></li>
            <li><Link href="/info/terms">شرایط استفاده</Link></li>
            <li><Link href="/faq">پرسش‌های متداول</Link></li>
          </ul>
        </div>
        <div>
          <h2>خرید و ارتباط</h2>
          <ul>
            <li><Link href="/track">پیگیری سفارش و رزرو</Link></li>
            <li><Link href="/account">حساب کاربری</Link></li>
            {s.phone && <li>تلفن: <a href={`tel:${s.phone.replace(/[^\d+]/g, "")}`} className="ltr">{toFa(s.phone)}</a></li>}
            {s.email && <li>ایمیل: <a href={`mailto:${s.email}`} className="ltr">{s.email}</a></li>}
            {s.address && <li>{s.address}</li>}
            {s.instagram && <li><a href={`https://instagram.com/${encodeURIComponent(s.instagram)}`} rel="noopener noreferrer" target="_blank">اینستاگرام</a></li>}
            {s.telegram && <li><a href={`https://t.me/${encodeURIComponent(s.telegram)}`} rel="noopener noreferrer" target="_blank">تلگرام</a></li>}
            <li><Link href="/contact">فرم تماس</Link></li>
          </ul>
          {s.enamad_url && /^https:\/\/trustseal\.enamad\.ir\//.test(s.enamad_url) && (
            <p className="small" style={{ marginTop: ".75rem" }}><a href={s.enamad_url} target="_blank" rel="noopener noreferrer">نماد اعتماد الکترونیکی</a></p>
          )}
        </div>
      </div>
      <div className="container footer-bottom">
        <span>© {year} {s.store_name}. همهٔ حقوق محفوظ است.</span>
        <MadeBy />
      </div>
    </footer>
  );
}
