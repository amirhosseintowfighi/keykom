import { RichText } from "@/lib/content";
import type { Page } from "@/lib/types";
import { Breadcrumbs } from "./Breadcrumbs";
import { formatDay } from "@/lib/format";

export function ContentPage({ page, path, aside }: { page: Page; path: string; aside?: React.ReactNode }) {
  return (
    <div className="container" style={{ paddingBottom: "3rem" }}>
      <header className="page-head">
        <Breadcrumbs items={[{ name: page.title, path }]} />
        <h1>{page.title}</h1>
        {page.is_sample === 1 && <p><span className="badge badge-sample">متن پیش‌نویس — پیش از انتشار باید با اطلاعات واقعی جایگزین شود</span></p>}
      </header>
      <div className={aside ? "split" : undefined} style={aside ? { alignItems: "start" } : undefined}>
        <article className="panel"><RichText source={page.body} /><p className="small muted" style={{ marginTop: "2rem" }}>آخرین به‌روزرسانی: {formatDay(page.updated_at)}</p></article>
        {aside}
      </div>
    </div>
  );
}
