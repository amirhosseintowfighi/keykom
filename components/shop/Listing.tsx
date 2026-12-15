import Link from "next/link";
import { activeCategories, listProducts, SORTS, type SortKey } from "@/lib/catalog";
import { toEn, toFa } from "@/lib/format";
import type { Category } from "@/lib/types";
import { SearchIcon } from "@/components/icons";
import { EmptyBasket } from "@/components/illustrations";
import { ProductCard } from "./ProductCard";
import { Breadcrumbs } from "./Breadcrumbs";

export type SP = Record<string, string | string[] | undefined>;
const str = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";

export function parseListParams(sp: SP) {
  const q = str(sp.q).trim().slice(0, 80);
  const sortRaw = str(sp.sort);
  const sort = (sortRaw in SORTS ? sortRaw : "newest") as SortKey;
  const page = Math.max(1, Number.parseInt(toEn(str(sp.page)), 10) || 1);
  const inStock = str(sp.stock) === "1";
  return { q, sort, page, inStock };
}

export function listingMeta(basePath: string, sp: SP) {
  const { q, page, sort, inStock } = parseListParams(sp);
  const filtered = Boolean(q) || sort !== "newest" || inStock;
  return {
    alternates: { canonical: page > 1 && !filtered ? `${basePath}?page=${page}` : basePath },
    robots: filtered ? { index: false, follow: true } : undefined,
  };
}

export function Listing({ basePath, category, sp, title, intro }: { basePath: string; category?: Category; sp: SP; title: string; intro?: string }) {
  const { q, sort, page, inStock } = parseListParams(sp);
  const cats = activeCategories();
  const res = listProducts({ q: q || undefined, categoryId: category?.id, sort, page, inStock });
  const href = (over: Record<string, string | number | undefined>) => {
    const u = new URLSearchParams();
    const merged = { q, sort: sort === "newest" ? undefined : sort, stock: inStock ? "1" : undefined, page: undefined, ...over };
    for (const [k, v] of Object.entries(merged)) if (v !== undefined && v !== "" && !(k === "page" && Number(v) <= 1)) u.set(k, String(v));
    const s = u.toString();
    return s ? `${basePath}?${s}` : basePath;
  };

  return (
    <div className="container">
      <header className="page-head">
        <Breadcrumbs items={category ? [{ name: "محصولات", path: "/products" }, { name: category.name, path: basePath }] : [{ name: "محصولات", path: "/products" }]} />
        <h1>{title}</h1>
        {intro && <p>{intro}</p>}
      </header>
      <div className="shop-layout">
        <aside className="filters" aria-label="فیلترها">
          <div className="filter-box">
            <h2>دسته‌بندی</h2>
            <ul className="filter-list">
              <li><Link href="/products" aria-current={!category ? "page" : undefined}><span>همه</span></Link></li>
              {cats.map((c) => (
                <li key={c.id}><Link href={`/category/${c.slug}`} aria-current={category?.id === c.id ? "page" : undefined}><span>{c.name}</span><span className="muted">{toFa(c.product_count)}</span></Link></li>
              ))}
            </ul>
          </div>
        </aside>
        <section aria-label="فهرست محصولات">
          <div className="toolbar">
            <form action={basePath} method="get" role="search" style={{ flex: 1 }}>
              <div className="search">
                <SearchIcon />
                <label htmlFor="q" className="sr-only">جست‌وجو در محصولات</label>
                <input id="q" name="q" type="search" className="input" defaultValue={q} placeholder="جست‌وجو: سرکه، گلاب، قره‌قروت…" maxLength={80} />
              </div>
              <label htmlFor="sort" className="sr-only">مرتب‌سازی</label>
              <select id="sort" name="sort" className="select" defaultValue={sort} style={{ width: "auto" }}>
                {Object.entries(SORTS).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
              </select>
              <label className="check small"><input type="checkbox" name="stock" value="1" defaultChecked={inStock} /> فقط موجودها</label>
              <button className="btn btn-dark btn-sm" type="submit">اعمال</button>
            </form>
          </div>
          <p className="muted small" aria-live="polite">{toFa(res.total)} محصول{q ? ` برای «${q}»` : ""}</p>
          {res.items.length ? (
            <div className="product-grid">{res.items.map((p) => <ProductCard key={p.id} p={p} headingLevel={2} />)}</div>
          ) : (
            <div className="empty">
              <EmptyBasket />
              <h2>محصولی پیدا نشد</h2>
              <p className="muted">{q ? "عبارت دیگری را امتحان کنید یا فیلترها را بردارید." : "به‌زودی محصولات این بخش اضافه می‌شوند."}</p>
              <Link href="/products" className="btn btn-ghost">مشاهدهٔ همهٔ محصولات</Link>
            </div>
          )}
          {res.pages > 1 && (
            <nav className="pagination" aria-label="صفحه‌بندی">
              {res.page > 1 && <Link href={href({ page: res.page - 1 })} rel="prev">قبلی</Link>}
              {Array.from({ length: res.pages }, (_, i) => i + 1).map((n) =>
                n === res.page ? <span key={n} aria-current="page">{toFa(n)}</span> : <Link key={n} href={href({ page: n })}>{toFa(n)}</Link>)}
              {res.page < res.pages && <Link href={href({ page: res.page + 1 })} rel="next">بعدی</Link>}
            </nav>
          )}
        </section>
      </div>
    </div>
  );
}
