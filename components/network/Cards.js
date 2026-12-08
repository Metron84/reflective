import Link from "next/link";
import { youtubeThumbnailUrl, youtubeVerticalThumbnailUrl } from "@/lib/films/youtube";
import Thumb from "@/components/network/Thumb";
import { cleanTitle } from "@/lib/network/title";
import s from "@/components/network/network.module.css";

export function filmHref(film) {
  return `/network/watch/${film.slug}`;
}

export function FilmCard({ film, meta }) {
  return (
    <Link href={filmHref(film)} className={s.card}>
      <div className={s.thumb}>
        <Thumb sources={[youtubeThumbnailUrl(film.youtubeId, "hqdefault"), youtubeThumbnailUrl(film.youtubeId, "mqdefault")]} />
        {film.length ? <span className={s.thumbLen}>{film.length}</span> : null}
        {film.game ? <span className={`${s.badge} ${s.badgeRed} ${s.thumbGame}`}>Play along</span> : null}
      </div>
      <div className={s.cardTitle}>{film.title}</div>
      <div className={s.cardMeta}>{meta ?? film.clubs.slice(0, 2).join(" · ")}</div>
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
  const lead = show.films.find((f) => f.game) ?? show.films[0];
  return (
    <Link href={filmHref(lead)} className={s.showCard}>
      <div className={s.thumb}>
        <Thumb sources={[youtubeThumbnailUrl(lead.youtubeId, "hqdefault"), youtubeThumbnailUrl(lead.youtubeId, "mqdefault")]} />
        <span className={s.thumbLen}>{show.films.length} {show.films.length === 1 ? "film" : "films"}</span>
      </div>
      <div className={s.showBody}>
        <div className={s.showTitle}>{show.title}</div>
        <div className={s.showLine}>{show.line}</div>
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
