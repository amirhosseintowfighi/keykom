import Link from "next/link";
import { redirect } from "next/navigation";
import { currentCustomer } from "@/lib/auth/customer";
import { LoginForm } from "@/components/shop/AuthForms";

export const metadata = { title: "ورود به حساب", robots: { index: false } };

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  if (await currentCustomer()) redirect("/account");
  const { next } = await searchParams;
  return (
    <div className="container" style={{ maxWidth: 460, paddingBlock: "3rem" }}>
      <h1>ورود به حساب</h1>
      <LoginForm next={next} />
      <p className="small muted" style={{ marginTop: "1rem" }}>بدون ثبت‌نام خرید کرده‌اید؟ <Link href="/track">پیگیری سفارش با کد سفارش</Link></p>
    </div>
  );
}
