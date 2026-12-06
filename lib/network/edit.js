/**
 * The Monthly Edit and the Club Spotlight.
 *
 * The Edit is TRF's own selection for the month. It is never for sale:
 * no club, sponsor or partner can buy a place in it.
 * The Spotlight is a separate, labelled paid slot for one club a month.
 * It sits next to the Edit and never inside it.
 *
 * To change the month: edit EDIT below (slugs from content/films).
 * To sell the Spotlight: set SPOTLIGHT to { club: "<club name as filmed>", month: "<Month YYYY>" }.
 */
import "server-only";
import { getLibrary } from "@/lib/network/library";

export const EDIT = {
  month: "December 2026",
  curator: "Melo Doumani",
  role: "Founder",
  picks: [
    "we-filmed-them-at-the-game-then-they-invited-us-home",
    "the-belgian-wall-a-father-his-goalkeeper-son-the-red-devils-belgium-fans",
    "west-ham-fans-in-dubai-the-final-day-the-dubai-hammers-nelson-s-bar-foot",
    "the-uncut-sessions-hassan-nadine-gooners-in-dubai-champions-league-final",
    "the-set-piece-ep-2-chelsea-fan-mario-volpi-arsenal-fan-nartan-shapsugh-t",
    "the-real-story-behind-norway-s-row-row-chant",
  ],
};

/** null = the slot is open for sale. */
export const SPOTLIGHT = null;

export const SPOTLIGHT_CONTACT =
  "mailto:melo@thereflectivefootball.com?subject=Club%20Spotlight%20on%20the%20TRF%20Network";

const isWorldCup = (f) =>
  (f.playlists ?? []).some((p) => /world cup 2026/i.test(p.title ?? "")) ||
  /world cup 2026|reflectives/i.test(f.fullTitle || f.title || "");

export async function getEdit() {
  const lib = await getLibrary();
  const bySlug = new Map(lib.films.map((f) => [f.slug, f]));
  const picks = EDIT.picks.map((slug) => bySlug.get(slug)).filter(Boolean);

  let spotlight = null;
  if (SPOTLIGHT?.club) {
    const name = SPOTLIGHT.club.toLowerCase();
    const films = lib.longForm.filter((f) => (f.clubs ?? []).some((c) => c.toLowerCase() === name));
    const club = lib.clubs.find((c) => c.name.toLowerCase() === name);
    spotlight = { ...SPOTLIGHT, slug: club?.slug ?? null, films };
  }

  const worldCup = {
    films: lib.longForm.filter(isWorldCup),
    reels: lib.reels.filter(isWorldCup),
  };

  return { ...EDIT, picks, spotlight, worldCup, clubs: lib.clubs };
}
