import { all } from "@/lib/db";
import { getPage, pageMeta } from "@/lib/pages";
import { JsonLd } from "@/lib/seo";
import { RichText } from "@/lib/content";
import type { Faq } from "@/lib/types";
import { Breadcrumbs } from "@/components/shop/Breadcrumbs";

export const generateMetadata = () => ({ title: "پرسش‌های متداول", ...pageMeta(getPage("faq"), "/faq") });

export default function FaqPage() {
  const intro = getPage("faq");
  const faqs = all<Faq>("SELECT * FROM faqs WHERE is_active = 1 ORDER BY sort_order, id");
  return (
    <div className="container" style={{ maxWidth: 860, paddingBottom: "3rem" }}>
      {faqs.length > 0 && !intro?.is_sample && (
        <JsonLd data={{ "@context": "https://schema.org", "@type": "FAQPage", mainEntity: faqs.map((f) => ({ "@type": "Question", name: f.question, acceptedAnswer: { "@type": "Answer", text: f.answer } })) }} />
      )}
      <header className="page-head">
        <Breadcrumbs items={[{ name: "پرسش‌های متداول", path: "/faq" }]} />
        <h1>{intro?.title || "پرسش‌های متداول"}</h1>
        {intro?.body && <RichText source={intro.body} />}
        {intro?.is_sample === 1 && <span className="badge badge-sample">پاسخ‌ها پیش‌نویس‌اند و باید تأیید شوند</span>}
      </header>
      <div className="panel">
        {faqs.length ? faqs.map((f) => <details key={f.id} className="faq"><summary>{f.question}</summary><div>{f.answer}</div></details>)
          : <p className="muted">هنوز پرسشی ثبت نشده است.</p>}
      </div>
    </div>
  );
}
