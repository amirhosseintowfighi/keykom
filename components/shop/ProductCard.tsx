import Link from "next/link";
import Image from "next/image";
import { CategoryArt } from "@/components/illustrations";
import { formatPrice } from "@/lib/format";
import { isPurchasable } from "@/lib/catalog";
import { mediaUrl } from "@/lib/uploads";
import type { ProductWithMeta } from "@/lib/types";
import { AddToCart } from "./AddToCart";

export function Price({ p }: { p: Pick<ProductWithMeta, "price" | "compare_at_price"> }) {
  if (p.price == null) return <span className="price na">قیمت به‌زودی اعلام می‌شود</span>;
  return (
    <span className="price">
      {formatPrice(p.price)}
      {p.compare_at_price != null && p.compare_at_price > p.price && <del aria-label="قیمت قبلی">{formatPrice(p.compare_at_price)}</del>}
    </span>
  );
}

export function ProductCard({ p, headingLevel = 3 }: { p: ProductWithMeta; headingLevel?: 2 | 3 }) {
  const H = `h${headingLevel}` as "h2" | "h3";
  const buyable = isPurchasable(p);
  return (
    <article className="product-card">
      <div className="product-media">
        <div className="product-badges">
          {p.is_sample === 1 && <span className="badge badge-sample">نمونه</span>}
          {p.stock <= 0 && <span className="badge badge-danger">ناموجود</span>}
          {p.compare_at_price != null && p.price != null && p.compare_at_price > p.price && <span className="badge badge-rose">تخفیف</span>}
        </div>
        {p.image_file ? (
          <Image src={mediaUrl(p.image_file, 600)} alt={p.image_alt || p.name} width={600} height={600} sizes="(max-width: 600px) 100vw, 300px" unoptimized />
        ) : (
          <CategoryArt kind={p.illustration} className="illus" />
        )}
      </div>
      <div className="product-body">
        {p.category_name && <span className="product-meta">{p.category_name}{p.weight_label ? ` · ${p.weight_label}` : ""}</span>}
        <H><Link href={`/product/${p.slug}`}>{p.name}</Link></H>
        <div className="product-foot">
          <Price p={p} />
          {buyable ? <AddToCart id={p.id} name={p.name} max={p.stock} compact /> : p.stock <= 0 ? <span className="out">ناموجود</span> : null}
        </div>
      </div>
    </article>
  );
}
