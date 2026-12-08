"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Play, ArrowRight } from "lucide-react";
import { youtubeVerticalThumbnailUrl, youtubeThumbnailUrl } from "@/lib/films/youtube";
import r from "@/components/network/reels.module.css";
import { cleanTitle } from "@/lib/network/title";
import s from "@/components/network/network.module.css";

/** Vertical feed. One reel plays at a time; the full episode is one tap away. */
export default function ReelsFeed({ reels }) {
  const [playing, setPlaying] = useState(null);
  const listRef = useRef(null);

  // Stop the playing reel when it scrolls away.
  useEffect(() => {
    const root = listRef.current;
    if (!root || !playing) return;
    const el = root.querySelector(`[data-slug="${playing}"]`);
    if (!el) return;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) setPlaying(null);
      },
      { root, threshold: 0.4 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [playing]);

  return (
    <div className={r.feed} ref={listRef}>
      {reels.map((reel) => (
        <section key={reel.slug} className={r.reel} data-slug={reel.slug}>
          <div className={r.frame}>
            {playing === reel.slug && reel.video ? (
              <video className={r.iframe} src={reel.video} poster={reel.poster ?? undefined} autoPlay playsInline loop controls controlsList="nodownload" aria-label={reel.title} />
            ) : playing === reel.slug ? (
              <iframe
                className={r.iframe}
                src={`https://www.youtube-nocookie.com/embed/${reel.youtubeId}?autoplay=1&playsinline=1&rel=0&modestbranding=1&loop=1&playlist=${reel.youtubeId}`}
                title={reel.title}
                allow="autoplay; encrypted-media; picture-in-picture"
                allowFullScreen
              />
            ) : (
              <button type="button" className={r.poster} onClick={() => setPlaying(reel.slug)} aria-label={`Play ${reel.title}`}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={reel.poster ?? youtubeVerticalThumbnailUrl(reel.youtubeId)}
                  alt=""
                  loading="lazy"
                  onError={(e) => {
                    if (reel.youtubeId) e.currentTarget.src = youtubeThumbnailUrl(reel.youtubeId, "hqdefault");
                  }}
                />
                <span className={r.play}>
                  <Play aria-hidden />
                </span>
              </button>
            )}
          </div>
          <div className={r.caption}>
            <div className={s.eyebrow}>{reel.clubs.slice(0, 2).join(" · ") || "Reel"}</div>
            <h2 className={r.title}>{cleanTitle(reel.title)}</h2>
            {reel.full ? (
              <Link href={`/network/watch/${reel.full.slug}`} className={`${s.btn} ${s.btnRed} ${r.cta}`}>
                {/* Panel R17: a specific promise, with the film's length. */}
                Watch the full film{reel.full.seconds ? ` · ${Math.floor(reel.full.seconds / 60)}:${String(Math.floor(reel.full.seconds % 60)).padStart(2, "0")}` : ""} <ArrowRight aria-hidden />
              </Link>
            ) : (
              <Link href="/network" className={`${s.btn} ${s.btnGhost} ${r.cta}`}>
                More on the network <ArrowRight aria-hidden />
              </Link>
            )}
          </div>
        </section>
      ))}
    </div>
  );
}
