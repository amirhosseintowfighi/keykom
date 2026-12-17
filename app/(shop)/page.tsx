import Link from "next/link";
import { all, one } from "@/lib/db";
import { activeCategories, featuredProducts } from "@/lib/catalog";
import { getSettings } from "@/lib/settings";
import { JsonLd, abs } from "@/lib/seo";
import { toFa } from "@/lib/format";
import type { Banner, Testimonial } from "@/lib/types";
import { CategoryArt, StoryArt } from "@/components/illustrations";
import { ProductCard } from "@/components/shop/ProductCard";
import { RichText } from "@/lib/content";
import { activeRooms } from "@/lib/stays";
import { RoomCard } from "@/components/stay/RoomCard";

const DEFAULT_FEATURES = [
  ["تولید در مزرعهٔ خودمان", "محصولات در مزرعهٔ کیکم آماده و بسته‌بندی می‌شوند؛ نه بازفروشی از واسطه‌ها."],
  ["روش‌های سنتی و ساده", "فرآوری به همان شیوه‌ای که سال‌ها در خانه‌های روستا انجام می‌شده است."],
  ["بسته‌بندی با دقت", "شیشه و بسته‌ها برای سفر طولانی محافظت می‌شوند تا سالم به دستتان برسند."],
  ["خرید امن و پیگیری سفارش", "پرداخت از طریق درگاه بانکی معتبر و پیگیری وضعیت سفارش در حساب کاربری."],
];
function parseFeatures(raw: string) {
  const rows = raw.split("\n").map((l) => l.trim()).filter(Boolean).slice(0, 8).map((l) => {
    const [title, ...rest] = l.split("|");
    return { title: title.trim(), body: rest.join("|").trim() };
  }).filter((f) => f.title);
  return rows.length ? rows : DEFAULT_FEATURES.map(([title, body]) => ({ title, body }));
}

export const metadata = { alternates: { canonical: "/" }, openGraph: { url: "/" } };

export default function Home() {
  const s = getSettings();
  const hero = one<Banner>("SELECT * FROM banners WHERE placement = 'home_hero' AND is_active = 1 ORDER BY sort_order, id LIMIT 1");
  const cats = activeCategories();
  const featured = featuredProducts(4);
  const kinds = cats.map((c) => c.illustration).filter(Boolean) as string[];
  const shelf = kinds.length >= 3 ? kinds.slice(0, 6) : ["vinegar", "dried", "qaraqurut", "rosewater", "sormeh", "basket"];
  const features = parseFeatures(s.home_features);
  const rooms = s.stays_enabled === "1" ? activeRooms().slice(0, 3) : [];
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
            <h1 id="hero-title">{hero?.title || "طعم مزرعه، همان‌طور که هست"}</h1>
            <p className="lead">{hero?.subtitle || "سرکه، میوهٔ خشک، قره‌قروت، گلاب و فرآورده‌های محلی که در مزرعهٔ کیکم و با روش‌های ساده و قدیمی آماده می‌شوند."}</p>
            <div className="hero-actions">
              <Link href={hero?.cta_href || "/products"} className="btn btn-light">{hero?.cta_text || "دیدن محصولات"}</Link>
              <Link href="/story" className="btn btn-ghost">داستان مزرعه</Link>
            </div>
          </div>
          <div className="pantry" aria-hidden="true">
            {[shelf.slice(0, 3), shelf.slice(3, 6)].filter((row) => row.length).map((row, i) => (
              <div key={i} className="pantry-row">
                <div className="pantry-items">
                  {row.map((k, j) => <CategoryArt key={j} kind={k} />)}
                </div>
                <div className="plank" />
              </div>
            ))}
          </div>
        </div>
      </section>

      {cats.length > 0 && (
        <section className="section" aria-labelledby="cats-title">
          <div className="container">
            <div className="section-head">
              <div><h2 id="cats-title">{s.home_cats_title || "از سفرهٔ مزرعه چه می‌خواهید؟"}</h2></div>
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
            <div><h2 id="featured-title">{s.home_featured_title || "محصولات منتخب"}</h2></div>
            <p>{s.home_featured_text || "محصولاتی که این فصل آماده و در دسترس‌اند."}</p>
          </div>
          {featured.length ? (
            <div className="product-grid">{featured.map((p) => <ProductCard key={p.id} p={p} />)}</div>
          ) : (
            <p className="muted">هنوز محصول منتخبی تعیین نشده است.</p>
          )}
        </div>
      </section>

      {rooms.length > 0 && (
        <section className="section" style={{ paddingTop: 0 }} aria-labelledby="stay-title">
          <div className="container">
            <div className="section-head">
              <div><h2 id="stay-title">{s.home_stay_title || "اقامت در کیکم"}</h2><p>{s.home_stay_text || "چند شب را در دل باغ بگذرانید؛ اتاق و تاریخ را انتخاب کنید و آنلاین رزرو کنید."}</p></div>
              <Link href="/stay" className="btn btn-ghost btn-sm">همهٔ اتاق‌ها</Link>
            </div>
            <div className="room-grid">{rooms.map((r) => <RoomCard key={r.id} room={r} />)}</div>
          </div>
        </section>
      )}

      <section className="section" style={{ background: "var(--paper)", borderBlock: "1px solid var(--sand)" }} aria-labelledby="story-title">
        <div className="container split">
          <div className="story-art"><StoryArt /></div>
          <div>
            <h2 id="story-title">{s.home_story_title || "کیکم؛ دری رو به باغ"}</h2>
            {s.home_story_body ? <RichText source={s.home_story_body} /> : null}
            <Link href="/story" className="btn btn-dark" style={{ marginTop: ".5rem" }}>بیشتر بخوانید</Link>
          </div>
        </div>
      </section>

      <section className="section" aria-labelledby="why-title">
        <div className="container">
          <div className="section-head"><div><h2 id="why-title">{s.home_why_title || "ساده، شفاف، از دل مزرعه"}</h2></div></div>
          <ul className="feature-grid">
            {features.map((f, i) => <li key={i} className="feature"><h3>{f.title}</h3>{f.body && <p>{f.body}</p>}</li>)}
          </ul>
        </div>
      </section>

      {quotes.length > 0 && (
        <section className="section" style={{ paddingTop: 0 }} aria-labelledby="quotes-title">
          <div className="container">
            <div className="section-head"><div><h2 id="quotes-title">{s.home_quotes_title || "از کسانی که طعم کیکم را چشیده‌اند"}</h2></div></div>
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
          <dl className="visit-card">
            <div><dt>نشانی</dt><dd>{s.address || "نشانی دقیق را هنگام هماهنگی می‌فرستیم"}</dd></div>
            {s.working_hours ? <div><dt>ساعات پاسخ‌گویی</dt><dd>{s.working_hours}</dd></div> : null}
            {s.phone ? <div><dt>تلفن</dt><dd><a href={`tel:${s.phone}`} dir="ltr">{toFa(s.phone)}</a></dd></div> : null}
          </dl>
          <div>
            <h2 id="visit-title">{s.home_visit_title || "کیکم را از نزدیک ببینید"}</h2>
            <p className="muted">{s.home_visit_text || "کیکم یک مزرعهٔ گردشگری است. اگر دوست دارید باغ‌ها و جایی را که محصولاتتان از آن می‌آید از نزدیک ببینید، برای هماهنگی بازدید با ما در تماس باشید."}</p>
            <div style={{ display: "flex", gap: ".75rem", flexWrap: "wrap" }}>
              <Link href="/contact" className="btn btn-dark">هماهنگی بازدید</Link>
              <Link href="/products" className="btn btn-ghost">دیدن محصولات</Link>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
