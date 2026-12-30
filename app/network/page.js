import Link from "next/link";
import { redirect } from "next/navigation";
import { getAuthContext } from "@/lib/auth/session";
import { getLibrary, libraryFilmsForClubs } from "@/lib/network/library";
import { FilmCard, GalleryCard, ReelCard, ShowCard, Rail } from "@/components/network/Cards";
import CategoryChips from "@/components/network/CategoryChips";
import { EditRail, SpotlightBlock, WorldCupRail } from "@/components/network/Edit";
import { getEdit } from "@/lib/network/edit";
import Marquee from "@/components/network/Marquee";
import { PeopleTile, PosterWall } from "@/components/network/Cinema";
import { artFor } from "@/lib/network/art";
import { clubsWithFaces, marqueeFilms, wallPosters } from "@/lib/network/faces";
import m from "@/components/network/cinema.module.css";
import s from "@/components/network/network.module.css";

export const metadata = { title: { absolute: "TRF Network" } };

export default async function NetworkHome() {
  const { isSignedIn, profile } = await getAuthContext();
  if (isSignedIn && profile && !profile.welcome_completed) redirect("/network/join");
  const cat = await getLibrary();
  const edit = await getEdit();
  const clubs = Array.isArray(profile?.clubs) ? profile.clubs : [];
  const mine = await libraryFilmsForClubs(clubs);
  const marquee = marqueeFilms(cat, mine.find((f) => f.game));
  const wall = wallPosters(cat);
  const people = clubsWithFaces(cat);
  const firstClub = clubs.find((c) => mine.some((f) => f.clubs.includes(c)));
  // One-minute clips without a poster stay out of the film rails; they are on the category page.
  const onPoster = (f) => f.format === "podcast" || f.seconds > 120 || artFor(f.youtubeId);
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
    { id: "fanbases", label: "Fanbases" },
    { id: "play-along", label: "Play along" },
    ...cat.categories.filter((c) => c.films.length >= 3).map((c) => ({ id: c.id, label: c.label })),
    { id: "reels", label: "Reels" },
    ...(cat.gallery.length ? [{ id: "gallery", label: "Gallery" }] : []),
    { id: "shows", label: "Shows" },
  ];

  return (
    <>
      <Marquee films={marquee} />

      <div className={s.wrap}>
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
      </div>

      <PosterWall
        ids={wall}
        line="Football is nothing without the fans"
        count={`${wall.length} films with the fans of ${people.length} clubs and nations. All of it made by The Reflective Football, in Dubai.`}
        href="/network/c/documentaries"
        cta="See every film"
      />

      <div className={s.wrap}>
        <section className={`${s.rail} ${s.railAnchor}`} id="fanbases">
          <div className={s.railHead}>
            <div>
              <h2 className={s.railTitle}>Find your people</h2>
              <div className={s.railSub}>Every fanbase we have filmed.</div>
            </div>
            <Link href="/network/clubs" className={s.railLink}>
              See all
            </Link>
          </div>
          <div className={m.peopleRow}>
            {people.filter((c) => c.art).slice(0, 14).map((club) => (
              <PeopleTile key={club.slug} club={club} />
            ))}
          </div>
        </section>

        <Rail id="play-along" tour="play-row" title="Play along" sub="Films with questions inside. Answer as you watch." href="/network/clubs">
          {take(cat.playable, 20).map((film) => (
            <FilmCard key={film.slug} film={film} />
          ))}
        </Rail>

        {cat.categories
          .map((c) => ({ ...c, rail: take(c.films.filter(onPoster), 14) }))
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

        <section className={`${s.rail} ${s.grid2}`}>
          <Link href="/network/live" className={`${s.panel} ${s.doorway}`}>
            <h2 className={s.railTitle}>Be in the room</h2>
            <p className={s.pageLine}>TRF nights are filmed. Register for the next one and you could end up on the network.</p>
          </Link>
          <Link href="/network/store" className={`${s.panel} ${s.doorway}`}>
            <h2 className={s.railTitle}>Spend your points</h2>
            <p className={s.pageLine}>Every answer and every minute you watch earns gift cards and fan cards.</p>
          </Link>
        </section>
      </div>
    </>
  );
}
