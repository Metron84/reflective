"use client";

import { useState } from "react";

/**
 * A card image that never leaves a blank box (panel R4). If the first source
 * fails (a Short without a vertical frame, say), the next one loads.
 * `srcSet` and `sizes` belong to the first source only.
 */
export default function Thumb({ sources, srcSet, sizes, alt = "" }) {
  const list = (sources ?? []).filter(Boolean);
  const [i, setI] = useState(0);
  if (!list.length || i >= list.length) return null;
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={list[i]} srcSet={i === 0 ? srcSet : undefined} sizes={i === 0 && srcSet ? sizes : undefined} alt={alt} loading="lazy" decoding="async" onError={() => setI((n) => n + 1)} />
  );
}
