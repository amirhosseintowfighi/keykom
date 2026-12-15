"use client";
import Link from "next/link";

export default function ErrorPage({ reset }: { error: Error; reset: () => void }) {
  return (
    <main id="main" className="status-page">
      <div>
        <h1>مشکلی پیش آمد</h1>
        <p className="muted">درخواست شما انجام نشد. لطفاً دوباره تلاش کنید؛ اگر مشکل ادامه داشت با ما تماس بگیرید.</p>
        <div style={{ display: "flex", gap: ".75rem", justifyContent: "center" }}>
          <button className="btn" onClick={reset}>تلاش دوباره</button>
          <Link href="/" className="btn btn-ghost">صفحهٔ اصلی</Link>
        </div>
      </div>
    </main>
  );
}
