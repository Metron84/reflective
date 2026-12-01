"use client";

import { useCallback, useEffect, useLayoutEffect, useState } from "react";
import { createPortal } from "react-dom";
import t from "@/components/network/tour.module.css";

/** First visible element for a tour target (the tab bar and the top tabs both carry targets). */
function findTarget(name) {
  const els = [...document.querySelectorAll(`[data-tour="${name}"]`)];
  return els.find((el) => {
    const r = el.getBoundingClientRect();
    const style = window.getComputedStyle(el);
    return r.width > 0 && r.height > 0 && style.visibility !== "hidden" && style.display !== "none";
  });
}

const PAD = 8;

/**
 * Spotlight tour on the real screen (Norman: show, don't tell).
 * Six steps at most, always skippable, replayable from the ? button.
 */
export default function Tour({ steps, onDone }) {
  const [index, setIndex] = useState(0);
  const [rect, setRect] = useState(null);
  const [mounted, setMounted] = useState(false);
  const live = steps.filter(Boolean);
  const step = live[index];

  useEffect(() => {
    const id = requestAnimationFrame(() => setMounted(true));
    return () => cancelAnimationFrame(id);
  }, []);

  const measure = useCallback(() => {
    if (!step) return;
    const el = findTarget(step.target);
    if (!el) {
      setRect(null);
      return;
    }
    const r = el.getBoundingClientRect();
    setRect({ top: r.top - PAD, left: r.left - PAD, width: r.width + PAD * 2, height: r.height + PAD * 2 });
  }, [step]);

  // Bring the target into view, then measure once scrolling settles.
  useLayoutEffect(() => {
    if (!step) return;
    const el = findTarget(step.target);
    if (el) {
      const r = el.getBoundingClientRect();
      const fixed = window.getComputedStyle(el).position === "fixed" || el.closest("nav[aria-label='Network']");
      if (!fixed && (r.top < 90 || r.bottom > window.innerHeight - 200)) {
        window.scrollTo({ top: window.scrollY + r.top - window.innerHeight * 0.3, behavior: "auto" });
      }
    }
    const id = requestAnimationFrame(measure);
    return () => cancelAnimationFrame(id);
  }, [step, measure]);

  useEffect(() => {
    window.addEventListener("resize", measure);
    window.addEventListener("scroll", measure, { passive: true });
    return () => {
      window.removeEventListener("resize", measure);
      window.removeEventListener("scroll", measure);
    };
  }, [measure]);

  const next = useCallback(() => {
    if (index >= live.length - 1) onDone();
    else setIndex((i) => i + 1);
  }, [index, live.length, onDone]);

  useEffect(() => {
    const key = (e) => {
      if (e.key === "Escape") onDone();
      if (e.key === "Enter" || e.key === "ArrowRight") next();
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [next, onDone]);

  if (!mounted || !step) return null;

  const vh = window.innerHeight;
  const vw = window.innerWidth;
  const cardW = Math.min(340, vw - 32);
  let cardStyle;
  let arrow = null;
  if (rect) {
    const below = rect.top + rect.height + 14;
    const placeBelow = below + 190 < vh;
    const left = Math.max(16, Math.min(vw - cardW - 16, rect.left + rect.width / 2 - cardW / 2));
    const arrowLeft = Math.max(18, Math.min(cardW - 30, rect.left + rect.width / 2 - left - 6));
    cardStyle = placeBelow ? { top: below, left, width: cardW } : { bottom: vh - rect.top + 14, left, width: cardW };
    arrow = { side: placeBelow ? "top" : "bottom", left: arrowLeft };
  } else {
    cardStyle = { top: vh / 2 - 90, left: vw / 2 - cardW / 2, width: cardW };
  }

  return createPortal(
    <div className={t.root} role="dialog" aria-modal="true" aria-label="Tour of the TRF Network">
      {rect ? (
        <div className={t.spot} style={{ top: rect.top, left: rect.left, width: rect.width, height: rect.height }} />
      ) : (
        <div className={t.dim} />
      )}
      <div className={t.card} style={cardStyle} key={index}>
        {arrow ? <span className={`${t.arrow} ${arrow.side === "top" ? t.arrowTop : t.arrowBottom}`} style={{ left: arrow.left }} /> : null}
        <div className={t.count}>
          {index + 1} of {live.length}
        </div>
        <h2 className={t.title}>{step.title}</h2>
        <p className={t.body}>{step.body}</p>
        <div className={t.row}>
          <button type="button" className={t.skip} onClick={onDone}>
            Skip tour
          </button>
          <div className={t.dots} aria-hidden>
            {live.map((s, i) => (
              <i key={s.target} className={i === index ? t.dotOn : ""} />
            ))}
          </div>
          <button type="button" className={t.next} onClick={next} autoFocus>
            {index === live.length - 1 ? "Got it" : "Next"}
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}
