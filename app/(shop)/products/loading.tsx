export default function Loading() {
  return (
    <div className="container" style={{ paddingBlock: "2.5rem" }} aria-busy="true" aria-live="polite">
      <span className="sr-only">در حال بارگذاری…</span>
      <div className="skeleton" style={{ height: 40, width: "40%", marginBottom: 24 }} />
      <div className="product-grid">{Array.from({ length: 8 }, (_, i) => <div key={i} className="skeleton" style={{ aspectRatio: "3 / 4" }} />)}</div>
    </div>
  );
}
