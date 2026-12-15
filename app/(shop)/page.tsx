import Link from "next/link";
import { all, one } from "@/lib/db";
import { activeCategories, featuredProducts } from "@/lib/catalog";
import { getSettings } from "@/lib/settings";
import { JsonLd, abs } from "@/lib/seo";
import { toFa } from "@/lib/format";
import type { Banner, Testimonial } from "@/lib/types";
import { CategoryArt, FarmScene, StoryArt } from "@/components/illustrations";
import { BoxIcon, HandIcon, LeafIcon, ShieldIcon } from "@/components/icons";
import { ProductCard } from "@/components/shop/ProductCard";
import { RichText } from "@/lib/content";

export const metadata = { alternates: { canonical: "/" }, openGraph: { url: "/" } };

export default function Home() {
  const s = getSettings();
  const hero = one<Banner>("SELECT * FROM banners WHERE placement = 'home_hero' AND is_active = 1 ORDER BY sort_order, id LIMIT 1");
  const cats = activeCategories();
  const featured = featuredProducts(4);
  const quotes = all<Testimonial>("SELECT * FROM testimonials WHERE is_active = 1 ORDER BY sort_order, id LIMIT 3");

  return (
    <>
      <JsonLd data={{
        "@context": "https://schema.org", "@type": "Organization", name: s.store_name, url: abs("/"), logo: abs("/icon.png"),
        ...(s.phone ? { telephone: s.phone } : {}), ...(s.email ? { email: s.email } : {}),
        ...(s.instagram || s.telegram ? { sameAs: [s.instagram && `https://instagram.com/${s.instagram}`, s.telegram && `https://t.me/${s.telegram}`].filter(Boolean) } : {}),
      }} />
      <JsonLd data={{
        "@context": "https://schema.org", "@type": "WebSite", name: s.store_name, url: abs("/"),
        potentialAction: { "@type": "SearchAction", target: `${abs("/products")}?q={query}`, "query-input": "required name=query" },
      }} />

      <section className="hero" aria-labelledby="hero-title">
        <div className="container hero-inner">
          <div>
            <span className="eyebrow">{s.tagline || "مزرعهٔ گردشگری کیکم"}</span>
            <h1 id="hero-title">{hero?.title || "طعم مزرعه، همان‌طور که هست"}</h1>
            <p className="lead">{hero?.subtitle || "سرکه، میوهٔ خشک، قره‌قروت، گلاب و فرآورده‌های محلی که در مزرعهٔ کیکم و با روش‌های ساده و قدیمی آماده می‌شوند."}</p>
            <div className="hero-actions">
              <Link href={hero?.cta_href || "/products"} className="btn btn-light">{hero?.cta_text || "دیدن محصولات"}</Link>
              <Link href="/story" className="btn btn-ghost">داستان مزرعه</Link>
            </div>
          </div>
          <div className="hero-art">
            <FarmScene />
            <div className="glass glass-card b"><strong>از درخت تا شیشه</strong>هر محصول با نام و نشان مزرعه</div>
            <div className="glass glass-card a"><strong>{toFa(cats.length)} دستهٔ محصول</strong>برداشت فصلی، بسته‌بندی در مزرعه</div>
          </div>
        </div>
      </section>

      {cats.length > 0 && (
        <section className="section" aria-labelledby="cats-title">
          <div className="container">
            <div className="section-head">
              <div><span className="eyebrow">دسته‌بندی‌ها</span><h2 id="cats-title">از سفرهٔ مزرعه چه می‌خواهید؟</h2></div>
              <Link href="/products" className="btn btn-ghost btn-sm">همهٔ محصولات</Link>
            </div>
            <div className="cat-grid">
              {cats.map((c) => (
                <Link key={c.id} href={`/category/${c.slug}`} className="cat-tile">
                  <CategoryArt kind={c.illustration} />
                  <strong>{c.name}</strong>
                  <span>{c.product_count ? `${toFa(c.product_count)} محصول` : "به‌زودی"}</span>
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}

      <section className="section" style={{ paddingTop: 0 }} aria-labelledby="featured-title">
        <div className="container">
          <div className="section-head">
            <div><span className="eyebrow">منتخب مزرعه</span><h2 id="featured-title">محصولات منتخب</h2></div>
            <p>محصولاتی که این فصل آماده و در دسترس‌اند.</p>
          </div>
          {featured.length ? (
            <div className="product-grid">{featured.map((p) => <ProductCard key={p.id} p={p} />)}</div>
          ) : (
            <p className="muted">هنوز محصول منتخبی تعیین نشده است.</p>
          )}
        </div>
      </section>

      <section className="section" style={{ background: "var(--paper)", borderBlock: "1px solid var(--sand)" }} aria-labelledby="story-title">
        <div className="container split">
          <div className="story-art"><StoryArt /></div>
          <div>
            <span className="eyebrow">داستان ما</span>
            <h2 id="story-title">{s.home_story_title || "کیکم؛ دری رو به باغ"}</h2>
            {s.home_story_body ? <RichText source={s.home_story_body} /> : null}
            <Link href="/story" className="btn btn-dark" style={{ marginTop: ".5rem" }}>بیشتر بخوانید</Link>
          </div>
        </div>
      </section>

      <section className="section" aria-labelledby="why-title">
        <div className="container">
          <div className="section-head"><div><span className="eyebrow">چرا کیکم</span><h2 id="why-title">ساده، شفاف، از دل مزرعه</h2></div></div>
          <div className="feature-grid">
            <div className="feature"><div className="ic"><LeafIcon /></div><h3>تولید در مزرعهٔ خودمان</h3><p>محصولات در مزرعهٔ کیکم آماده و بسته‌بندی می‌شوند؛ نه بازفروشی از واسطه‌ها.</p></div>
            <div className="feature"><div className="ic"><HandIcon /></div><h3>روش‌های سنتی و ساده</h3><p>فرآوری به همان شیوه‌ای که سال‌ها در خانه‌های روستا انجام می‌شده است.</p></div>
            <div className="feature"><div className="ic"><BoxIcon /></div><h3>بسته‌بندی با دقت</h3><p>شیشه و بسته‌ها برای سفر طولانی محافظت می‌شوند تا سالم به دستتان برسند.</p></div>
            <div className="feature"><div className="ic"><ShieldIcon /></div><h3>خرید امن و پیگیری سفارش</h3><p>پرداخت از طریق درگاه بانکی معتبر و پیگیری وضعیت سفارش در حساب کاربری.</p></div>
          </div>
        </div>
      </section>

      {quotes.length > 0 && (
        <section className="section" style={{ paddingTop: 0 }} aria-labelledby="quotes-title">
          <div className="container">
            <div className="section-head"><div><span className="eyebrow">صدای مشتریان</span><h2 id="quotes-title">از کسانی که طعم کیکم را چشیده‌اند</h2></div></div>
            <div className="quote-grid">
              {quotes.map((q) => (
                <figure key={q.id} className="quote">
                  <blockquote>«{q.body}»</blockquote>
                  <figcaption>— {q.name}{q.city ? `، ${q.city}` : ""} {q.is_sample === 1 && <span className="badge badge-sample">متن نمونه، نظر واقعی نیست</span>}</figcaption>
                </figure>
              ))}
            </div>
          </div>
        </section>
      )}

      <section className="section" style={{ paddingTop: 0 }} aria-labelledby="visit-title">
        <div className="container split rev">
          <div className="visit-art" aria-hidden="true"><span className="logo-mark" /></div>
          <div>
            <span className="eyebrow">مزرعهٔ گردشگری</span>
            <h2 id="visit-title">کیکم را از نزدیک ببینید</h2>
            <p className="muted">کیکم فقط یک فروشگاه نیست؛ یک مزرعهٔ گردشگری است. اگر دوست دارید باغ‌ها و جایی را که محصولاتتان از آن می‌آید از نزدیک ببینید، برای هماهنگی بازدید با ما در تماس باشید.</p>
            <div style={{ display: "flex", gap: ".75rem", flexWrap: "wrap" }}>
              <Link href="/contact" className="btn btn-dark">هماهنگی بازدید</Link>
              <Link href="/story" className="btn btn-ghost">دربارهٔ مزرعه</Link>
            </div>
          </div>
        </div>
      </section>

      <section className="section" style={{ paddingTop: 0 }}>
        <div className="container">
          <div className="cta-band">
            <div>
              <h2 style={{ color: "#fff" }}>سهم خودتان را از برداشت این فصل بردارید</h2>
              <p>موجودی بسیاری از محصولات فصلی و محدود است.</p>
            </div>
            <Link href="/products" className="btn btn-light">شروع خرید</Link>
          </div>
        </div>
      </section>
    </>
  );
}
