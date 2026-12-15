import Link from "next/link";
import { currentCustomer } from "@/lib/auth/customer";
import { activeShippingMethods } from "@/lib/orders";
import { paymentProvider } from "@/lib/payments";
import { getSettings } from "@/lib/settings";
import { CheckoutForm } from "@/components/cart/CheckoutForm";

export const metadata = { title: "تکمیل سفارش", robots: { index: false } };

export default async function CheckoutPage() {
  const s = getSettings();
  const provider = paymentProvider();
  const customer = await currentCustomer();
  const methods = activeShippingMethods().map(({ id, name, description, cost, free_over }) => ({ id, name, description, cost, free_over }));
  const closed = s.orders_enabled !== "1" || !provider;
  return (
    <div className="container">
      <header className="page-head">
        <ol className="steps" aria-label="مراحل خرید">
          <li><b>۱</b> <Link href="/cart">سبد خرید</Link></li><li aria-current="step"><b>۲</b> نشانی و ارسال</li><li><b>۳</b> پرداخت</li>
        </ol>
        <h1>تکمیل سفارش</h1>
        {!customer && <p className="small">حساب دارید؟ <Link href="/account/login?next=/checkout">وارد شوید</Link> تا سفارش در تاریخچهٔ شما ثبت شود. خرید بدون ثبت‌نام هم ممکن است.</p>}
      </header>
      {closed ? (
        <div className="alert alert-warn" role="status" style={{ marginBottom: "4rem" }}>
          {s.orders_enabled !== "1" ? "ثبت سفارش آنلاین فعلاً غیرفعال است." : "درگاه پرداخت هنوز پیکربندی نشده است."} برای سفارش <Link href="/contact">با ما تماس بگیرید</Link>.
        </div>
      ) : (
        <CheckoutForm methods={methods} providerLabel={provider.label} testMode={provider.isTest}
          defaults={{ fullName: customer?.name ?? "", phone: customer?.phone ?? "", email: customer?.email ?? "" }} />
      )}
    </div>
  );
}
