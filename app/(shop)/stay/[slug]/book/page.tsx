import Link from "next/link";
import { notFound } from "next/navigation";
import { one } from "@/lib/db";
import { currentCustomer } from "@/lib/auth/customer";
import { expireStaleBookings, quoteStay, stayConfig } from "@/lib/stays";
import { faDate } from "@/lib/dates";
import { toFa } from "@/lib/format";
import { paymentProvider } from "@/lib/payments";
import { BookingForm } from "@/components/stay/BookingForm";
import type { Room } from "@/lib/types";

export const metadata = { title: "تکمیل رزرو", robots: { index: false } };

export default async function BookPage({ params, searchParams }: { params: Promise<{ slug: string }>; searchParams: Promise<Record<string, string | undefined>> }) {
  const r = one<Room>("SELECT * FROM rooms WHERE slug = ? AND is_active = 1", decodeURIComponent((await params).slug));
  if (!r) notFound();
  const sp = await searchParams;
  const req = { checkIn: sp.in ?? "", checkOut: sp.out ?? "", adults: Math.max(1, Number(sp.adults) || 1), children: Math.max(0, Number(sp.children) || 0) };
  expireStaleBookings();
  const q = quoteStay(r, req);
  const cfg = stayConfig();
  const provider = paymentProvider();
  const c = await currentCustomer();
  const back = `/stay/${r.slug}?in=${req.checkIn}&out=${req.checkOut}&adults=${req.adults}&children=${req.children}#book`;

  return (
    <div className="container" style={{ paddingBottom: "3rem" }}>
      <header className="page-head">
        <h1>تکمیل رزرو</h1>
        <p className="muted">{r.name}{q.ok && <>، {faDate(req.checkIn)} تا {faDate(req.checkOut)}، {toFa(q.nights.length)} شب، {toFa(req.adults + req.children)} نفر</>}</p>
      </header>
      {!q.ok ? (
        <div className="empty"><h2>این تاریخ‌ها قابل رزرو نیست</h2><p className="muted">{q.error}</p><Link href={back} className="btn">انتخاب تاریخ دیگر</Link></div>
      ) : !cfg.enabled || !provider ? (
        <div className="empty"><h2>رزرو آنلاین فعلاً فعال نیست</h2><p className="muted">برای رزرو این تاریخ‌ها با ما تماس بگیرید.</p><Link href="/contact" className="btn">تماس با ما</Link></div>
      ) : (
        <BookingForm slug={r.slug} req={req} back={back} testMode={provider.isTest} providerLabel={provider.label} depositPercent={cfg.depositPercent}
          defaults={{ fullName: c?.name ?? "", phone: c?.phone ?? "" }}
          quote={{ nights: q.nights.map((n) => ({ date: n.date, price: n.price, label: n.label })), nightsTotal: q.nightsTotal, extraGuests: q.extraGuests, extraTotal: q.extraTotal, total: q.total, payNow: q.payNow }} />
      )}
    </div>
  );
}
