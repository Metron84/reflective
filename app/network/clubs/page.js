import Link from "next/link";
import Thumb from "@/components/network/Thumb";
import { youtubeThumbnailUrl } from "@/lib/films/youtube";
import { getAuthContext } from "@/lib/auth/session";
import { getLibrary } from "@/lib/network/library";
import c from "@/components/network/clubs.module.css";
import s from "@/components/network/network.module.css";

export const metadata = { title: "Clubs" };

export default async function ClubsPage() {
  const { isSignedIn, profile } = await getAuthContext();
  const { clubs } = await getLibrary();
  const mine = new Set((profile?.clubs ?? []).map((x) => x.toLowerCase()));
  const ordered = [...clubs.filter((x) => mine.has(x.name.toLowerCase())), ...clubs.filter((x) => !mine.has(x.name.toLowerCase()))];
  return (
    <div className={s.wrap}>
      <div className={s.pageHead}>
        <div className={s.eyebrow}>Clubs and nations</div>
        <h1 className={`${s.display} ${s.pageTitle}`}>Every fanbase we&apos;ve filmed</h1>
        <p className={s.pageLine}>Pick a club to see its fans on the network.</p>
        {isSignedIn ? (
          <div className={s.heroBtns}>
            <Link href="/network/join" className={`${s.btn} ${s.btnGhost}`}>
              Change your clubs
            </Link>
          </div>
        ) : null}
      </div>
      <div className={c.grid}>
        {ordered.map((club) => (
          <Link
            key={club.slug}
            href={`/network/clubs/${club.slug}`}
            className={`${c.tile} ${club.still ? c.tileStill : ""} ${mine.has(club.name.toLowerCase()) ? c.mine : ""}`}
          >
            {club.still ? (
              <span className={c.still} aria-hidden>
                <Thumb sources={[youtubeThumbnailUrl(club.still, "hq720"), youtubeThumbnailUrl(club.still, "mqdefault")]} />
              </span>
            ) : null}
            <span className={c.name}>{club.name}</span>
            <span className={c.count}>
              {/* Panel R13: films, not posts; small counts stay hidden. */}
              {club.count >= 10 ? `${club.count} films` : ""}
              {mine.has(club.name.toLowerCase()) ? `${club.count >= 10 ? " · " : ""}Yours` : ""}
            </span>
          </Link>
        ))}
      </div>
    </div>
  );
}
