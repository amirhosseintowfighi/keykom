import Link from "next/link";
import { all } from "@/lib/db";
import { requireAdmin } from "@/lib/auth/admin";
import { formatDate } from "@/lib/format";
import { PAGE_PATHS } from "@/lib/pages";
import type { Page } from "@/lib/types";

export const metadata = { title: "صفحات محتوایی" };

export default async function Pages() {
  await requireAdmin("content");
  const rows = all<Page>("SELECT * FROM pages ORDER BY slug");
  return (
    <>
      <div className="admin-top"><h1>صفحات محتوایی</h1></div>
      <div className="table-wrap"><table className="table">
        <thead><tr><th>عنوان</th><th>آدرس</th><th>آخرین ویرایش</th><th></th></tr></thead>
        <tbody>{rows.map((p) => (
          <tr key={p.slug}><td>{p.title} {p.is_sample === 1 && <span className="badge badge-sample">پیش‌نویس</span>}</td><td className="ltr">{PAGE_PATHS[p.slug]}</td><td>{formatDate(p.updated_at)}</td><td><Link href={`/admin/pages/${p.slug}`}>ویرایش</Link></td></tr>
        ))}</tbody>
      </table></div>
    </>
  );
}
