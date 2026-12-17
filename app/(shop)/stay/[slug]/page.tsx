import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { one } from "@/lib/db";
import { isBookable, roomCalendar, roomImages, stayConfig } from "@/lib/stays";
import { addDays, diffDays, isIso, jMonth, todayTehran } from "@/lib/dates";
import { formatPrice, toFa } from "@/lib/format";
import { mediaUrl } from "@/lib/uploads";
import { getSettings } from "@/lib/settings";
import { RichText, plainText } from "@/lib/content";
import { RoomArt } from "@/components/illustrations";
import { Breadcrumbs } from "@/components/shop/Breadcrumbs";
import { Gallery } from "@/components/shop/Gallery";
import { RoomBooking } from "@/components/stay/RoomBooking";
import { fromPrice } from "@/components/stay/RoomCard";
import type { Room } from "@/lib/types";

type Props = { params: Promise<{ slug: string }>; searchParams: Promise<Record<string, string | undefined>> };
const roomBySlug = (slug: string) => one<Room>("SELECT * FROM rooms WHERE slug = ? AND is_active = 1", slug);

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const r = roomBySlug(decodeURIComponent((await params).slug));
  if (!r) notFound();
  const img = roomImages(r.id)[0];
  const description = r.seo_description || r.summary || plainText(r.description, 160);
  return {
    title: r.seo_title || `${r.name} | اقامتگاه کیکم`, description, alternates: { canonical: `/stay/${r.slug}` },
    openGraph: { title: r.name, description, url: `/stay/${r.slug}`, images: img ? [{ url: mediaUrl(img.file), width: img.width, height: img.height }] : undefined },
    robots: r.is_sample ? { index: false, follow: true } : undefined,
  };
}

export default async function RoomPage({ params, searchParams }: Props) {
  const r = roomBySlug(decodeURIComponent((await params).slug));
  if (!r) notFound();
  const sp = await searchParams;
  const cfg = stayConfig();
  const s = getSettings();
  const today = todayTehran();
  const imgs = roomImages(r.id);
  const okDates = isIso(sp.in) && isIso(sp.out) && sp.in! >= today && diffDays(sp.in!, sp.out!) > 0;
  const initial = roomCalendar(r, jMonth(okDates ? sp.in! : today).first, 72);
  const amenities = r.amenities.split("\n").map((x) => x.trim()).filter(Boolean);
  const price = fromPrice(r);

  return (
    <div className="container" style={{ paddingBottom: "3rem" }}>
      <div className="page-head" style={{ paddingBottom: ".5rem" }}>
        <Breadcrumbs items={[{ name: "اقامتگاه", path: "/stay" }, { name: r.name, path: `/stay/${r.slug}` }]} />
      </div>
      <div className="pdp">
        {imgs.length
          ? <Gallery images={imgs.map((i) => ({ src: mediaUrl(i.file), thumb: mediaUrl(i.file, 600), alt: i.alt || r.name, w: i.width, h: i.height }))} />
          : <div className="gallery-main room-art" role="img" aria-label="تصویرسازی اتاق — عکس واقعی هنوز بارگذاری نشده"><RoomArt /></div>}
        <div className="pdp-info">
          {r.is_sample === 1 && <span className="badge badge-sample">اتاق نمونه — اطلاعات آزمایشی</span>}
          <h1>{r.name}</h1>
          {r.summary && <p className="muted">{r.summary}</p>}
          <div className="pdp-price">{price != null ? <>هر شب از {formatPrice(price)}</> : <span className="price na">قیمت به‌زودی اعلام می‌شود</span>}</div>
          <dl className="spec-list">
            <dt>ظرفیت</dt><dd>{toFa(r.base_guests)} نفر{r.max_guests > r.base_guests ? `، تا ${toFa(r.max_guests)} نفر با هزینهٔ نفر اضافه` : ""}</dd>
            {r.extra_guest_price > 0 && <><dt>نفر اضافه</dt><dd>هر شب {formatPrice(r.extra_guest_price)}</dd></>}
            {r.beds && <><dt>تخت</dt><dd>{r.beds}</dd></>}
            {r.size_label && <><dt>متراژ</dt><dd>{r.size_label}</dd></>}
            {r.price_weekend != null && r.price_weekend !== r.price_weekday && <><dt>شب‌های پنجشنبه و جمعه</dt><dd>{formatPrice(r.price_weekend)}</dd></>}
            <dt>حداقل اقامت</dt><dd>{toFa(r.min_nights)} شب</dd>
            <dt>ورود / خروج</dt><dd>از {toFa(cfg.checkIn)} / تا {toFa(cfg.checkOut)}</dd>
          </dl>
          {amenities.length > 0 && (
            <ul className="amenities" aria-label="امکانات">{amenities.map((a) => <li key={a}>{a}</li>)}</ul>
          )}
        </div>
      </div>

      <section className="panel" aria-labelledby="book-title" id="book">
        <h2 id="book-title">انتخاب تاریخ و رزرو</h2>
        <RoomBooking slug={r.slug} today={today} maxDate={addDays(today, cfg.maxAdvanceDays)} maxGuests={r.max_guests} baseGuests={r.base_guests}
          initial={initial} depositPercent={cfg.depositPercent} enabled={cfg.enabled && isBookable(r)}
          start={{ in: okDates ? sp.in! : "", out: okDates ? sp.out! : "", adults: Math.max(1, Number(sp.adults) || Math.min(2, r.max_guests)), children: Math.max(0, Number(sp.children) || 0) }} />
      </section>

      {r.description && <section className="panel" style={{ marginTop: "1.5rem" }} aria-labelledby="about"><h2 id="about">دربارهٔ اتاق</h2><RichText source={r.description} /></section>}
      {s.stay_policy && <section className="panel" style={{ marginTop: "1.5rem" }} aria-labelledby="policy"><h2 id="policy">قوانین اقامت و لغو</h2><RichText source={s.stay_policy} /></section>}
    </div>
  );
}
