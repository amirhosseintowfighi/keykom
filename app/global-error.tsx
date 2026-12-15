"use client";
export default function GlobalError({ reset }: { error: Error; reset: () => void }) {
  return (
    <html lang="fa" dir="rtl"><body style={{ fontFamily: "Tahoma, sans-serif", textAlign: "center", padding: "4rem 1rem" }}>
      <h1>خطای غیرمنتظره</h1><p>لطفاً صفحه را دوباره بارگذاری کنید.</p><button onClick={reset}>تلاش دوباره</button>
    </body></html>
  );
}
