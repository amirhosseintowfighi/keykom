import { CartView } from "@/components/cart/CartView";
import { shippingSummary } from "@/lib/orders";

export const metadata = { title: "سبد خرید", robots: { index: false } };

export default function CartPage() {
  return (
    <div className="container">
      <header className="page-head">
        <ol className="steps" aria-label="مراحل خرید">
          <li aria-current="step"><b>۱</b> سبد خرید</li><li><b>۲</b> نشانی و ارسال</li><li><b>۳</b> پرداخت</li>
        </ol>
        <h1>سبد خرید</h1>
      </header>
      <CartView freeOver={shippingSummary()?.freeOver ?? null} />
    </div>
  );
}
