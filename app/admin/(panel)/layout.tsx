import Link from "next/link";
import { redirect } from "next/navigation";
import { can, currentAdmin, ROLE_LABEL, type Permission } from "@/lib/auth/admin";
import { AdminNav } from "@/components/admin/AdminNav";
import { adminLogout } from "../actions";

export const metadata = { title: { default: "پنل مدیریت", template: "%s | پنل مدیریت کیکم" }, robots: { index: false, follow: false } };

const LINKS: { href: string; label: string; perm: Permission }[] = [
  { href: "/admin", label: "داشبورد", perm: "dashboard" },
  { href: "/admin/orders", label: "سفارش‌ها", perm: "orders" },
  { href: "/admin/bookings", label: "رزروها", perm: "stays" },
  { href: "/admin/rooms", label: "اتاق‌ها و قیمت‌ها", perm: "stays" },
  { href: "/admin/products", label: "محصولات", perm: "products" },
  { href: "/admin/categories", label: "دسته‌بندی‌ها", perm: "categories" },
  { href: "/admin/customers", label: "مشتریان", perm: "customers" },
  { href: "/admin/discounts", label: "کدهای تخفیف", perm: "discounts" },
  { href: "/admin/shipping", label: "روش‌های ارسال", perm: "shipping" },
  { href: "/admin/pages", label: "صفحات محتوایی", perm: "content" },
  { href: "/admin/banners", label: "بنرها", perm: "content" },
  { href: "/admin/testimonials", label: "نظرات مشتریان", perm: "content" },
  { href: "/admin/faqs", label: "پرسش‌های متداول", perm: "content" },
  { href: "/admin/messages", label: "پیام‌های تماس", perm: "messages" },
  { href: "/admin/settings", label: "تنظیمات سایت", perm: "settings" },
  { href: "/admin/users", label: "کاربران پنل", perm: "users" },
  { href: "/admin/profile", label: "حساب من", perm: "dashboard" },
];

export default async function PanelLayout({ children }: { children: React.ReactNode }) {
  const me = await currentAdmin();
  if (!me) redirect("/admin/login");
  return (
    <div className="admin">
      <aside className="admin-side">
        <Link href="/admin" className="brand"><span className="logo-mark" style={{ width: 44 }} aria-hidden="true" /><span className="brand-name">کیکم<small>پنل مدیریت</small></span></Link>
        <AdminNav links={LINKS.filter((l) => can(me.role, l.perm))} />
        <div className="small" style={{ marginTop: "1.5rem", color: "rgb(246 241 231 / 70%)" }}>
          {me.name}، {ROLE_LABEL[me.role]}
          <form action={adminLogout} style={{ marginTop: ".5rem" }}><button className="btn btn-light btn-sm">خروج</button></form>
          <Link href="/" style={{ display: "inline-block", marginTop: ".75rem", color: "inherit" }}>مشاهدهٔ فروشگاه ↗</Link>
        </div>
      </aside>
      <main className="admin-main" id="main">{children}</main>
    </div>
  );
}
