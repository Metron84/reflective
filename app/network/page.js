import Link from "next/link";
import { Play } from "lucide-react";
import { getAuthContext } from "@/lib/auth/session";
import { filmsForClubs, getNetworkCatalogue } from "@/lib/network/catalogue";
import { NETWORK_JOIN_HREF } from "@/lib/network/links";
import { youtubeThumbnailUrl } from "@/lib/films/youtube";
import { FilmCard, ReelCard, ShowCard, Rail, filmHref } from "@/components/network/Cards";
import s from "@/components/network/network.module.css";

export const metadata = { title: { absolute: "TRF Network" } };

export default async function NetworkHome() {
  const { isSignedIn, profile } = await getAuthContext();
  const cat = getNetworkCatalogue();
  const clubs = Array.isArray(profile?.clubs) ? profile.clubs : [];
  const mine = filmsForClubs(clubs);
  const hero = mine.find((f) => f.game) ?? cat.hero;
  const firstClub = clubs.find((c) => mine.some((f) => f.clubs.includes(c)));

  return (
    <>
      <section className={s.hero}>
        <div className={s.heroBg} style={{ backgroundImage: `url(${youtubeThumbnailUrl(hero.youtubeId, "maxresdefault")}), url(${youtubeThumbnailUrl(hero.youtubeId, "hqdefault")})` }} />
        <div className={`${s.wrap} ${s.heroIn}`}>
          {isSignedIn ? (
            <>
              <div className={s.eyebrow}>{hero.game ? "Play along tonight" : "Tonight on the network"}</div>
              <h1 className={`${s.display} ${s.heroTitle}`}>{hero.title}</h1>
              <p className={s.heroLine}>
                {hero.game
                  ? "Questions pop up while you watch. Answer, score, and climb."
                  : "Every full minute you watch earns points."}
              </p>
              <div className={s.heroBtns}>
                <Link href={filmHref(hero)} className={`${s.btn} ${s.btnRed}`}>
                  <Play aria-hidden /> Watch now
                </Link>
                <Link href="/network/reels" className={`${s.btn} ${s.btnGhost}`}>
                  Reels
                </Link>
              </div>
            </>
          ) : (
            <>
              <div className={s.eyebrow}>The TRF Network</div>
              <h1 className={`${s.display} ${s.heroTitle}`}>The final whistle goes. The football doesn&apos;t stop.</h1>
              <p className={s.heroLine}>
                The fan network for the gap between games. Watch the fans, answer as you go, earn points and spend them.
              </p>
              <div className={s.heroBtns}>
                <Link href={NETWORK_JOIN_HREF} className={`${s.btn} ${s.btnRed}`}>
                  Join the network free
                </Link>
                <Link href={filmHref(hero)} className={`${s.btn} ${s.btnGhost}`}>
                  <Play aria-hidden /> Watch first
                </Link>
              </div>
            </>
          )}
        </div>
      </section>

      <div className={s.wrap}>
        {mine.length ? (
          <Rail title={`Because you support ${firstClub ?? clubs[0]}`} sub="Your clubs, filmed in Dubai." href="/network/clubs">
            {mine.slice(0, 14).map((film) => (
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

        <Rail title="Play along" sub="Films with questions inside. Answer as you watch." href="/network/clubs">
          {cat.playable.map((film) => (
            <FilmCard key={film.slug} film={film} />
          ))}
        </Rail>

        <Rail title="Reels for you" sub="One tap from the full episode." href="/network/reels">
          {cat.reels.slice(0, 16).map((reel) => (
            <ReelCard key={reel.slug} reel={reel} />
          ))}
        </Rail>

        <Rail title="Shows" sub="Series from the network.">
          {cat.shows.map((show) => (
            <ShowCard key={show.id} show={show} />
          ))}
        </Rail>

        <Rail title="Latest" href="/network/clubs">
          {cat.longForm.slice(0, 14).map((film) => (
            <FilmCard key={film.slug} film={film} />
          ))}
        </Rail>

        {cat.podcasts.length ? (
          <Rail title="The Set Piece" sub="The TRF podcast. Debates, games and hot takes.">
            {cat.podcasts.map((film) => (
              <FilmCard key={film.slug} film={film} meta="Podcast" />
            ))}
          </Rail>
        ) : null}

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
