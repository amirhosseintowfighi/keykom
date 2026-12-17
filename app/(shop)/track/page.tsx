import Link from "next/link";
import { TrackForm } from "@/components/shop/TrackForm";

export const metadata = { title: "پیگیری سفارش و رزرو", description: "پیگیری وضعیت سفارش یا رزرو اقامتگاه با کد و شمارهٔ موبایل.", robots: { index: false, follow: true } };

export default function TrackPage() {
  return (
    <div className="container" style={{ maxWidth: 480, paddingBlock: "3rem" }}>
      <h1>پیگیری سفارش و رزرو</h1>
      <p className="muted">کد سفارش (KK-…) یا کد رزرو اقامتگاه (ST-…) را همراه با شمارهٔ موبایلی که ثبت کرده‌اید وارد کنید. اگر با حساب کاربری خرید کرده‌اید، سفارش‌ها و رزروها در <Link href="/account">حساب کاربری</Link> هم هست.</p>
      <TrackForm />
    </div>
  );
}
