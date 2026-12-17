import Link from "next/link";
import Image from "next/image";
import { RoomArt } from "@/components/illustrations";
import { formatPrice, toFa } from "@/lib/format";
import { mediaUrl } from "@/lib/uploads";
import type { Room } from "@/lib/types";

export function fromPrice(r: Pick<Room, "price_weekday" | "price_weekend">) {
  const xs = [r.price_weekday, r.price_weekend].filter((x): x is number => x != null && x > 0);
  return xs.length ? Math.min(...xs) : null;
}

export function RoomCard({ room, query, headingLevel = 3 }: { room: Room & { image_file: string | null }; query?: string; headingLevel?: 2 | 3 }) {
  const H = `h${headingLevel}` as "h2" | "h3";
  const price = fromPrice(room);
  const href = `/stay/${room.slug}${query ? `?${query}` : ""}`;
  return (
    <article className="room-card">
      <div className="room-media">
        {room.is_sample === 1 && <span className="badge badge-sample">نمونه</span>}
        {room.image_file
          ? <Image src={mediaUrl(room.image_file, 600)} alt="" width={600} height={450} sizes="(max-width: 600px) 100vw, 400px" unoptimized />
          : <RoomArt />}
      </div>
      <div className="room-body">
        <H><Link href={href}>{room.name}</Link></H>
        {room.summary && <p className="muted small">{room.summary}</p>}
        <p className="room-meta">تا {toFa(room.max_guests)} نفر{room.beds ? `، ${room.beds}` : ""}{room.size_label ? `، ${room.size_label}` : ""}</p>
        <div className="room-foot">
          {price != null ? <span className="price">هر شب از {formatPrice(price)}</span> : <span className="price na">قیمت به‌زودی</span>}
          <Link href={href} className="btn btn-sm" tabIndex={-1} aria-hidden="true">انتخاب تاریخ</Link>
        </div>
      </div>
    </article>
  );
}
