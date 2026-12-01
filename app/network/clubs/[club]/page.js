import Link from "next/link";
import { notFound } from "next/navigation";
import { FilmCard, GalleryCard, ReelCard, Rail } from "@/components/network/Cards";
import { getLibrary } from "@/lib/network/library";
import c from "@/components/network/clubs.module.css";
import s from "@/components/network/network.module.css";

export async function generateMetadata({ params }) {
  const { club } = await params;
  const { clubs } = await getLibrary();
  return { title: clubs.find((x) => x.slug === club)?.name ?? "Club" };
}

export default async function ClubPage({ params }) {
  const { club: slug } = await params;
  const lib = await getLibrary();
  const club = lib.clubs.find((x) => x.slug === slug);
  if (!club) notFound();
  const films = lib.longForm.filter((f) => f.clubs.includes(club.name));
  const clips = lib.reels.filter((f) => f.clubs.includes(club.name));
  const photos = lib.gallery.filter((p) => p.clubs.includes(club.name));
  const counts = [
    films.length ? `${films.length} ${films.length === 1 ? "film" : "films"}` : null,
    clips.length ? `${clips.length} ${clips.length === 1 ? "reel" : "reels"}` : null,
    photos.length ? `${photos.length} ${photos.length === 1 ? "photo post" : "photo posts"}` : null,
  ].filter(Boolean);
  return (
    <div className={s.wrap}>
      <div className={s.pageHead}>
        <Link href="/network/clubs" className={s.railLink}>
          All clubs
        </Link>
        <h1 className={`${s.display} ${s.pageTitle}`}>{club.name}</h1>
        <p className={s.pageLine}>{counts.join(", ")} of {club.name} fans on the network.</p>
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
      {photos.length ? (
        <Rail title="Gallery" sub="Photos and albums.">
          {photos.map((post) => (
            <GalleryCard key={post.id} post={post} />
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
