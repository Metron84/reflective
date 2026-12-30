import Link from "next/link";
import { FilmCard } from "@/components/network/Cards";
import { WorldCupReels } from "@/components/network/Edit";
import { getEdit } from "@/lib/network/edit";
import c from "@/components/network/clubs.module.css";
import { PageOpening } from "@/components/network/Cinema";
import s from "@/components/network/network.module.css";

export const metadata = { title: "World Cup 2026 in Dubai" };

export default async function WorldCupPage() {
  const { worldCup } = await getEdit();
  return (
    <>
      <PageOpening
        art="1JebGnBDdp4"
        title="Every nation, one city"
        line={`The 2026 World Cup, through the fans of Dubai. ${worldCup.films.length} films${worldCup.reels.length >= 3 ? ` and ${worldCup.reels.length} ${worldCup.reels.length === 1 ? "reel" : "reels"}` : ""}.`}
      />
      <div className={s.wrap}>
      <div className={c.films}>
        {worldCup.films.map((film) => (
          <FilmCard key={film.slug} film={film} />
        ))}
      </div>
      {worldCup.reels.length >= 3 ? <WorldCupReels reels={worldCup.reels} /> : null}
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
    </>
  );
}
