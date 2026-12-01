"use client";

import { useEffect, useRef, useState } from "react";
import s from "@/components/network/network.module.css";

/** Sticky categories on the home screen. Tap to jump; the chip lights up for the row you're on. */
export default function CategoryChips({ items }) {
  const [active, setActive] = useState(items[0]?.id);
  const lockUntil = useRef(0);

  // The active chip is the last row whose top has passed just under the chips.
  useEffect(() => {
    let frame = 0;
    const update = () => {
      frame = 0;
      if (performance.now() < lockUntil.current) return;
      let current = items[0]?.id;
      for (const item of items) {
        const el = document.getElementById(item.id);
        if (el && el.getBoundingClientRect().top <= 150) current = item.id;
      }
      setActive(current);
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      if (frame) cancelAnimationFrame(frame);
    };
  }, [items]);

  function go(e, id) {
    e.preventDefault();
    const el = document.getElementById(id);
    if (!el) return;
    setActive(id);
    lockUntil.current = e.timeStamp + 900;
    el.scrollIntoView({ behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "start" });
  }

  return (
    <nav className={s.cats} aria-label="Categories" data-tour="chips">
      {items.map((item) => (
        <a key={item.id} href={`#${item.id}`} className={`${s.cat} ${active === item.id ? s.catOn : ""}`} onClick={(e) => go(e, item.id)}>
          {item.label}
        </a>
      ))}
    </nav>
  );
}
