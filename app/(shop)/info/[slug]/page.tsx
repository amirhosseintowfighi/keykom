import { notFound } from "next/navigation";
import { getPage, pageMeta } from "@/lib/pages";
import { ContentPage } from "@/components/shop/ContentPage";

const ALLOWED = new Set(["shipping", "privacy", "terms"]);
type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props) {
  const { slug } = await params;
  const page = ALLOWED.has(slug) ? getPage(slug) : undefined;
  if (!page) notFound();
  return pageMeta(page, `/info/${slug}`);
}

export default async function InfoPage({ params }: Props) {
  const { slug } = await params;
  const p = ALLOWED.has(slug) ? getPage(slug) : undefined;
  if (!p) notFound();
  return <ContentPage page={p} path={`/info/${slug}`} />;
}
