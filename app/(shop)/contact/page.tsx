import { Fragment } from "react";
import { getPage, pageMeta } from "@/lib/pages";
import { getSettings } from "@/lib/settings";
import { RichText } from "@/lib/content";
import { toFa } from "@/lib/format";
import { Breadcrumbs } from "@/components/shop/Breadcrumbs";
import { ContactForm } from "@/components/shop/ContactForm";

export const generateMetadata = () => ({ title: "تماس با ما", ...pageMeta(getPage("contact"), "/contact") });

export default function ContactPage() {
  const p = getPage("contact");
  const s = getSettings();
  const items = [
    ["تلفن", s.phone && <a href={`tel:${s.phone.replace(/[^\d+]/g, "")}`} className="ltr">{toFa(s.phone)}</a>],
    ["پیام‌رسان", s.whatsapp && <span className="ltr">{toFa(s.whatsapp)}</span>],
    ["ایمیل", s.email && <a href={`mailto:${s.email}`} className="ltr">{s.email}</a>],
    ["نشانی", s.address],
    ["ساعات پاسخ‌گویی", s.working_hours],
  ].filter(([, v]) => v);
  return (
    <div className="container" style={{ paddingBottom: "3rem" }}>
      <header className="page-head">
        <Breadcrumbs items={[{ name: "تماس با ما", path: "/contact" }]} />
        <h1>{p?.title || "تماس با ما"}</h1>
      </header>
      <div className="split" style={{ alignItems: "start" }}>
        <div className="panel">
          {p?.body && <RichText source={p.body} />}
          {items.length ? (
            <dl className="spec-list">{items.map(([k, v]) => <Fragment key={k as string}><dt>{k}</dt><dd>{v}</dd></Fragment>)}</dl>
          ) : (
            <p className="alert alert-warn small">اطلاعات تماس هنوز در پنل مدیریت ثبت نشده است.</p>
          )}
        </div>
        <ContactForm />
      </div>
    </div>
  );
}
