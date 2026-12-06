/**
 * The network's catalogue, built from the films archive (content/films).
 * Shows are curated groupings of real films. Nothing here is invented.
 */
import "server-only";
import { getAllFilms } from "@/lib/films";
import { hasQuestions } from "@/lib/network/questions";
import { muxPlaybackIdFor } from "@/lib/network/hosting";

export function durationSeconds(iso) {
  const m = /PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?/.exec(iso || "");
  if (!m) return 0;
  return Number(m[1] || 0) * 3600 + Number(m[2] || 0) * 60 + Number(m[3] || 0);
}

export function durationLabel(seconds) {
  if (!seconds) return "";
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return m >= 60 ? `${Math.floor(m / 60)}h ${m % 60}m` : `${m}:${String(s).padStart(2, "0")}`;
}

/** Shorter, cleaner titles: drop the YouTube tail after the first "|", spaced or not. */
export function cleanTitle(title) {
  const first = String(title || "").split(/\s*\|\s*/)[0].trim();
  return first.replace(/[\u{1F1E6}-\u{1F1FF}\u{1F3F4}\u{E0061}-\u{E007F}\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE0F}]/gu, "").replace(/\s{2,}/g, " ").trim() || title;
}

const SHOWS = [
  {
    id: "gooners-in-dubai",
    title: "Gooners in Dubai",
    line: "Arsenal fans, Champions League final night 2026.",
    match: (f) => f.playlists.some((p) => p.title.startsWith("Gooners in Dubai")),
  },
  {
    id: "the-dubai-hammers",
    title: "The Dubai Hammers",
    line: "West Ham fans in the UAE.",
    match: (f) => f.playlists.some((p) => p.title.startsWith("The Dubai Hammers")),
  },
  {
    id: "carefree-in-the-uae",
    title: "Carefree in the UAE",
    line: "The Chelsea FC Supporters Club Dubai.",
    match: (f) => f.playlists.some((p) => p.title.includes("Carefree in the UAE")),
  },
  {
    id: "villa-europa-league-final",
    title: "Aston Villa Dubai",
    line: "Europa League final night at McGettigan's Factory.",
    match: (f) => f.playlists.some((p) => p.title.startsWith("Aston Villa Dubai")),
  },
  {
    id: "world-cup-fans-of-dubai",
    title: "World Cup 2026: The Fans of Dubai",
    line: "Every nation, one city.",
    match: (f) =>
      f.format !== "short_film" &&
      f.playlists.some((p) => p.title.includes("World Cup 2026")),
  },
  {
    id: "the-uncut-sessions",
    title: "The Uncut Sessions",
    line: "Fans, unfiltered and unedited.",
    match: (f) => /uncut|unedited|unfiltered/i.test(f.title) && f.format !== "short_film",
  },
  {
    id: "the-reflectives",
    title: "The Reflectives",
    line: "TRF's World Cup 2026 awards.",
    match: (f) => /reflectives/i.test(f.title),
  },
];

/** The three categories, in order. */
export const CATEGORIES = [
  { id: "documentaries", label: "Documentaries", line: "The fans, their clubs and their nights." },
  { id: "interviews", label: "Interviews", line: "One fan, the full conversation." },
  { id: "podcasts", label: "Podcasts", line: "The Set Piece and more. Debates, games and hot takes." },
];

const INTERVIEW = /\binterview|\buncut\b|\bunedited\b|\bunfiltered\b/i;
const PODCAST = /set piece|podcast/i;

/** Which category a piece of content belongs to, from its format and title. */
export function categoryFor(format, text) {
  if (format === "podcast" || PODCAST.test(text || "")) return "podcasts";
  if (INTERVIEW.test(text || "")) return "interviews";
  return "documentaries";
}

let cache;

export function getNetworkCatalogue() {
  if (cache) return cache;
  const films = getAllFilms()
    .filter((f) => f.youtube_id && f.slug)
    .map((f) => {
      const seconds = durationSeconds(f.duration);
      return {
        slug: f.slug,
        youtubeId: f.youtube_id,
        title: cleanTitle(f.title),
        fullTitle: f.title,
        clubs: f.clubs,
        venue: f.venue,
        format: f.format,
        date: f.published_at,
        seconds,
        length: durationLabel(seconds),
        playlists: f.playlists,
        vertical: f.format === "short_film",
        game: hasQuestions(f.slug),
        muxPlaybackId: muxPlaybackIdFor(f.slug),
        category: categoryFor(f.format, f.title),
      };
    });

  const longForm = films.filter((f) => !f.vertical && f.format !== "promo" && f.seconds > 120);
  const reels = films.filter((f) => f.vertical);
  const podcasts = films.filter((f) => f.format === "podcast");
  const shows = SHOWS.map((show) => ({
    id: show.id,
    title: show.title,
    line: show.line,
    films: films.filter(show.match).filter((f) => !f.vertical),
  })).filter((show) => show.films.length > 0);

  const clubCounts = new Map();
  for (const film of films) for (const club of film.clubs) clubCounts.set(club, (clubCounts.get(club) || 0) + 1);
  const clubs = [...clubCounts.entries()]
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .map(([name, count]) => ({ name, slug: clubSlug(name), count }));

  const playable = longForm.filter((f) => f.game);
  const hero =
    playable.find((f) => f.slug === "we-filmed-them-at-the-game-then-they-invited-us-home") ??
    playable[0] ??
    longForm[0];

  cache = { films, longForm, reels, podcasts, shows, clubs, hero, playable };
  return cache;
}

export function clubSlug(name) {
  return String(name).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
}

export function getFilm(slug) {
  return getNetworkCatalogue().films.find((f) => f.slug === slug) ?? null;
}

export function filmsForClubs(clubs = []) {
  const wanted = new Set(clubs.map((c) => c.toLowerCase()));
  return getNetworkCatalogue().longForm.filter((f) => f.clubs.some((c) => wanted.has(c.toLowerCase())));
}

/** The next films to offer after this one: same club first, then same show, then games. */
export function nextFilms(film, limit = 6) {
  const { longForm, playable } = getNetworkCatalogue();
  const sameClub = longForm.filter(
    (f) => f.slug !== film.slug && f.clubs.some((c) => film.clubs.includes(c)),
  );
  const pool = [...sameClub, ...playable, ...longForm];
  const seen = new Set([film.slug]);
  const out = [];
  for (const f of pool) {
    if (seen.has(f.slug)) continue;
    seen.add(f.slug);
    out.push(f);
    if (out.length >= limit) break;
  }
  return out;
}

/** A reel's "full episode": the long film it belongs with. */
export function fullEpisodeFor(reel) {
  const { longForm } = getNetworkCatalogue();
  const playlistIds = new Set(reel.playlists.map((p) => p.id));
  const samePlaylist = longForm.find((f) => f.playlists.some((p) => playlistIds.has(p.id)));
  if (samePlaylist) return samePlaylist;
  if (reel.clubs.length) {
    const sameClub = longForm.find((f) => f.clubs.some((c) => reel.clubs.includes(c)));
    if (sameClub) return sameClub;
  }
  return null;
}
