import "server-only";
import { artFor } from "@/lib/network/art";
import { posterFor } from "@/lib/network/posters";

/** The films that open the home screen, in running order (YouTube IDs). Films not in the library are skipped. */
const MARQUEE = ["RyvKEf5OFdk", "-5j_5nde0dE", "Vi1dg8jQxU8", "1TNQs-ERtds", "fXfQEdPjGn4", "ViD5W8WsH1w"];

/** Faces chosen by hand, so each fanbase is seen in its own colours. The rest are found below. */
const FACES = {
  Arsenal: "7UFWTZ6Qa3k",
  Belgium: "vqDfM_M6HQw",
  Brazil: "3-KgdQD4vKo",
  Chelsea: "Ld2byC4MfZ0",
  Egypt: "1TNQs-ERtds",
  England: "iZqUA_V0HnM",
  Japan: "dcKWNkiqeyY",
  Portugal: "Q7yAEPYC4KI",
  Scotland: "ysl7RLF7m4s",
  Spain: "lrRfE5PHSZI",
  "West Ham": "7FymU0koFlE",
};

const isFans = (f) => f.format !== "promo" && f.format !== "podcast" && !/\b(best|reflectives?|awards?)\b/i.test(f.title);

/** A face for every club: a picture from one of its own films, and no two clubs share one. */
export function clubsWithFaces({ clubs, longForm }) {
  const used = new Set();
  // Clubs with the fewest films choose first, so everyone gets their own.
  const own = new Map(clubs.map((c) => [c.name, longForm.filter((f) => f.clubs.includes(c.name) && artFor(f.youtubeId))]));
  const face = new Map();
  for (const club of clubs) {
    const id = FACES[club.name];
    if (id && longForm.some((f) => f.youtubeId === id)) {
      used.add(id);
      face.set(club.name, id);
    }
  }
  for (const club of [...clubs].filter((c) => !face.has(c.name)).sort((a, b) => own.get(a.name).length - own.get(b.name).length)) {
    const films = own.get(club.name).slice().sort((a, b) => a.clubs.length - b.clubs.length);
    const pick = films.find((f) => isFans(f) && !used.has(f.youtubeId)) ?? films.find((f) => !used.has(f.youtubeId)) ?? null;
    if (pick) used.add(pick.youtubeId);
    face.set(club.name, pick?.youtubeId ?? null);
  }
  return clubs.map((c) => ({ ...c, art: face.get(c.name), films: longForm.filter((f) => f.clubs.includes(c.name)).length }));
}

/** The first film in a list that has a picture, for the top of a page. */
export function faceOf(films) {
  return (films.find((f) => isFans(f) && artFor(f.youtubeId)) ?? films.find((f) => artFor(f.youtubeId)))?.youtubeId ?? null;
}

/** What the opening screen needs for each film. `first` (a fan's own club, say) goes to the front. */
export function marqueeFilms({ films }, first = null) {
  const byId = new Map(films.map((f) => [f.youtubeId, f]));
  const ids = [...new Set([first?.youtubeId, ...MARQUEE])].filter((id) => byId.has(id) && artFor(id) && posterFor(id)).slice(0, 6);
  return ids.map((id) => {
    const film = byId.get(id);
    const art = artFor(id);
    return { id, name: film.title, href: `/network/watch/${film.slug}`, src: art.src, title: art.title, sub: art.sub, light: art.light, line: posterFor(id).line, length: film.length, thumb: `/posters/${id}-480.webp` };
  });
}

/** Every film poster, for the wall. The podcast covers sit this one out. */
export function wallPosters({ longForm }) {
  return longForm.filter((f) => artFor(f.youtubeId)).map((f) => f.youtubeId);
}
