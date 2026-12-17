import type { MetadataRoute } from "next";
import { all } from "@/lib/db";
import { siteUrl } from "@/lib/settings";
import { PAGE_PATHS } from "@/lib/pages";

export const dynamic = "force-dynamic";

export default function sitemap(): MetadataRoute.Sitemap {
  const base = siteUrl();
  const products = all<{ slug: string; updated_at: number }>("SELECT slug, updated_at FROM products WHERE is_active = 1 AND is_sample = 0");
  const cats = all<{ slug: string }>("SELECT slug FROM categories WHERE is_active = 1");
  const rooms = all<{ slug: string; updated_at: number }>("SELECT slug, updated_at FROM rooms WHERE is_active = 1 AND is_sample = 0");
  const pages = all<{ slug: string; updated_at: number }>("SELECT slug, updated_at FROM pages WHERE is_sample = 0");
  return [
    { url: `${base}/`, changeFrequency: "weekly", priority: 1 },
    { url: `${base}/products`, changeFrequency: "daily", priority: 0.9 },
    ...cats.map((c) => ({ url: `${base}/category/${encodeURIComponent(c.slug)}`, changeFrequency: "weekly" as const, priority: 0.8 })),
    ...products.map((p) => ({ url: `${base}/product/${encodeURIComponent(p.slug)}`, lastModified: new Date(p.updated_at), priority: 0.7 })),
    { url: `${base}/stay`, changeFrequency: "weekly", priority: 0.9 },
    ...rooms.map((r) => ({ url: `${base}/stay/${encodeURIComponent(r.slug)}`, lastModified: new Date(r.updated_at), priority: 0.8 })),
    ...pages.filter((p) => PAGE_PATHS[p.slug]).map((p) => ({ url: `${base}${PAGE_PATHS[p.slug]}`, lastModified: new Date(p.updated_at), priority: 0.4 })),
  ];
}
