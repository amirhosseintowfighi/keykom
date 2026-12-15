import { notFound } from "next/navigation";
import { getPage, pageMeta } from "@/lib/pages";
import { ContentPage } from "@/components/shop/ContentPage";
import { StoryArt } from "@/components/illustrations";

export const generateMetadata = () => pageMeta(getPage("story"), "/story");

export default function StoryPage() {
  const p = getPage("story");
  if (!p) notFound();
  return <ContentPage page={p} path="/story" aside={<div className="story-art"><StoryArt /></div>} />;
}
