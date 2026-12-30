import Link from "next/link";
import { notFound } from "next/navigation";
import { FilmCard, GalleryCard, ReelCard, Rail } from "@/components/network/Cards";
import { getLibrary } from "@/lib/network/library";
import c from "@/components/network/clubs.module.css";
import { PageOpening } from "@/components/network/Cinema";
import { posterFor } from "@/lib/network/posters";
import { clubsWithFaces, faceOf } from "@/lib/network/faces";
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
  // Films with a poster lead.
  const films = lib.longForm
    .filter((f) => f.clubs.includes(club.name))
    .sort((a, b) => Number(Boolean(posterFor(b.youtubeId))) - Number(Boolean(posterFor(a.youtubeId))));
  const clips = lib.reels.filter((f) => f.clubs.includes(club.name));
  const photos = lib.gallery.filter((p) => p.clubs.includes(club.name));
  const counts = [
    films.length ? `${films.length} ${films.length === 1 ? "film" : "films"}` : null,
    clips.length ? `${clips.length} ${clips.length === 1 ? "reel" : "reels"}` : null,
    photos.length ? `${photos.length} ${photos.length === 1 ? "photo" : "photos"}` : null,
  ].filter(Boolean);
  return (
    <>
      <PageOpening art={clubsWithFaces(lib).find((x) => x.slug === slug)?.art ?? faceOf(films)} title={club.name} line={`${counts.join(", ")} of ${club.name} fans on the network.`} back={{ href: "/network/clubs", label: "All fanbases" }} />
      <div className={s.wrap}>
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
    </>
  );
}
