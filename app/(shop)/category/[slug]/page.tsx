import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { categoryBySlug } from "@/lib/catalog";
import { Listing, listingMeta, type SP } from "@/components/shop/Listing";

type Props = { params: Promise<{ slug: string }>; searchParams: Promise<SP> };

export async function generateMetadata({ params, searchParams }: Props): Promise<Metadata> {
  const c = categoryBySlug(decodeURIComponent((await params).slug));
  if (!c) notFound();
  return {
    title: c.seo_title || `خرید ${c.name} از مزرعه`,
    description: c.seo_description || c.description || undefined,
    openGraph: { url: `/category/${c.slug}` },
    ...listingMeta(`/category/${c.slug}`, await searchParams),
  };
}

export default async function CategoryPage({ params, searchParams }: Props) {
  const c = categoryBySlug(decodeURIComponent((await params).slug));
  if (!c) notFound();
  return <Listing basePath={`/category/${c.slug}`} category={c} sp={await searchParams} title={c.name} intro={c.description} />;
}
