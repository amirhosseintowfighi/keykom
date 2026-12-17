import Link from "next/link";
import { all } from "@/lib/db";
import { requireAdmin } from "@/lib/auth/admin";
import { expireStaleBookings } from "@/lib/stays";
import { faDate, todayTehran } from "@/lib/dates";
import { BOOKING_STATUS_LABEL, formatPrice, toFa } from "@/lib/format";
import type { Booking } from "@/lib/types";

export const metadata = { title: "رزروها" };

const VIEWS: Record<string, { label: string; where: string; order?: string }> = {
  upcoming: { label: "پیش رو", where: "status IN ('confirmed','pending_payment') AND check_out >= :today", order: "check_in" },
  arrivals: { label: "ورود امروز", where: "check_in = :today AND status IN ('confirmed','pending_payment','checked_in')", order: "check_in" },
  departures: { label: "خروج امروز", where: "check_out = :today AND status IN ('checked_in','confirmed')", order: "check_in" },
  inhouse: { label: "در اقامت", where: "status = 'checked_in'", order: "check_out" },
  requests: { label: "درخواست لغو", where: "cancel_requested = 1 AND status NOT IN ('cancelled','completed')" },
  all: { label: "همه", where: "1 = 1" },
};

export default async function AdminBookings({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  await requireAdmin("stays");
  expireStaleBookings();
  const sp = await searchParams;
  const view = VIEWS[sp.view ?? ""] ? sp.view! : "upcoming";
  const today = todayTehran();
  const where = [VIEWS[view].where.replaceAll(":today", "?")];
  const args: (string | number)[] = VIEWS[view].where.includes(":today") ? Array(VIEWS[view].where.split(":today").length - 1).fill(today) : [];
  if (sp.status && BOOKING_STATUS_LABEL[sp.status]) { where.push("status = ?"); args.push(sp.status); }
  if (sp.room && /^\d+$/.test(sp.room)) { where.push("room_id = ?"); args.push(Number(sp.room)); }
  if (sp.q) { const like = `%${sp.q.slice(0, 60)}%`; where.push("(code LIKE ? OR full_name LIKE ? OR phone LIKE ?)"); args.push(like, like, like); }
  const rows = all<Booking>(`SELECT * FROM bookings WHERE ${where.join(" AND ")} ORDER BY ${VIEWS[view].order ?? "created_at DESC"} LIMIT 300`, ...args);
  const rooms = all<{ id: number; name: string }>("SELECT id, name FROM rooms ORDER BY sort_order, id");
  const counts = Object.fromEntries(Object.entries(VIEWS).filter(([k]) => k !== "all").map(([k, v]) => [k,
    all<{ n: number }>(`SELECT COUNT(*) AS n FROM bookings WHERE ${v.where.replaceAll(":today", "?")}`, ...Array(v.where.split(":today").length - 1).fill(today))[0].n]));

  return (
    <>
      <div className="admin-top">
        <h1>رزروها</h1>
        <div className="row-actions"><Link href="/admin/bookings/calendar" className="btn btn-ghost">تقویم اشغال</Link><Link href="/admin/bookings/new" className="btn">ثبت رزرو دستی</Link></div>
      </div>
      <nav className="tabs" aria-label="نمای رزروها">
        {Object.entries(VIEWS).map(([k, v]) => (
          <Link key={k} href={`?view=${k}`} aria-current={view === k ? "page" : undefined}>{v.label}{counts[k] ? <span className="count"> {toFa(counts[k])}</span> : null}</Link>
        ))}
      </nav>
      <form className="toolbar" method="get">
        <input type="hidden" name="view" value={view} />
        <input name="q" className="input" defaultValue={sp.q} placeholder="کد، نام یا موبایل" style={{ maxWidth: 240 }} aria-label="جست‌وجو" />
        <select name="room" className="select" defaultValue={sp.room ?? ""} aria-label="اتاق" style={{ maxWidth: 200 }}>
          <option value="">همهٔ اتاق‌ها</option>{rooms.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}
        </select>
        <select name="status" className="select" defaultValue={sp.status ?? ""} aria-label="وضعیت" style={{ maxWidth: 200 }}>
          <option value="">همهٔ وضعیت‌ها</option>{Object.entries(BOOKING_STATUS_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </select>
        <button className="btn btn-dark btn-sm">اعمال فیلتر</button>
      </form>
      <div className="table-wrap">
        <table className="table">
          <thead><tr><th>کد</th><th>مهمان</th><th>اتاق</th><th>ورود</th><th>خروج</th><th>نفر</th><th>مبلغ</th><th>وضعیت</th></tr></thead>
          <tbody>
            {rows.map((b) => (
              <tr key={b.id}>
                <td><Link href={`/admin/bookings/${b.id}`} className="ltr">{b.code}</Link></td>
                <td>{b.full_name}<div className="small muted ltr">{toFa(b.phone)}</div></td>
                <td>{b.room_name}</td>
                <td>{faDate(b.check_in, "short")}</td><td>{faDate(b.check_out, "short")}</td>
                <td className="num">{toFa(b.adults + b.children)}</td>
                <td className="num">{formatPrice(b.total)}{b.paid_amount < b.total && b.paid_amount > 0 && <div className="small muted">پرداخت‌شده {formatPrice(b.paid_amount)}</div>}</td>
                <td>{BOOKING_STATUS_LABEL[b.status]} {b.cancel_requested === 1 && <span className="badge badge-rose">درخواست لغو</span>} {b.source === "admin" && <span className="badge">دستی</span>}</td>
              </tr>
            ))}
            {!rows.length && <tr><td colSpan={8} className="muted">رزروی پیدا نشد.</td></tr>}
          </tbody>
        </table>
      </div>
    </>
  );
}
