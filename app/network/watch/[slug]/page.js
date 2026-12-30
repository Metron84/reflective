import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { notFound } from "next/navigation";
import Player from "@/components/network/Player";
import { FilmCard, Rail } from "@/components/network/Cards";
import { getLibraryFilm, libraryNextFilms } from "@/lib/network/library";
import { publicQuestions } from "@/lib/network/questions";
import { artFor } from "@/lib/network/art";
import m from "@/components/network/cinema.module.css";
import s from "@/components/network/network.module.css";

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const film = await getLibraryFilm(slug);
  return { title: film ? film.title : "Watch" };
}

export default async function WatchPage({ params, searchParams }) {
  const { slug } = await params;
  const query = await searchParams;
  const film = await getLibraryFilm(slug);
  if (!film) notFound();
  const questions = publicQuestions(film.slug, film.seconds);
  const startAt = Math.max(0, Math.min(film.seconds || 0, Number.parseInt(query?.t, 10) || 0));
  const next = await libraryNextFilms(film, 10);

  return (
    <div className={m.room} style={{ "--light": artFor(film.youtubeId)?.light ?? "transparent" }}>
      <div className={s.wrapWide}>
      <div className={s.wrapInner}>
        <Link href="/network" className={s.backHome}>
          <ArrowLeft aria-hidden /> Home
        </Link>
      </div>
      <Player
        key={film.slug}
        film={film}
        questions={questions}
        startAt={startAt}
        nextFilms={next.slice(0, 1)}
      />
      <div className={s.wrapInner}>
        <Rail title="Watch next">
          {next.map((f) => (
            <FilmCard key={f.slug} film={f} />
          ))}
        </Rail>
      </div>
      </div>
    </div>
  );
}
