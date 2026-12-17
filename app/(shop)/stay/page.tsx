import Link from "next/link";
import type { Metadata } from "next";
import { activeRooms, isAvailable, isBookable, stayConfig } from "@/lib/stays";
import { addDays, diffDays, faDate, isIso, todayTehran } from "@/lib/dates";
import { getSettings } from "@/lib/settings";
import { RichText } from "@/lib/content";
import { toFa } from "@/lib/format";
import { RoomCard } from "@/components/stay/RoomCard";
import { StaySearch } from "@/components/stay/StaySearch";

export const metadata: Metadata = {
  title: "اقامتگاه و رزرو اتاق",
  description: "رزرو آنلاین اتاق در اقامتگاه مزرعهٔ گردشگری کیکم: انتخاب اتاق، تاریخ و پرداخت.",
  alternates: { canonical: "/stay" },
};

export default async function StayPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const sp = await searchParams;
  const s = getSettings();
  const cfg = stayConfig();
  const today = todayTehran();
  const rooms = activeRooms();
  const hasDates = isIso(sp.in) && isIso(sp.out) && sp.in! >= today && diffDays(sp.in!, sp.out!) > 0;
  const guests = Math.max(1, Number(sp.guests) || 0);
  const list = rooms.map((r) => ({ r, ok: !hasDates || (isBookable(r) && r.max_guests >= guests && isAvailable(r, sp.in!, sp.out!)) }));
  const query = hasDates ? `in=${sp.in}&out=${sp.out}&adults=${guests}` : "";

  return (
    <div className="container" style={{ paddingBottom: "3rem" }}>
      <header className="page-head">
        <h1>اقامتگاه کیکم</h1>
        {s.stay_intro ? <RichText source={s.stay_intro} /> : <p className="muted lead-sm">اتاق را انتخاب کنید، روزهای اقامت را روی تقویم بزنید و رزرو را آنلاین قطعی کنید.</p>}
        <p className="small muted">ورود از ساعت {toFa(cfg.checkIn)}، خروج تا ساعت {toFa(cfg.checkOut)}</p>
      </header>
      {!cfg.enabled && <p className="alert alert-info">رزرو آنلاین فعلاً فعال نیست؛ برای رزرو <Link href="/contact">با ما تماس بگیرید</Link>.</p>}
      <StaySearch today={today} maxDate={addDays(today, cfg.maxAdvanceDays)} checkIn={hasDates ? sp.in! : ""} checkOut={hasDates ? sp.out! : ""} guests={guests} />
      {hasDates && (
        <p className="small" role="status" style={{ marginBlock: "1rem" }}>
          {toFa(list.filter((x) => x.ok).length)} اتاق برای {faDate(sp.in!)} تا {faDate(sp.out!)} ({toFa(diffDays(sp.in!, sp.out!))} شب) خالی است. <Link href="/stay">پاک‌کردن تاریخ‌ها</Link>
        </p>
      )}
      {rooms.length ? (
        <div className="room-grid" style={{ marginTop: "1.5rem" }}>
          {list.filter((x) => x.ok).map(({ r }) => <RoomCard key={r.id} room={r} query={query} headingLevel={2} />)}
          {list.filter((x) => !x.ok).map(({ r }) => <div key={r.id} className="room-off"><RoomCard room={r} headingLevel={2} /><span className="badge">برای این تاریخ‌ها خالی نیست</span></div>)}
        </div>
      ) : (
        <div className="empty"><h2>هنوز اتاقی معرفی نشده است</h2><p className="muted">به‌زودی اتاق‌های اقامتگاه اینجا قرار می‌گیرد.</p><Link href="/contact" className="btn">تماس با ما</Link></div>
      )}
      {s.stay_policy && (
        <section className="panel" style={{ marginTop: "2.5rem" }} aria-labelledby="policy"><h2 id="policy">قوانین اقامت و لغو</h2><RichText source={s.stay_policy} /></section>
      )}
    </div>
  );
}
