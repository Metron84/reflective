import Link from "next/link";
import { artFor } from "@/lib/network/art";
import m from "@/components/network/cinema.module.css";
import s from "@/components/network/network.module.css";

/** The wall: every poster we have made, drifting past behind TRF's one line. */
export function PosterWall({ ids, line, count, href, cta }) {
  const rows = [0, 1, 2].map((r) => ids.filter((_, i) => i % 3 === r));
  return (
    <section className={m.wall} id="wall">
      <div className={m.wallRows} aria-hidden>
        {rows.map((row, r) => (
          <div key={r} className={m.wallRow}>
            {[0, 1].map((copy) => (
              <div key={copy} className={m.wallStrip}>
                {row.map((id) => (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img key={id} src={`/posters/${id}-480.webp`} alt="" width="480" height="720" loading="lazy" decoding="async" />
                ))}
              </div>
            ))}
          </div>
        ))}
      </div>
      <div className={`${s.wrap} ${m.wallWords}`}>
        <h2 className={m.wallLine}>{line}</h2>
        <p className={m.wallCount}>{count}</p>
        {href ? (
          <Link href={href} className={`${s.btn} ${s.btnCream}`}>
            {cta}
          </Link>
        ) : null}
      </div>
    </section>
  );
}

/** One fanbase, one face. */
export function PeopleTile({ club, mine }) {
  const art = artFor(club.art);
  return (
    <Link href={`/network/clubs/${club.slug}`} className={`${m.person} ${mine ? m.personMine : ""}`} style={art ? { "--light": art.light } : undefined}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {art ? <img src={art.src} alt="" width="960" height="1446" loading="lazy" decoding="async" /> : null}
      <span className={m.personName}>{club.name}</span>
      {mine || club.films > 1 ? (
        <span className={m.personCount}>{[club.films > 1 ? `${club.films} films` : null, mine ? "Yours" : null].filter(Boolean).join(", ")}</span>
      ) : null}
    </Link>
  );
}

/** The top of an inner page: its picture on the right, its name large on the left. */
export function PageOpening({ art: id, title, line, children, back }) {
  const art = artFor(id);
  return (
    <header className={`${m.opening} ${art ? "" : m.openingPlain}`} style={art ? { "--light": art.light } : undefined}>
      {art ? (
        <>
          <span className={m.glow} aria-hidden />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img className={m.openingArt} src={art.src} alt="" width="960" height="1446" fetchPriority="high" />
          <span className={m.openingShade} aria-hidden />
        </>
      ) : null}
      <div className={`${s.wrap} ${m.openingWords}`}>
        {back ? (
          <Link href={back.href} className={m.back}>
            {back.label}
          </Link>
        ) : null}
        <h1 className={m.openingTitle}>{title}</h1>
        {line ? <p className={m.openingLine}>{line}</p> : null}
        {children}
      </div>
    </header>
  );
}
