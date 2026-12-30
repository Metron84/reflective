"use client";

import { useCallback, useState } from "react";

/** YouTube answers a missing picture with a 120 x 90 grey card that still "loads". */
const isMissing = (img) => img.naturalWidth <= 120;

/**
 * A card image that never leaves a blank or grey box (panel R4). If a source
 * fails, or YouTube sends its "no picture" card, the next one loads.
 * `srcSet` and `sizes` belong to the first source only.
 */
export default function Thumb({ sources, srcSet, sizes, alt = "", position }) {
  const list = (sources ?? []).filter(Boolean);
  const [i, setI] = useState(0);
  const [boxed, setBoxed] = useState(false);

  const settle = useCallback((img) => {
    if (isMissing(img)) setI((n) => n + 1);
    // YouTube's 4:3 frames carry black bars above and below the picture.
    else setBoxed(/ytimg\.com/.test(img.currentSrc) && img.naturalWidth / img.naturalHeight < 1.4);
  }, []);

  // A picture can finish, or fail, before React is listening.
  const onMount = useCallback((img) => {
    if (img?.complete && img.currentSrc) settle(img);
  }, [settle]);

  if (!list.length || i >= list.length) return null;
  const style = position || boxed ? { objectPosition: position, transform: boxed ? "scale(1.34)" : undefined } : undefined;
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      key={list[i]}
      ref={onMount}
      src={list[i]}
      srcSet={i === 0 ? srcSet : undefined}
      sizes={i === 0 && srcSet ? sizes : undefined}
      alt={alt}
      loading="lazy"
      decoding="async"
      style={style}
      onLoad={(e) => settle(e.currentTarget)}
      onError={() => setI((n) => n + 1)}
    />
  );
}
