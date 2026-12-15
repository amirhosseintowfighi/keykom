import "server-only";
import type { Metadata } from "next";
import { one } from "./db";
import { plainText } from "./content";
import type { Page } from "./types";

export const PAGE_PATHS: Record<string, string> = {
  story: "/story", contact: "/contact", faq: "/faq", shipping: "/info/shipping", privacy: "/info/privacy", terms: "/info/terms",
};

export function getPage(slug: string) {
  return one<Page>("SELECT * FROM pages WHERE slug = ?", slug);
}

export function pageMeta(p: Page | undefined, path: string): Metadata {
  if (!p) return {};
  return {
    title: p.seo_title || p.title,
    description: p.seo_description || plainText(p.body),
    alternates: { canonical: path },
    robots: p.is_sample ? { index: false, follow: true } : undefined,
  };
}
