"use client";
import { useState } from "react";
import type { FaqItem } from "@/lib/types";

export function FaqEditor({ initial }: { initial: FaqItem[] }) {
  const [items, setItems] = useState<FaqItem[]>(initial);
  const set = (i: number, k: keyof FaqItem, v: string) => setItems((xs) => xs.map((x, j) => (j === i ? { ...x, [k]: v } : x)));
  return (
    <div className="faq-edit">
      <input type="hidden" name="faqs" value={JSON.stringify(items)} />
      {items.map((it, i) => (
        <div key={i} className="item">
          <label className="small">پرسش {i + 1}<input className="input" value={it.q} onChange={(e) => set(i, "q", e.target.value)} maxLength={300} /></label>
          <label className="small">پاسخ<textarea className="textarea" rows={2} value={it.a} onChange={(e) => set(i, "a", e.target.value)} maxLength={2000} /></label>
          <button type="button" className="link-btn link-danger" onClick={() => setItems((xs) => xs.filter((_, j) => j !== i))}>حذف این پرسش</button>
        </div>
      ))}
      <button type="button" className="btn btn-ghost btn-sm" onClick={() => setItems((xs) => [...xs, { q: "", a: "" }])}>+ افزودن پرسش</button>
    </div>
  );
}
