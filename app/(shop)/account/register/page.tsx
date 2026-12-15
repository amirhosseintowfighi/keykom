import { redirect } from "next/navigation";
import { currentCustomer } from "@/lib/auth/customer";
import { RegisterForm } from "@/components/shop/AuthForms";

export const metadata = { title: "ساخت حساب", robots: { index: false } };

export default async function RegisterPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  if (await currentCustomer()) redirect("/account");
  const { next } = await searchParams;
  return (
    <div className="container" style={{ maxWidth: 460, paddingBlock: "3rem" }}>
      <h1>ساخت حساب کاربری</h1>
      <p className="muted">با حساب کاربری، سفارش‌های قبلی و وضعیت ارسال را یک‌جا می‌بینید.</p>
      <RegisterForm next={next} />
    </div>
  );
}
