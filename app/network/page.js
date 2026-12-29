import Link from "next/link";
import { redirect } from "next/navigation";
import { Play } from "lucide-react";
import { getAuthContext } from "@/lib/auth/session";
import { getLibrary, libraryFilmsForClubs } from "@/lib/network/library";
import { youtubeThumbnailUrl } from "@/lib/films/youtube";
import { FilmCard, GalleryCard, ReelCard, ShowCard, Rail, filmHref } from "@/components/network/Cards";
import CategoryChips from "@/components/network/CategoryChips";
import { EditRail, SpotlightBlock, WorldCupRail, ClubArchives } from "@/components/network/Edit";
import { getEdit } from "@/lib/network/edit";
import Thumb from "@/components/network/Thumb";
import { posterFor } from "@/lib/network/posters";
import s from "@/components/network/network.module.css";

export const metadata = { title: { absolute: "TRF Network" } };

export default async function NetworkHome() {
  const { isSignedIn, profile } = await getAuthContext();
  if (isSignedIn && profile && !profile.welcome_completed) redirect("/network/join");
  const cat = await getLibrary();
  const edit = await getEdit();
  const clubs = Array.isArray(profile?.clubs) ? profile.clubs : [];
  const mine = await libraryFilmsForClubs(clubs);
  const hero = mine.find((f) => f.game) ?? cat.hero;
  const heroPoster = posterFor(hero.youtubeId);
  const firstClub = clubs.find((c) => mine.some((f) => f.clubs.includes(c)));
  // Panel R4: a film appears once on Home, in the first rail that holds it.
  const seen = new Set(edit.picks.map((f) => f.slug));
  const take = (list, n) => {
    const out = [];
    for (const f of list) {
      if (out.length >= n) break;
      if (seen.has(f.slug)) continue;
      seen.add(f.slug);
      out.push(f);
    }
    return out;
  };
  const cats = [
    edit.picks.length ? { id: "the-edit", label: "The Edit" } : { id: "new", label: "New" },
    ...(mine.length ? [{ id: "for-you", label: "For you" }] : []),
    ...(edit.worldCup.films.length ? [{ id: "world-cup", label: "World Cup 2026" }] : []),
    { id: "club-archives", label: "Club archives" },
    { id: "play-along", label: "Play along" },
    ...cat.categories.filter((c) => c.films.length >= 3).map((c) => ({ id: c.id, label: c.label })),
    { id: "reels", label: "Reels" },
    ...(cat.gallery.length ? [{ id: "gallery", label: "Gallery" }] : []),
    { id: "shows", label: "Shows" },
  ];

  return (
    <>
      <section className={s.hero}>
        <div className={s.heroBg} style={{ backgroundImage: `url(${youtubeThumbnailUrl(hero.youtubeId, "maxresdefault")}), url(${youtubeThumbnailUrl(hero.youtubeId, "hqdefault")})` }} />
        <div className={`${s.wrap} ${s.heroIn}`}>
          {heroPoster ? (
            <Link href={filmHref(hero)} className={s.heroPoster} aria-label={`Watch ${hero.title}`}>
              <Thumb sources={[heroPoster.src]} srcSet={heroPoster.srcSet} sizes="288px" />
            </Link>
          ) : null}
          {isSignedIn ? (
            <>
              <div className={s.eyebrow}>{hero.game ? "Play along tonight" : "Tonight on the network"}</div>
              <h1 className={`${s.display} ${s.heroTitle}`}>{hero.title}</h1>
              <div className={s.heroRule} />
              <p className={s.heroLine}>
                {hero.game
                  ? "Questions pop up while you watch. Answer, score, and climb."
                  : "Every full minute you watch earns points."}
              </p>
              <div className={s.heroBtns}>
                <Link href={filmHref(hero)} className={`${s.btn} ${s.btnRed}`} data-tour="hero-cta">
                  <Play aria-hidden /> Watch now
                </Link>
                <Link href="/network/reels" className={`${s.btn} ${s.btnGhost}`}>
                  Reels
                </Link>
              </div>
            </>
          ) : (
            <>
              {/* Panel R3 + R12: TRF's own line, and one thing to do. Joining is asked for when you score. */}
              <div className={s.eyebrow}>The network that films the fans</div>
              <h1 className={`${s.display} ${s.heroTitle}`}>Football is nothing without the fans.</h1>
              <div className={s.heroRule} />
              <p className={s.heroLine}>Watch the fans. Answer as you go.</p>
              <div className={s.heroBtns}>
                <Link href={filmHref(hero)} className={`${s.btn} ${s.btnRed} ${s.heroWatch}`} data-tour="hero-cta">
                  <Play aria-hidden /> Watch now
                </Link>
              </div>
            </>
          )}
        </div>
      </section>

      <div className={`${s.wrap} ${s.enter}`}>
        <CategoryChips items={cats} />
        {edit.picks.length ? (
          <EditRail edit={edit} />
        ) : (
          <Rail id="new" title="New on the network" sub="The latest films, newest first." href="/network/c/documentaries">
            {take(cat.longForm, 14).map((film) => (
              <FilmCard key={film.slug} film={film} />
            ))}
          </Rail>
        )}
        {mine.length ? (
          <Rail id="for-you" title={`Because you support ${firstClub ?? clubs[0]}`} sub="Your clubs, filmed in Dubai." href="/network/clubs">
            {take(mine, 14).map((film) => (
              <FilmCard key={film.slug} film={film} />
            ))}
          </Rail>
        ) : isSignedIn ? (
          <section className={`${s.panel} ${s.section}`}>
            <div className={s.eyebrow}>Make it yours</div>
            <p className={s.pageLine}>Pick your clubs and the network rebuilds around them.</p>
            <div className={s.heroBtns}>
              <Link href="/network/join" className={`${s.btn} ${s.btnRed}`}>
                Pick your clubs
              </Link>
            </div>
          </section>
        ) : null}

        <WorldCupRail worldCup={{ ...edit.worldCup, total: edit.worldCup.films.length, films: take(edit.worldCup.films, 14) }} />
        {/* Panel R2: the Spotlight shows only when a club has bought it, and never first. */}
        <SpotlightBlock spotlight={edit.spotlight} />
        <ClubArchives clubs={edit.clubs} />

        <Rail id="play-along" tour="play-row" title="Play along" sub="Films with questions inside. Answer as you watch." href="/network/clubs">
          {take(cat.playable, 20).map((film) => (
            <FilmCard key={film.slug} film={film} />
          ))}
        </Rail>

        {cat.categories
          .map((c) => ({ ...c, rail: take(c.films, 14) }))
          .filter((c) => c.rail.length >= 3)
          .map((c) => (
            <Rail key={c.id} id={c.id} title={c.label} sub={c.line} href={`/network/c/${c.id}`}>
              {c.rail.map((film) => (
                <FilmCard key={film.slug} film={film} meta={c.id === "podcasts" ? "Podcast" : undefined} />
              ))}
            </Rail>
          ))}

        <Rail id="reels" title="Reels" sub="The newest first. One tap from the full episode." href="/network/reels">
          {cat.reels.slice(0, 16).map((reel) => (
            <ReelCard key={reel.slug} reel={reel} />
          ))}
        </Rail>

        {cat.gallery.length ? (
          <Rail id="gallery" title="Gallery" sub="Photos and albums from the fans." href="/network/gallery">
            {cat.gallery.slice(0, 18).map((post) => (
              <GalleryCard key={post.id} post={post} />
            ))}
          </Rail>
        ) : null}

        <Rail id="shows" title="Shows" sub="Series from the network.">
          {cat.shows.map((show) => (
            <ShowCard key={show.id} show={show} />
          ))}
        </Rail>

        <section className={`${s.section} ${s.grid2}`}>
          <Link href="/network/store" className={s.panel} style={{ textDecoration: "none", color: "inherit" }}>
            <div className={s.eyebrow}>Store</div>
            <div className={`${s.display}`} style={{ fontSize: 26, marginTop: 8 }}>Spend your points</div>
            <p className={s.pageLine}>Gift cards, fan cards and signed jerseys.</p>
          </Link>
          <Link href="/network/live" className={s.panel} style={{ textDecoration: "none", color: "inherit" }}>
            <div className={s.eyebrow}>Live</div>
            <div className={`${s.display}`} style={{ fontSize: 26, marginTop: 8 }}>Be in the room</div>
            <p className={s.pageLine}>Register for the next TRF night and get on camera.</p>
          </Link>
        </section>
      </div>
    </>
  );
}
