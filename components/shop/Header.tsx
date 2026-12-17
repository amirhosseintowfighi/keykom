import Link from "next/link";
import { getSettings } from "@/lib/settings";
import { UserIcon } from "@/components/icons";
import { CartBadge, MobileMenu, NavLinks } from "./HeaderClient";

export const NAV = [
  { href: "/", label: "خانه" },
  { href: "/products", label: "محصولات" },
  { href: "/stay", label: "اقامتگاه" },
  { href: "/story", label: "داستان مزرعه" },
  { href: "/faq", label: "پرسش‌های متداول" },
  { href: "/contact", label: "تماس با ما" },
];

export function Header() {
  const s = getSettings();
  return (
    <>
      {s.sample_notice === "1" && (
        <aside className="notice-bar sample" aria-label="اطلاعیهٔ نسخهٔ آزمایشی">
          نسخهٔ آزمایشی: قیمت‌ها، موجودی، تصاویر و برخی متن‌ها نمونه‌اند و هنوز اطلاعات واقعی فروشگاه نیستند.
        </aside>
      )}
      {s.announcement && <aside className="notice-bar" aria-label="اطلاعیه">{s.announcement}</aside>}
      <header className="site-header">
        <div className="container header-inner">
          <Link href="/" className="brand" aria-label={`${s.store_name} — صفحهٔ اصلی`}>
            <span className="logo-mark" aria-hidden="true" />
            <span className="brand-name">{s.store_name}<small>{s.tagline || "مزرعهٔ گردشگری"}</small></span>
          </Link>
          <nav className="main-nav" aria-label="منوی اصلی"><NavLinks links={NAV} /></nav>
          <div className="header-actions">
            <Link href="/products#q" className="icon-btn" aria-label="جست‌وجوی محصولات">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></svg>
            </Link>
            <Link href="/account" className="icon-btn" aria-label="حساب کاربری"><UserIcon /></Link>
            <CartBadge />
            <MobileMenu links={NAV} />
          </div>
        </div>
      </header>
    </>
  );
}
