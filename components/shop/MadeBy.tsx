/**
 * Studio credit. The heart is drawn as a little fruit with a leaf, and a sprout grows
 * out of a dashed furrow, so the credit reads like part of the farm rather than a badge.
 */
export function MadeBy() {
  return (
    <p className="made-by">
      <svg className="made-by-sprout" viewBox="0 0 40 28" aria-hidden="true" focusable="false">
        <path d="M2 25h36" stroke="currentColor" strokeWidth="1.5" strokeDasharray="3 3" strokeLinecap="round" opacity=".5" />
        <path className="stem" d="M20 25V13" stroke="#a9c08e" strokeWidth="1.8" strokeLinecap="round" fill="none" />
        <path className="leaf-r" d="M20 15c1-5 5-8 10-7-1 5-5 8-10 7z" fill="#a9c08e" />
        <path className="leaf-l" d="M20 18c-1-4-4-6-8-6 0 4 4 7 8 6z" fill="#6f8f58" />
      </svg>
      <span>
        طراحی و توسعه، دانه به دانه با{" "}
        <svg className="made-by-heart" viewBox="0 0 24 24" role="img" aria-label="عشق">
          <path d="M12 21s-7.5-4.6-9.3-9.2C1.4 8.4 3.6 5 7 5c2 0 3.4 1.1 5 3 1.6-1.9 3-3 5-3 3.4 0 5.6 3.4 4.3 6.8C19.5 16.4 12 21 12 21z" fill="#c3607a" />
          <path d="M12 8c.2-2.4 1.6-4.2 4-5-.4 2.4-1.8 4.2-4 5z" fill="#a9c08e" />
        </svg>{" "}
        <span className="nowrap">به دست <a href="https://virgule.studio/" target="_blank" rel="noopener" className="made-by-link">ویرگول</a></span>
      </span>
    </p>
  );
}
