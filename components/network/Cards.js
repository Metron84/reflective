import Link from "next/link";
import { youtubeThumbnailUrl, youtubeVerticalThumbnailUrl } from "@/lib/films/youtube";
import s from "@/components/network/network.module.css";

export function filmHref(film) {
  return `/network/watch/${film.slug}`;
}

export function FilmCard({ film, meta }) {
  return (
    <Link href={filmHref(film)} className={s.card}>
      <div className={s.thumb}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={youtubeThumbnailUrl(film.youtubeId, "hqdefault")} alt="" loading="lazy" />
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
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={reel.youtubeId ? youtubeVerticalThumbnailUrl(reel.youtubeId) : reel.poster} alt="" loading="lazy" />
        <span className={s.reelTitle}>{reel.title}</span>
      </div>
    </Link>
  );
}

export function GalleryCard({ post }) {
  return (
    <Link href={`/network/gallery?open=${post.id}`} className={s.reelCard}>
      <div className={s.reelThumb}>
        {post.poster ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={post.poster} alt="" loading="lazy" />
        ) : null}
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
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={youtubeThumbnailUrl(lead.youtubeId, "hqdefault")} alt="" loading="lazy" />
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
