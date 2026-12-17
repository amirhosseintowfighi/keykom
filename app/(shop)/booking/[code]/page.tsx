import Link from "next/link";
import { notFound } from "next/navigation";
import { timingSafeEqual } from "node:crypto";
import { currentCustomer } from "@/lib/auth/customer";
import { bookingByCode, stayConfig } from "@/lib/stays";
import { faDate } from "@/lib/dates";
import { BOOKING_STATUS_LABEL, formatDate, formatPrice, toFa } from "@/lib/format";
import { getSettings } from "@/lib/settings";
import { CancelRequest } from "@/components/stay/CancelRequest";

export const metadata = { title: "وضعیت رزرو", robots: { index: false } };

function tokenOk(a: string, b: string) {
  const x = Buffer.from(a), y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
}

export default async function BookingPage({ params, searchParams }: { params: Promise<{ code: string }>; searchParams: Promise<{ t?: string }> }) {
  const b = bookingByCode((await params).code);
  if (!b) notFound();
  const { t } = await searchParams;
  const c = await currentCustomer();
  if (!((t && tokenOk(t, b.access_token)) || (c && b.customer_id === c.id))) notFound();
  const cfg = stayConfig();
  const s = getSettings();
  const due = b.total - b.paid_amount;

  return (
    <div className="container" style={{ maxWidth: 820, paddingBottom: "3rem" }}>
      <header className="page-head">
        {b.status === "confirmed" || b.status === "checked_in" || b.status === "completed" ? (
          <div className="alert alert-success" role="status"><strong>رزرو شما قطعی شد.</strong> کد رزرو را نگه دارید؛ هنگام ورود آن را اعلام کنید.</div>
        ) : b.status === "payment_failed" ? (
          <div className="alert alert-error" role="alert"><strong>پرداخت انجام نشد و رزرو ثبت نشد.</strong> اگر مبلغی کسر شده، طی ۷۲ ساعت از سوی بانک بازمی‌گردد. <Link href={b.room_id ? "/stay" : "/stay"}>تلاش دوباره</Link></div>
        ) : b.status === "cancelled" ? (
          <div className="alert alert-warn" role="status">این رزرو لغو شده است.{b.cancel_reason && ` ${b.cancel_reason}`}</div>
        ) : b.status === "no_show" ? (
          <div className="alert alert-warn" role="status">این رزرو به‌دلیل عدم حضور بسته شده است.</div>
        ) : (
          <div className="alert alert-info" role="status">این رزرو در انتظار پرداخت است.</div>
        )}
        <h1 style={{ marginTop: "1.25rem" }}>رزرو <span className="ltr">{b.code}</span></h1>
        <p className="muted">ثبت‌شده در {formatDate(b.created_at)}، وضعیت: <strong>{BOOKING_STATUS_LABEL[b.status]}</strong>
          {b.payment_ref && <>، کد پیگیری پرداخت: <span className="ltr">{toFa(b.payment_ref)}</span></>}</p>
      </header>
      <div className="panel">
        <dl className="spec-list" style={{ margin: 0 }}>
          <dt>اتاق</dt><dd>{b.room_name}</dd>
          <dt>ورود</dt><dd>{faDate(b.check_in, "weekday")} از ساعت {toFa(cfg.checkIn)}</dd>
          <dt>خروج</dt><dd>{faDate(b.check_out, "weekday")} تا ساعت {toFa(cfg.checkOut)}</dd>
          <dt>مدت</dt><dd>{toFa(b.nights)} شب</dd>
          <dt>مهمان</dt><dd>{toFa(b.adults)} بزرگسال{b.children ? `، ${toFa(b.children)} کودک` : ""}</dd>
          <dt>به نام</dt><dd>{b.full_name}</dd>
        </dl>
        <div style={{ maxWidth: 360, marginInlineStart: "auto", marginTop: "1rem" }}>
          <div className="sum-row"><span>اقامت</span><span>{formatPrice(b.nights_total)}</span></div>
          {b.extra_total > 0 && <div className="sum-row"><span>نفر اضافه</span><span>{formatPrice(b.extra_total)}</span></div>}
          {b.discount_amount > 0 && <div className="sum-row"><span>تخفیف</span><span>−{formatPrice(b.discount_amount)}</span></div>}
          <div className="sum-row total"><span>جمع کل</span><span>{formatPrice(b.total)}</span></div>
          <div className="sum-row"><span>پرداخت‌شده</span><span>{formatPrice(b.paid_amount)}</span></div>
          {b.paid_amount > 0 && due > 0 && <div className="sum-row"><span>قابل پرداخت هنگام ورود</span><strong>{formatPrice(due)}</strong></div>}
          {b.refund_amount > 0 && <div className="sum-row"><span>بازپرداخت‌شده</span><span>{formatPrice(b.refund_amount)}</span></div>}
        </div>
        {s.address && <p className="small muted" style={{ marginTop: "1rem" }}>نشانی: {s.address}{s.phone && <>، تلفن: <a href={`tel:${s.phone}`} className="ltr">{toFa(s.phone)}</a></>}</p>}
      </div>
      {b.status === "confirmed" && (
        <section className="panel" style={{ marginTop: "1.5rem" }} aria-labelledby="cx">
          <h2 id="cx">لغو رزرو</h2>
          {b.cancel_requested ? <p className="alert alert-info small">درخواست لغو شما ثبت شده و در حال بررسی است.</p>
            : <CancelRequest code={b.code} token={t ?? ""} />}
          <p className="small muted">مبلغ بازگشتی طبق <Link href="/stay#policy">قوانین لغو</Link> محاسبه و به همان حساب پرداخت‌کننده واریز می‌شود.</p>
        </section>
      )}
      <p style={{ marginTop: "1.5rem" }}><Link href="/stay" className="btn btn-ghost">بازگشت به اقامتگاه</Link></p>
    </div>
  );
}
