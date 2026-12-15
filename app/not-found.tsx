import Link from "next/link";
import { LostDoor } from "@/components/illustrations";

export const metadata = { title: "صفحه پیدا نشد", robots: { index: false } };

export default function NotFound() {
  return (
    <main id="main" className="status-page">
      <div>
        <LostDoor />
        <h1>این در به جایی باز نمی‌شود</h1>
        <p className="muted">صفحه‌ای که دنبالش بودید پیدا نشد؛ شاید جابه‌جا یا حذف شده باشد.</p>
        <div style={{ display: "flex", gap: ".75rem", justifyContent: "center", flexWrap: "wrap" }}>
          <Link href="/" className="btn">صفحهٔ اصلی</Link>
          <Link href="/products" className="btn btn-ghost">محصولات</Link>
        </div>
      </div>
    </main>
  );
}
