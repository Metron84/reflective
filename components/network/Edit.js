import Link from "next/link";
import { FilmCard, ReelCard, Rail } from "@/components/network/Cards";
import { SPOTLIGHT_CONTACT } from "@/lib/network/edit";
import s from "@/components/network/network.module.css";
import e from "@/components/network/edit.module.css";

/** The Monthly Edit: TRF's own picks. Never for sale. */
export function EditRail({ edit }) {
  if (!edit.picks.length) return null;
  return (
    <section className={`${e.edit} ${s.railAnchor}`} id="the-edit">
      <div className={e.editHead}>
        <div className={s.eyebrow}>The {edit.month} Edit</div>
        <h2 className={`${s.display} ${e.editTitle}`}>Picked, not paid for.</h2>
        <p className={e.editLine}>
          {edit.picks.length} films chosen by TRF this month. No club, sponsor or partner can buy a place here.
        </p>
      </div>
      <div className={s.row}>
        {edit.picks.map((film, i) => (
          <div key={film.slug} className={e.pick}>
            <span className={e.num}>{String(i + 1).padStart(2, "0")}</span>
            <FilmCard film={film} meta={(film.clubs ?? []).slice(0, 2).join(" · ") || film.category.charAt(0).toUpperCase() + film.category.slice(1)} />
          </div>
        ))}
      </div>
      <div className={e.sign}>
        <span className={e.signName}>{edit.curator}</span>
        <span className={e.signRole}>{edit.role}, The Reflective Football</span>
        <Link href="/network/edit" className={s.railLink}>
          How the Edit works
        </Link>
      </div>
    </section>
  );
}

/** The Club Spotlight: one labelled, paid slot a month, next to the Edit. */
export function SpotlightBlock({ spotlight }) {
  if (spotlight) {
    return (
      <section className={`${e.spot} ${s.railAnchor}`} id="spotlight">
        <div className={e.spotLabel}>Club Spotlight · In partnership with {spotlight.club}</div>
        <Rail
          title={`${spotlight.club} fans in Dubai`}
          sub={`${spotlight.month}. A paid partnership, kept apart from the Edit.`}
          href={spotlight.slug ? `/network/clubs/${spotlight.slug}` : "/network/clubs"}
          linkLabel="The club archive"
        >
          {spotlight.films.map((film) => (
            <FilmCard key={film.slug} film={film} />
          ))}
        </Rail>
      </section>
    );
  }
  return (
    <section className={`${e.spot} ${e.spotOpen} ${s.railAnchor}`} id="spotlight">
      <div className={e.spotLabel}>Club Spotlight · Paid partnership</div>
      <h2 className={`${s.display} ${e.spotTitle}`}>One club. One month. Next to the Edit.</h2>
      <p className={e.editLine}>
        Your supporters club gets a film on your fans, reels cut from it, and play-along questions about your club. Always labelled. Never inside the Edit.
      </p>
      <div className={s.heroBtns}>
        <a href={SPOTLIGHT_CONTACT} className={`${s.btn} ${s.btnRed}`}>
          Put your club in the Spotlight
        </a>
        <Link href="/network/edit" className={`${s.btn} ${s.btnGhost}`}>
          How it works
        </Link>
      </div>
    </section>
  );
}

export function WorldCupRail({ worldCup }) {
  if (!worldCup.films.length) return null;
  return (
    <Rail
      id="world-cup"
      title="World Cup 2026 in Dubai"
      sub={`Every nation, one city. ${worldCup.films.length} films.`}
      href="/network/world-cup"
    >
      {worldCup.films.slice(0, 14).map((film) => (
        <FilmCard key={film.slug} film={film} />
      ))}
    </Rail>
  );
}

export function ClubArchives({ clubs }) {
  if (!clubs.length) return null;
  return (
    <section className={`${s.rail} ${s.railAnchor}`} id="club-archives">
      <div className={s.railHead}>
        <div>
          <h2 className={s.railTitle}>Club archives</h2>
          <div className={s.railSub}>Every fanbase we&apos;ve filmed, always here.</div>
        </div>
        <Link href="/network/clubs" className={s.railLink}>
          See all
        </Link>
      </div>
      <div className={e.clubs}>
        {clubs.slice(0, 12).map((club) => (
          <Link key={club.slug} href={`/network/clubs/${club.slug}`} className={e.club}>
            {club.name}
            <span>{club.count}</span>
          </Link>
        ))}
      </div>
    </section>
  );
}

export function WorldCupReels({ reels }) {
  if (!reels.length) return null;
  return (
    <Rail title="Reels" sub="The short version. One tap to the full episode.">
      {reels.slice(0, 24).map((reel) => (
        <ReelCard key={reel.slug} reel={reel} />
      ))}
    </Rail>
  );
}
