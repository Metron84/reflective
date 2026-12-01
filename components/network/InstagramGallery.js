"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { ArrowRight, ChevronLeft, ChevronRight, Copy, Film, Play, X } from "lucide-react";
import g from "@/components/network/instagram.module.css";
import s from "@/components/network/network.module.css";

function KindIcon({ post }) {
  if (post.kind === "carousel") return <Copy aria-label="Album" className={g.kind} />;
  if (post.kind === "reel" || post.kind === "video") return <Film aria-label="Video" className={g.kind} />;
  return null;
}

function Slide({ slide, active, title }) {
  const ref = useRef(null);
  useEffect(() => {
    const v = ref.current;
    if (!v) return;
    if (active) v.play().catch(() => {});
    else v.pause();
  }, [active]);
  if (slide.type === "video" && slide.src) {
    return (
      <video
        ref={ref}
        className={g.media}
        src={slide.src}
        poster={slide.poster ?? undefined}
        playsInline
        controls
        loop
        preload="metadata"
        controlsList="nodownload"
        aria-label={title}
      />
    );
  }
  // eslint-disable-next-line @next/next/no-img-element
  return <img className={g.media} src={slide.poster ?? slide.src} alt={title} />;
}

function Viewer({ posts, index, onClose, onMove }) {
  const post = posts[index];
  const [slide, setSlide] = useState(0);
  const track = useRef(null);

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === "Escape") onClose();
      if (e.key === "ArrowDown") onMove(1);
      if (e.key === "ArrowUp") onMove(-1);
    };
    window.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [onClose, onMove]);

  const onScroll = (e) => {
    const el = e.currentTarget;
    setSlide(Math.round(el.scrollLeft / Math.max(1, el.clientWidth)));
  };
  const go = (d) => {
    const el = track.current;
    if (el) el.scrollTo({ left: (slide + d) * el.clientWidth, behavior: "smooth" });
  };
  const silentVideo = post.slides.some((sl) => sl.type === "video" && !sl.src);

  return (
    <div className={g.viewer} role="dialog" aria-modal="true" aria-label={post.title || "Instagram post"}>
      <button type="button" className={g.close} onClick={onClose} aria-label="Close">
        <X aria-hidden />
      </button>
      <div className={g.stage}>
        <div className={g.frame}>
          <div className={g.track} ref={track} onScroll={onScroll}>
            {post.slides.map((sl, i) => (
              <div className={g.slide} key={i}>
                <Slide slide={sl} active={i === slide} title={post.title} />
              </div>
            ))}
          </div>
          {silentVideo ? (
            <div className={g.note}>This one uses licensed music, so it plays once the master is uploaded.</div>
          ) : null}
          {post.slides.length > 1 ? (
            <>
              {slide > 0 ? (
                <button type="button" className={`${g.arrow} ${g.arrowL}`} onClick={() => go(-1)} aria-label="Previous slide">
                  <ChevronLeft aria-hidden />
                </button>
              ) : null}
              {slide < post.slides.length - 1 ? (
                <button type="button" className={`${g.arrow} ${g.arrowR}`} onClick={() => go(1)} aria-label="Next slide">
                  <ChevronRight aria-hidden />
                </button>
              ) : null}
              <div className={g.dots} aria-hidden>
                {post.slides.map((_, i) => (
                  <span key={i} className={i === slide ? g.dotOn : g.dot} />
                ))}
              </div>
            </>
          ) : null}
        </div>
        <div className={g.side}>
          <div className={s.eyebrow}>{post.kind === "photo" ? "Photo" : post.kind === "carousel" ? "Album" : "Reel"}</div>
          {post.title ? <h2 className={g.title}>{post.title}</h2> : null}
          {post.caption && post.caption !== post.title ? <p className={g.caption}>{post.caption}</p> : null}
          <div className={g.ctas}>
            {post.film ? (
              <Link href={`/network/watch/${post.film.slug}`} className={`${s.btn} ${s.btnRed}`}>
                <Play aria-hidden /> Watch the full episode
              </Link>
            ) : (
              <Link href="/network" className={`${s.btn} ${s.btnRed}`}>
                Watch the films <ArrowRight aria-hidden />
              </Link>
            )}
            <div className={g.step}>
              <button type="button" className={`${s.btn} ${s.btnGhost}`} onClick={() => onMove(-1)} disabled={index === 0}>
                Newer
              </button>
              <button type="button" className={`${s.btn} ${s.btnGhost}`} onClick={() => onMove(1)} disabled={index === posts.length - 1}>
                Older
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

/** TRF's Instagram, inside the network: a profile-style grid and an in-app viewer. */
export default function InstagramGallery({ posts, openId }) {
  const start = posts.findIndex((p) => p.id === openId);
  const [open, setOpen] = useState(start >= 0 ? start : null);
  const close = useCallback(() => setOpen(null), []);
  const move = useCallback(
    (d) => setOpen((i) => (i === null ? i : Math.min(posts.length - 1, Math.max(0, i + d)))),
    [posts.length],
  );

  return (
    <>
      <div className={g.grid}>
        {posts.map((post, i) => (
          <button type="button" key={post.id} className={g.tile} onClick={() => setOpen(i)} aria-label={post.title || "Open post"}>
            {post.poster ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={post.poster} alt="" loading="lazy" />
            ) : (
              <span className={g.blank} />
            )}
            <KindIcon post={post} />
          </button>
        ))}
      </div>
      {open !== null && posts[open] ? (
        <Viewer key={posts[open].id} posts={posts} index={open} onClose={close} onMove={move} />
      ) : null}
    </>
  );
}
