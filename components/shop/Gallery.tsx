"use client";
import { useState } from "react";

export function Gallery({ images }: { images: { src: string; thumb: string; alt: string; w: number; h: number }[] }) {
  const [i, setI] = useState(0);
  const cur = images[i];
  return (
    <div>
      <div className="gallery-main">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={cur.src} alt={cur.alt} width={cur.w} height={cur.h} fetchPriority="high" />
      </div>
      {images.length > 1 && (
        <div className="thumbs" role="group" aria-label="تصاویر محصول">
          {images.map((im, j) => (
            <button key={im.src} type="button" aria-pressed={i === j} aria-label={`تصویر ${j + 1}`} onClick={() => setI(j)}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={im.thumb} alt="" loading="lazy" width={76} height={76} />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
