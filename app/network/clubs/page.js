import Link from "next/link";
import { PageOpening, PeopleTile } from "@/components/network/Cinema";
import { getAuthContext } from "@/lib/auth/session";
import { getLibrary } from "@/lib/network/library";
import { clubsWithFaces } from "@/lib/network/faces";
import m from "@/components/network/cinema.module.css";
import s from "@/components/network/network.module.css";

export const metadata = { title: "Clubs" };

export default async function ClubsPage() {
  const { isSignedIn, profile } = await getAuthContext();
  const lib = await getLibrary();
  const clubs = clubsWithFaces(lib);
  const mine = new Set((profile?.clubs ?? []).map((x) => x.toLowerCase()));
  const ordered = [...clubs.filter((x) => mine.has(x.name.toLowerCase())), ...clubs.filter((x) => !mine.has(x.name.toLowerCase()))];
  return (
    <>
      <PageOpening art="Tss1e9O5TuE" title="Find your people" line="Every fanbase we have filmed. Pick yours and see its films.">
        {isSignedIn ? (
          <div className={s.heroBtns}>
            <Link href="/network/join" className={`${s.btn} ${s.btnGhost}`}>
              Change your clubs
            </Link>
          </div>
        ) : null}
      </PageOpening>
      <div className={s.wrap}>
        <div className={m.people} style={{ marginTop: 24 }}>
          {ordered.map((club) => (
            <PeopleTile key={club.slug} club={club} mine={mine.has(club.name.toLowerCase())} />
          ))}
        </div>
      </div>
    </>
  );
}
