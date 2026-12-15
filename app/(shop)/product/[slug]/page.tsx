import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Link from "next/link";
import { isPurchasable, parseFaqs, productBySlug, productImages, relatedProducts } from "@/lib/catalog";
import { formatPrice, toFa } from "@/lib/format";
import { shippingSummary } from "@/lib/orders";
import { mediaUrl } from "@/lib/uploads";
import { RichText, plainText } from "@/lib/content";
import { JsonLd, abs } from "@/lib/seo";
import { CategoryArt } from "@/components/illustrations";
import { ShieldIcon, TruckIcon, LeafIcon } from "@/components/icons";
import { Breadcrumbs } from "@/components/shop/Breadcrumbs";
import { Gallery } from "@/components/shop/Gallery";
import { AddToCart } from "@/components/shop/AddToCart";
import { ProductCard, Price } from "@/components/shop/ProductCard";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const p = productBySlug(decodeURIComponent((await params).slug));
  if (!p) notFound();
  const imgs = productImages(p.id);
  const description = p.seo_description || p.short_description || plainText(p.description);
  return {
    title: p.seo_title || [p.name, p.weight_label].filter(Boolean).join(" "),
    description,
    alternates: { canonical: `/product/${p.slug}` },
    openGraph: { title: p.name, description, type: "website", url: `/product/${p.slug}`, images: imgs[0] ? [{ url: mediaUrl(imgs[0].file), width: imgs[0].width, height: imgs[0].height }] : undefined },
    robots: p.is_sample ? { index: false, follow: true } : undefined,
  };
}

export default async function ProductPage({ params }: Props) {
  const p = productBySlug(decodeURIComponent((await params).slug));
  if (!p) notFound();
  const imgs = productImages(p.id);
  const faqs = parseFaqs(p.faqs);
  const related = relatedProducts(p);
  const buyable = isPurchasable(p);
  const ship = shippingSummary();

  const ld = {
    "@context": "https://schema.org", "@type": "Product", name: p.name, description: p.short_description || plainText(p.description, 300),
    url: abs(`/product/${p.slug}`), brand: { "@type": "Brand", name: "کیکم" },
    ...(imgs.length ? { image: imgs.map((i) => abs(mediaUrl(i.file))) } : {}),
    ...(p.category_name ? { category: p.category_name } : {}),
    ...(p.price != null && !p.is_sample ? {
      offers: { "@type": "Offer", priceCurrency: "IRR", price: p.price * 10, url: abs(`/product/${p.slug}`),
        availability: p.stock > 0 ? "https://schema.org/InStock" : "https://schema.org/OutOfStock" },
    } : {}),
  };

  return (
    <div className="container">
      {!p.is_sample && <JsonLd data={ld} />}
      <div className="page-head" style={{ paddingBottom: ".5rem" }}>
        <Breadcrumbs items={[{ name: "محصولات", path: "/products" }, ...(p.category_slug ? [{ name: p.category_name!, path: `/category/${p.category_slug}` }] : []), { name: p.name, path: `/product/${p.slug}` }]} />
      </div>
      <div className="pdp">
        {imgs.length ? (
          <Gallery images={imgs.map((i) => ({ src: mediaUrl(i.file), thumb: mediaUrl(i.file, 600), alt: i.alt || p.name, w: i.width, h: i.height }))} />
        ) : (
          <div className="gallery-main" role="img" aria-label={`تصویرسازی ${p.category_name ?? "محصول"} — عکس واقعی محصول هنوز بارگذاری نشده`}>
            <CategoryArt kind={p.illustration} className="illus" />
          </div>
        )}
        <div className="pdp-info">
          <div style={{ display: "flex", gap: ".4rem", flexWrap: "wrap", marginBottom: ".5rem" }}>
            {p.category_slug && <Link href={`/category/${p.category_slug}`} className="badge badge-leaf">{p.category_name}</Link>}
            {p.is_sample === 1 && <span className="badge badge-sample">محصول نمونه — اطلاعات آزمایشی</span>}
          </div>
          <h1>{p.name}</h1>
          {p.short_description && <p className="muted">{p.short_description}</p>}
          <div className="pdp-price"><Price p={p} /></div>
          <dl className="spec-list">
            {p.weight_label && (<><dt>وزن / اندازه</dt><dd>{p.weight_label}</dd></>)}
            <dt>موجودی</dt>
            <dd>{p.stock > 0 ? (p.stock <= 5 ? <span style={{ color: "var(--amber)" }}>فقط {toFa(p.stock)} عدد باقی مانده</span> : "موجود در انبار") : <span className="out">ناموجود</span>}</dd>
            {p.price != null && p.compare_at_price != null && p.compare_at_price > p.price && (<><dt>صرفه‌جویی</dt><dd>{formatPrice(p.compare_at_price - p.price)}</dd></>)}
          </dl>
          {buyable ? (
            <AddToCart id={p.id} name={p.name} max={p.stock} priceLabel={formatPrice(p.price)} />
          ) : (
            <div className="alert alert-info" role="status">
              {p.price == null ? "قیمت این محصول هنوز اعلام نشده است." : "این محصول فعلاً موجود نیست."} برای اطلاع از زمان موجودشدن <Link href="/contact">با ما در تماس باشید</Link>.
            </div>
          )}
          {ship && (
            <p className="ship-note">
              <TruckIcon />
              <span>
                {ship.minCost ? `هزینهٔ ارسال از ${formatPrice(ship.minCost)}` : "ارسال رایگان"}
                {ship.freeOver != null && ship.minCost > 0 && `؛ رایگان برای سفارش‌های بالای ${formatPrice(ship.freeOver)}`}.{" "}
                <Link href="/info/shipping">جزئیات ارسال و مرجوعی</Link>
              </span>
            </p>
          )}
          <div className="trust-row">
            <span><LeafIcon /> تولید مزرعهٔ کیکم</span>
            <span><TruckIcon /> <Link href="/contact">پرسش دربارهٔ محصول</Link></span>
            <span><ShieldIcon /> پرداخت از درگاه بانکی</span>
          </div>
        </div>
      </div>

      <div className="tabs-section">
        <section className="panel" aria-labelledby="desc">
          <h2 id="desc">دربارهٔ محصول</h2>
          {p.description ? <RichText source={p.description} /> : <p className="muted">توضیحات این محصول به‌زودی تکمیل می‌شود.</p>}
        </section>
        <div style={{ display: "grid", gap: "1.5rem", alignContent: "start" }}>
          {p.ingredients && (
            <section className="panel" aria-labelledby="ing"><h2 id="ing">مواد تشکیل‌دهنده</h2><RichText source={p.ingredients} /></section>
          )}
          {p.storage && (
            <section className="panel" aria-labelledby="sto"><h2 id="sto">روش نگهداری</h2><RichText source={p.storage} /></section>
          )}
          {faqs.length > 0 && (
            <section className="panel" aria-labelledby="pfaq">
              <h2 id="pfaq">پرسش‌های متداول</h2>
              {faqs.map((f, i) => <details key={i} className="faq"><summary>{f.q}</summary><div>{f.a}</div></details>)}
            </section>
          )}
        </div>
      </div>

      {related.length > 0 && (
        <section className="section-sm" aria-labelledby="rel">
          <h2 id="rel">محصولات مرتبط</h2>
          <div className="product-grid" style={{ marginTop: "1.25rem" }}>{related.map((r) => <ProductCard key={r.id} p={r} />)}</div>
        </section>
      )}
    </div>
  );
}
