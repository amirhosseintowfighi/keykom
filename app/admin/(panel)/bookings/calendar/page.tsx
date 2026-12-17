import Link from "next/link";
import { all } from "@/lib/db";
import { requireAdmin } from "@/lib/auth/admin";
import { addDays, faDate, isIso, jParts, nightsOf, parseIso, todayTehran } from "@/lib/dates";
import { toFa } from "@/lib/format";
import type { Booking, Room, RoomBlock } from "@/lib/types";

export const metadata = { title: "تقویم اشغال" };
const DAYS = 21;
const WD = ["ی", "د", "س", "چ", "پ", "ج", "ش"];

export default async function OccupancyCalendar({ searchParams }: { searchParams: Promise<{ from?: string }> }) {
  await requireAdmin("stays");
  const today = todayTehran();
  const sp = await searchParams;
  const from = isIso(sp.from) ? sp.from! : today;
  const to = addDays(from, DAYS);
  const days = nightsOf(from, to);
  const rooms = all<Room>("SELECT * FROM rooms ORDER BY sort_order, id");
  const bookings = all<Booking>(`SELECT * FROM bookings WHERE check_in < ? AND check_out > ?
    AND (status IN ('confirmed','checked_in','completed') OR (status = 'pending_payment' AND (hold_until IS NULL OR hold_until > ?)))`, to, from, Date.now());
  const blocks = all<RoomBlock>("SELECT * FROM room_blocks WHERE starts_on < ? AND ends_on >= ?", to, from);

  return (
    <>
      <div className="admin-top">
        <h1>تقویم اشغال</h1>
        <div className="row-actions">
          <Link href={`?from=${addDays(from, -7)}`} className="btn btn-ghost btn-sm">هفتهٔ قبل</Link>
          <Link href="?" className="btn btn-ghost btn-sm">امروز</Link>
          <Link href={`?from=${addDays(from, 7)}`} className="btn btn-ghost btn-sm">هفتهٔ بعد</Link>
          <Link href="/admin/bookings" className="btn btn-ghost btn-sm">فهرست رزروها</Link>
        </div>
      </div>
      <p className="small muted">{faDate(from)} تا {faDate(addDays(to, -1))}. هر خانه یک شب است؛ خانهٔ خالی را بزنید تا رزرو دستی از آن شب ثبت شود.</p>
      <div className="table-wrap occ-wrap">
        <table className="table occ">
          <thead>
            <tr><th scope="col">اتاق</th>{days.map((d) => (
              <th key={d} scope="col" className={`${d === today ? "is-today" : ""}${[4, 5].includes(parseIso(d)!.getUTCDay()) ? " is-weekend" : ""}`}>
                <span className="small">{WD[parseIso(d)!.getUTCDay()]}</span><br />{toFa(jParts(d).d)}
              </th>
            ))}</tr>
          </thead>
          <tbody>
            {rooms.map((r) => (
              <tr key={r.id}>
                <th scope="row"><Link href={`/admin/rooms/${r.id}`}>{r.name}</Link>{r.units > 1 && <span className="small muted"> ×{toFa(r.units)}</span>}</th>
                {days.map((d) => {
                  const closed = blocks.find((b) => (b.room_id == null || b.room_id === r.id) && d >= b.starts_on && d <= b.ends_on);
                  const here = bookings.filter((b) => b.room_id === r.id && b.check_in <= d && b.check_out > d);
                  if (closed) return <td key={d} className="occ-closed" title={closed.reason || "بسته"}>بسته</td>;
                  if (!here.length) return <td key={d}><Link href={`/admin/bookings/new?room=${r.id}&in=${d}`} className="occ-free" aria-label={`رزرو ${r.name} از ${faDate(d)}`} /></td>;
                  const first = here[0];
                  return (
                    <td key={d} className={`occ-busy${here.length < r.units ? " occ-part" : ""}${first.status === "pending_payment" ? " occ-pending" : ""}`}>
                      <Link href={`/admin/bookings/${first.id}`} title={`${first.full_name} — ${first.code}`}>
                        {first.check_in === d || d === from ? first.full_name.split(" ")[0] : ""}{r.units > 1 ? ` ${toFa(here.length)}/${toFa(r.units)}` : ""}
                      </Link>
                    </td>
                  );
                })}
              </tr>
            ))}
            {!rooms.length && <tr><td colSpan={DAYS + 1} className="muted">اتاقی تعریف نشده است.</td></tr>}
          </tbody>
        </table>
      </div>
      <p className="small muted occ-legend"><span className="occ-busy">رزرو قطعی</span> <span className="occ-pending">در انتظار پرداخت</span> <span className="occ-closed">بسته</span></p>
    </>
  );
}
