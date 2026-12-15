import type { Metadata } from "next";
import { Listing, listingMeta, type SP } from "@/components/shop/Listing";

export async function generateMetadata({ searchParams }: { searchParams: Promise<SP> }): Promise<Metadata> {
  return { title: "محصولات مزرعه", description: "فهرست محصولات مزرعهٔ کیکم: سرکه، میوهٔ خشک، قره‌قروت، سرمه، گلاب و فرآورده‌های محلی.", ...listingMeta("/products", await searchParams) };
}

export default async function ProductsPage({ searchParams }: { searchParams: Promise<SP> }) {
  return <Listing basePath="/products" sp={await searchParams} title="محصولات مزرعه" intro="همهٔ محصولاتی که در مزرعهٔ کیکم تولید و بسته‌بندی می‌شوند." />;
}
