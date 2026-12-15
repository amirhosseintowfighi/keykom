import Link from "next/link";
import { TrackForm } from "@/components/shop/TrackForm";

export const metadata = { title: "پیگیری سفارش", description: "پیگیری وضعیت سفارش با کد سفارش و شمارهٔ موبایل.", robots: { index: false, follow: true } };

export default function TrackPage() {
  return (
    <div className="container" style={{ maxWidth: 480, paddingBlock: "3rem" }}>
      <h1>پیگیری سفارش</h1>
      <p className="muted">کد سفارش در صفحهٔ پایان خرید نمایش داده شده است. اگر با حساب کاربری خرید کرده‌اید، سفارش‌ها در <Link href="/account">حساب کاربری</Link> هم هست.</p>
      <TrackForm />
    </div>
  );
}
