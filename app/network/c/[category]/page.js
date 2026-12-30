import Link from "next/link";
import { notFound } from "next/navigation";
import { FilmCard, ReelCard, Rail } from "@/components/network/Cards";
import { getLibrary } from "@/lib/network/library";
import c from "@/components/network/clubs.module.css";
import { PageOpening } from "@/components/network/Cinema";
import { posterFor } from "@/lib/network/posters";
import { faceOf } from "@/lib/network/faces";
import s from "@/components/network/network.module.css";

export async function generateMetadata({ params }) {
  const { category } = await params;
  const { categories } = await getLibrary();
  return { title: categories.find((x) => x.id === category)?.label ?? "Category" };
}

export default async function CategoryPage({ params }) {
  const { category: id } = await params;
  const { categories } = await getLibrary();
  const cat = categories.find((x) => x.id === id);
  if (!cat) notFound();
  // Films with a poster lead; the rest keep their date order behind them.
  const films = [...cat.films].sort((a, b) => Number(Boolean(posterFor(b.youtubeId))) - Number(Boolean(posterFor(a.youtubeId))));
  const others = categories.filter((x) => x.id !== id && x.films.length);
  return (
    <>
      <PageOpening
        art={faceOf(cat.films)}
        title={cat.label}
        line={`${cat.line} ${cat.films.length} ${cat.films.length === 1 ? "episode" : "episodes"}${cat.reels.length ? ` and ${cat.reels.length} ${cat.reels.length === 1 ? "reel" : "reels"}` : ""}.`}
      />
      <div className={s.wrap}>
      <div className={c.films}>
        {films.map((film) => (
          <FilmCard key={film.slug} film={film} meta={id === "podcasts" ? "Podcast" : undefined} />
        ))}
      </div>
      {cat.reels.length ? (
        <Rail title="Reels" sub="The short version. One tap to the full episode.">
          {cat.reels.slice(0, 24).map((reel) => (
            <ReelCard key={reel.slug} reel={reel} />
          ))}
        </Rail>
      ) : null}
      <div className={s.heroBtns}>
        {others.map((o) => (
          <Link key={o.id} href={`/network/c/${o.id}`} className={`${s.btn} ${s.btnGhost}`}>
            {o.label}
          </Link>
        ))}
        <Link href="/network" className={`${s.btn} ${s.btnRed}`}>
          Back to your home
        </Link>
      </div>
      </div>
    </>
  );
}
