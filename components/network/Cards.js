import Link from "next/link";
import { youtubeThumbnailUrl, youtubeVerticalThumbnailUrl } from "@/lib/films/youtube";
import Thumb from "@/components/network/Thumb";
import { cleanTitle } from "@/lib/network/title";
import { artFor } from "@/lib/network/art";
import { posterFor } from "@/lib/network/posters";
import s from "@/components/network/network.module.css";

export function filmHref(film) {
  return `/network/watch/${film.slug}`;
}

/**
 * Every film stands in the same 2:3 frame. A film with a poster shows it whole,
 * with nothing on top of the lettering; one without shows its still until it gets one.
 */
export function FilmCard({ film, meta }) {
  const poster = posterFor(film.youtubeId);
  const stills = [youtubeThumbnailUrl(film.youtubeId, "hq720"), youtubeThumbnailUrl(film.youtubeId, "mqdefault")];
  const line = [meta ?? film.clubs.slice(0, 2).join(" and "), film.length].filter(Boolean).join(", ");
  return (
    <Link href={filmHref(film)} className={`${s.card} ${s.filmCard}`}>
      <div className={`${s.thumb} ${s.filmFrame}`}>
        {poster ? (
          <Thumb sources={[poster.src, ...stills]} srcSet={poster.srcSet} sizes="(min-width: 900px) 300px, 50vw" alt={film.title} />
        ) : (
          <>
            <span className={s.filmFrameBack} aria-hidden>
              <Thumb sources={[youtubeThumbnailUrl(film.youtubeId, "mqdefault")]} />
            </span>
            <span className={s.filmFrameFront}>
              <Thumb sources={stills} />
            </span>
          </>
        )}
      </div>
      {/* The poster already carries the title: it is only repeated for screen readers. */}
      {poster ? null : <div className={s.cardTitle}>{film.title}</div>}
      <div className={s.cardMeta}>
        {line}
        {film.game ? <> <span className={s.cardPlay}>Play along</span></> : null}
      </div>
    </Link>
  );
}

export function ReelCard({ reel }) {
  return (
    <Link href={`/network/reels?start=${reel.slug}`} className={s.reelCard}>
      <div className={s.reelThumb}>
        <Thumb
          sources={
            reel.youtubeId
              ? [youtubeVerticalThumbnailUrl(reel.youtubeId), youtubeThumbnailUrl(reel.youtubeId, "hqdefault")]
              : [reel.poster]
          }
        />
        <span className={s.reelTitle}>{cleanTitle(reel.title)}</span>
      </div>
    </Link>
  );
}

export function GalleryCard({ post }) {
  if (!post.poster) return null;
  return (
    <Link href={`/network/gallery?open=${post.id}`} className={s.reelCard}>
      <div className={s.reelThumb}>
        <Thumb sources={[post.poster]} />
        {post.title ? <span className={s.reelTitle}>{post.title}</span> : null}
      </div>
    </Link>
  );
}

export function ShowCard({ show }) {
  const lead = show.films.find((f) => f.game && artFor(f.youtubeId)) ?? show.films.find((f) => artFor(f.youtubeId)) ?? show.films[0];
  const count = `${show.films.length} ${show.films.length === 1 ? "film" : "films"}`;
  return (
    <Link href={filmHref(lead)} className={s.showCard}>
      <div className={s.thumb}>
        <Thumb sources={[artFor(lead.youtubeId)?.src, youtubeThumbnailUrl(lead.youtubeId, "hqdefault"), youtubeThumbnailUrl(lead.youtubeId, "mqdefault")]} />
      </div>
      <div className={s.showBody}>
        <div className={s.showTitle}>{show.title}</div>
        <div className={s.showLine}>{show.line} {count}.</div>
      </div>
    </Link>
  );
}

export function Rail({ id, title, sub, href, linkLabel = "See all", children, tour }) {
  return (
    <section className={`${s.rail} ${s.railAnchor}`} id={id} data-tour={tour}>
      <div className={s.railHead}>
        <div>
          <h2 className={s.railTitle}>{title}</h2>
          {sub ? <div className={s.railSub}>{sub}</div> : null}
        </div>
        {href ? (
          <Link href={href} className={s.railLink}>
            {linkLabel}
          </Link>
        ) : null}
      </div>
      <div className={s.row}>{children}</div>
    </section>
  );
}
