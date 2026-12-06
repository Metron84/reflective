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
  // YouTube video IDs or archive slugs, in running order.
  picks: ["6pcK8yhkSpQ", "8wqgpatCxsA", "Tss1e9O5TuE"],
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
  const byKey = new Map();
  for (const f of lib.films) {
    byKey.set(f.slug, f);
    if (f.youtubeId && !byKey.has(f.youtubeId)) byKey.set(f.youtubeId, f);
  }
  const picks = EDIT.picks.map((key) => byKey.get(key)).filter(Boolean);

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
