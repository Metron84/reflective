"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { Pause, Play } from "lucide-react";
import m from "@/components/network/cinema.module.css";
import s from "@/components/network/network.module.css";

const HOLD = 6500;

/**
 * The opening screen: one film at a time, full bleed, lettered like its poster.
 * The room takes on the light of the film that is showing.
 * It moves on by itself and stays still for reduced motion. Only the pause button, or
 * a keyboard on the row, stops it: a resting mouse or a tapped poster never does. Out of
 * sight it waits, and picks up again when the page is back.
 */
export default function Marquee({ films }) {
  const [at, setAt] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [held, setHeld] = useState(false);
  const [away, setAway] = useState(false);
  const [near, setNear] = useState([0, 1]); // which pictures have been asked for
  const touch = useRef(null);

  const show = useCallback(
    (i) => {
      const n = (i + films.length) % films.length;
      setNear((list) => [...new Set([...list, n, (n + 1) % films.length])]);
      setAt(n);
    },
    [films.length],
  );

  useEffect(() => {
    if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const id = requestAnimationFrame(() => setPlaying(false));
    return () => cancelAnimationFrame(id);
  }, []);

  useEffect(() => {
    const look = () => setAway(document.hidden);
    document.addEventListener("visibilitychange", look);
    return () => document.removeEventListener("visibilitychange", look);
  }, []);

  const running = playing && !held && !away && films.length > 1;
  useEffect(() => {
    if (!running) return;
    const id = setTimeout(() => show(at + 1), HOLD);
    return () => clearTimeout(id);
  }, [running, at, show]);

  const film = films[at];
  return (
    <section
      className={m.marquee}
      style={{ "--light": film.light }}
      aria-roledescription="carousel"
      aria-label="Showing on the network"
      onTouchStart={(e) => {
        touch.current = e.touches[0].clientX;
      }}
      onTouchEnd={(e) => {
        const dx = e.changedTouches[0].clientX - (touch.current ?? 0);
        if (Math.abs(dx) > 48) show(at + (dx < 0 ? 1 : -1));
      }}
    >
      {films.map((f, i) => (
        <div key={f.id} className={`${m.scene} ${i === at ? m.sceneOn : ""}`} style={{ "--light": f.light }} aria-hidden>
          <span className={m.glow} />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {near.includes(i) ? <img className={m.art} src={f.src} alt="" width="960" height="1446" fetchPriority={i === 0 ? "high" : "auto"} /> : null}
        </div>
      ))}
      <span className={m.shade} aria-hidden />

      <div className={`${s.wrap} ${m.words}`}>
        <div key={film.id} className={m.lettering} aria-live={playing ? "off" : "polite"}>
          <p className={m.line}>{film.line}</p>
          <h1 className={m.title}>
            {film.title.map((t) => (
              <span key={t}>{t}</span>
            ))}
          </h1>
          <p className={m.sub}>
            {film.sub}
            {film.length ? <span>{film.length}</span> : null}
          </p>
        </div>
        <Link href={film.href} className={`${s.btn} ${s.btnRed} ${m.watch}`} data-tour="hero-cta">
          <Play aria-hidden /> Watch now
        </Link>
      </div>

      <div className={`${s.wrap} ${m.reel}`} onFocus={(e) => setHeld(e.target.matches(":focus-visible"))} onBlur={() => setHeld(false)}>
        {films.map((f, i) => (
          <button key={f.id} type="button" className={`${m.tick} ${i === at ? m.tickOn : ""}`} onClick={() => show(i)} aria-label={`Show ${f.name}`} aria-current={i === at}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={f.thumb} alt="" width="480" height="720" loading="lazy" />
            <i key={`${at}-${running}`} style={{ animationDuration: `${HOLD}ms`, animationPlayState: running ? "running" : "paused" }} />
          </button>
        ))}
        <button type="button" className={m.pause} onClick={() => setPlaying((v) => !v)} aria-label={playing ? "Pause" : "Play"}>
          {playing ? <Pause aria-hidden /> : <Play aria-hidden />}
        </button>
      </div>
    </section>
  );
}
