import type { Metadata, Viewport } from "next";
import fs from "node:fs";
import path from "node:path";
import "./globals.css";
import { getSettings, siteUrl } from "@/lib/settings";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const s = getSettings();
  return {
    metadataBase: new URL(siteUrl()),
    title: { default: s.seo_home_title || `${s.store_name} | محصولات مزرعه`, template: `%s | ${s.store_name}` },
    description: s.seo_home_description || s.tagline || undefined,
    openGraph: { type: "website", locale: "fa_IR", siteName: s.store_name, images: [{ url: "/brand/og-default.png", width: 1200, height: 630 }] },
    twitter: { card: "summary_large_image" },
    formatDetection: { telephone: false },
  };
}

/** Preload whichever primary font is actually deployed (Yekan Bakh is not in the repo). */
const YEKAN = "/fonts/yekan-bakh/YekanBakhFaNum-VF.woff2";
const hasYekan = fs.existsSync(path.join(/*turbopackIgnore: true*/ process.cwd(), "public", YEKAN));

export const viewport: Viewport = { themeColor: "#f6f1e7", width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fa" dir="rtl">
      <head>
        <link rel="preload" href={hasYekan ? YEKAN : "/fonts/Vazirmatn-Variable.woff2"} as="font" type="font/woff2" crossOrigin="anonymous" />
      </head>
      <body>{children}</body>
    </html>
  );
}
