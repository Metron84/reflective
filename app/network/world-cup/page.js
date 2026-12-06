import Link from "next/link";
import { FilmCard } from "@/components/network/Cards";
import { WorldCupReels } from "@/components/network/Edit";
import { getEdit } from "@/lib/network/edit";
import c from "@/components/network/clubs.module.css";
import s from "@/components/network/network.module.css";

export const metadata = { title: "World Cup 2026 in Dubai" };

export default async function WorldCupPage() {
  const { worldCup } = await getEdit();
  return (
    <div className={s.wrap}>
      <div className={s.pageHead}>
        <div className={s.eyebrow}>World Cup 2026</div>
        <h1 className={`${s.display} ${s.pageTitle}`}>Every nation, one city</h1>
        <p className={s.pageLine}>
          The fans of Dubai through the 2026 World Cup. {worldCup.films.length} films
          {worldCup.reels.length ? `, ${worldCup.reels.length} reels` : ""}.
        </p>
      </div>
      <WorldCupReels reels={worldCup.reels} />
      <div className={c.films}>
        {worldCup.films.map((film) => (
          <FilmCard key={film.slug} film={film} />
        ))}
      </div>
      <div className={s.heroBtns} style={{ marginBottom: 30 }}>
        <Link href="/network/edit" className={`${s.btn} ${s.btnGhost}`}>
          This month&apos;s Edit
        </Link>
        <Link href="/network/clubs" className={`${s.btn} ${s.btnGhost}`}>
          Club archives
        </Link>
        <Link href="/network" className={`${s.btn} ${s.btnRed}`}>
          Back to your home
        </Link>
      </div>
    </div>
  );
}
