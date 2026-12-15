import "server-only";
import { all, one } from "./db";
import type { Category, FaqItem, ProductImage, ProductWithMeta } from "./types";

const SELECT_PRODUCT = `
  SELECT p.*, c.name AS category_name, c.slug AS category_slug, c.illustration AS illustration,
    (SELECT file FROM product_images i WHERE i.product_id = p.id ORDER BY sort_order, id LIMIT 1) AS image_file,
    (SELECT alt FROM product_images i WHERE i.product_id = p.id ORDER BY sort_order, id LIMIT 1) AS image_alt,
    (SELECT width FROM product_images i WHERE i.product_id = p.id ORDER BY sort_order, id LIMIT 1) AS image_w,
    (SELECT height FROM product_images i WHERE i.product_id = p.id ORDER BY sort_order, id LIMIT 1) AS image_h
  FROM products p LEFT JOIN categories c ON c.id = p.category_id`;

export const SORTS = {
  newest: { label: "جدیدترین", sql: "p.created_at DESC" },
  price_asc: { label: "ارزان‌ترین", sql: "p.price IS NULL, p.price ASC" },
  price_desc: { label: "گران‌ترین", sql: "p.price IS NULL, p.price DESC" },
  name: { label: "الفبایی", sql: "p.name COLLATE NOCASE ASC" },
} as const;
export type SortKey = keyof typeof SORTS;

export const PAGE_SIZE = 12;

export function activeCategories(): (Category & { product_count: number })[] {
  return all(`SELECT c.*, (SELECT COUNT(*) FROM products p WHERE p.category_id = c.id AND p.is_active = 1) AS product_count
    FROM categories c WHERE c.is_active = 1 ORDER BY c.sort_order, c.id`);
}

export function categoryBySlug(slug: string): Category | undefined {
  return one<Category>("SELECT * FROM categories WHERE slug = ? AND is_active = 1", slug);
}

export function listProducts(opts: { q?: string; categoryId?: number; inStock?: boolean; sort?: SortKey; page?: number }) {
  const where = ["p.is_active = 1", "(c.id IS NULL OR c.is_active = 1)"];
  const params: unknown[] = [];
  if (opts.q) {
    const like = `%${opts.q.replace(/[\\%_]/g, (m) => "\\" + m)}%`;
    where.push("(p.name LIKE ? ESCAPE '\\' OR p.short_description LIKE ? ESCAPE '\\' OR p.description LIKE ? ESCAPE '\\')");
    params.push(like, like, like);
  }
  if (opts.categoryId) { where.push("p.category_id = ?"); params.push(opts.categoryId); }
  if (opts.inStock) where.push("p.stock > 0 AND p.price IS NOT NULL");
  const sort = SORTS[opts.sort ?? "newest"] ?? SORTS.newest;
  const total = one<{ n: number }>(`SELECT COUNT(*) AS n FROM products p LEFT JOIN categories c ON c.id = p.category_id WHERE ${where.join(" AND ")}`, ...params)!.n;
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const page = Math.min(Math.max(1, opts.page ?? 1), pages);
  const items = all<ProductWithMeta>(
    `${SELECT_PRODUCT} WHERE ${where.join(" AND ")} ORDER BY (p.stock > 0) DESC, ${sort.sql}, p.id DESC LIMIT ? OFFSET ?`,
    ...params, PAGE_SIZE, (page - 1) * PAGE_SIZE);
  return { items, total, page, pages };
}

export function featuredProducts(limit = 8): ProductWithMeta[] {
  return all(`${SELECT_PRODUCT} WHERE p.is_active = 1 AND p.is_featured = 1 ORDER BY p.updated_at DESC LIMIT ?`, limit);
}

export function productBySlug(slug: string): ProductWithMeta | undefined {
  return one(`${SELECT_PRODUCT} WHERE p.slug = ? AND p.is_active = 1`, slug);
}

export function productImages(productId: number): ProductImage[] {
  return all("SELECT * FROM product_images WHERE product_id = ? ORDER BY sort_order, id", productId);
}

export function relatedProducts(p: ProductWithMeta, limit = 4): ProductWithMeta[] {
  return all(`${SELECT_PRODUCT} WHERE p.is_active = 1 AND p.id != ? ORDER BY (p.category_id IS ?) DESC, (p.stock > 0) DESC, p.updated_at DESC LIMIT ?`,
    p.id, p.category_id, limit);
}

export function productsByIds(ids: number[]): ProductWithMeta[] {
  if (!ids.length) return [];
  return all(`${SELECT_PRODUCT} WHERE p.is_active = 1 AND p.id IN (${ids.map(() => "?").join(",")})`, ...ids);
}

export function parseFaqs(raw: string): FaqItem[] {
  try {
    const v = JSON.parse(raw);
    return Array.isArray(v) ? v.filter((x) => x && typeof x.q === "string" && typeof x.a === "string") : [];
  } catch { return []; }
}

export function isPurchasable(p: { price: number | null; stock: number; is_active: number }) {
  return p.is_active === 1 && p.price != null && p.price > 0 && p.stock > 0;
}
