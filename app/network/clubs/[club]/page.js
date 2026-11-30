import Link from "next/link";
import { notFound } from "next/navigation";
import { FilmCard, ReelCard, Rail } from "@/components/network/Cards";
import { getNetworkCatalogue } from "@/lib/network/catalogue";
import c from "@/components/network/clubs.module.css";
import s from "@/components/network/network.module.css";

function findClub(slug) {
  return getNetworkCatalogue().clubs.find((x) => x.slug === slug) ?? null;
}

export async function generateMetadata({ params }) {
  const { club } = await params;
  return { title: findClub(club)?.name ?? "Club" };
}

export default async function ClubPage({ params }) {
  const { club: slug } = await params;
  const club = findClub(slug);
  if (!club) notFound();
  const { longForm, reels } = getNetworkCatalogue();
  const films = longForm.filter((f) => f.clubs.includes(club.name));
  const clips = reels.filter((f) => f.clubs.includes(club.name));
  return (
    <div className={s.wrap}>
      <div className={s.pageHead}>
        <Link href="/network/clubs" className={s.railLink}>
          All clubs
        </Link>
        <h1 className={`${s.display} ${s.pageTitle}`}>{club.name}</h1>
        <p className={s.pageLine}>
          {club.count} {club.count === 1 ? "film" : "films"} of {club.name} fans on the network.
        </p>
      </div>
      {films.length ? (
        <div className={c.films}>
          {films.map((film) => (
            <FilmCard key={film.slug} film={film} />
          ))}
        </div>
      ) : null}
      {clips.length ? (
        <Rail title="Reels" sub="Short and sharp.">
          {clips.map((reel) => (
            <ReelCard key={reel.slug} reel={reel} />
          ))}
        </Rail>
      ) : null}
      <div className={s.heroBtns}>
        <Link href="/network" className={`${s.btn} ${s.btnRed}`}>
          Back to your home
        </Link>
      </div>
    </div>
  );
}
