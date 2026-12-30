/**
 * One library for the network: YouTube films and Instagram posts merged into
 * shared categories. Source never decides where something lives; shape and
 * subject do. Reels are reels wherever they were posted; clubs collect every
 * film, reel and photo of their fans.
 */
import "server-only";
import { CATEGORIES, categoryFor, cleanTitle, durationLabel, durationSeconds, fullEpisodeFor, getNetworkCatalogue } from "@/lib/network/catalogue";
import { getNewUploads } from "@/lib/network/youtube-live";
import { mixReels, spread } from "@/lib/network/reel-mix";
import { getInstagramPosts, instagramConfigured } from "@/lib/network/instagram";

const INTERVIEW_OR_PODCAST = (text) => categoryFor(null, text) !== "documentaries";
const time = (d) => Date.parse(d ?? "") || 0;
const escape = (x) => x.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** Clubs a post is about: its matched film's clubs, plus clubs named in the caption. */
function clubsForPost(post, clubNames, filmsBySlug) {
  const found = new Set(post.film ? filmsBySlug.get(post.film.slug)?.clubs ?? [] : []);
  const text = `${post.title}\n${post.caption}`;
  for (const name of clubNames) {
    if (new RegExp(`(^|[^\\p{L}])#?${escape(name)}($|[^\\p{L}])`, "iu").test(text)) found.add(name);
  }
  return [...found];
}

function slugify(text) {
  return String(text || "")
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 72);
}

/**
 * Titles that lost a letter or a quote mark on YouTube itself. The missing words
 * come from the reels' own covers. Links keep the YouTube wording.
 */
const TITLE_FIXES = {
  kh_K0JncPRg: "8 Kids, 1 Coach: Why Small Groups Work",
  "3neSneH5uwo": "VAR Has Gone Too Far",
  bYL75Er2t64: "How I Became the Zigga Zaga Guy",
  HnlDGYY0JKA: "Is This the Most Honest Fan Rivalry in Dubai?",
  yYxGmaLC7QY: "\"Your Finger Is Offside, It's Ridiculous\": England Fans on VAR",
  AODOuzXeuaA: "A PSG Ultra's Message to France: \"Football Is for the Fans\"",
  mMfHD0QlCfo: "\"He's One of Us Now\": How PSG Fans Forgave Mbappé",
};

/** A new upload, shaped like an archive film. Format and clubs come from its title and length. */
function liveFilm(v, clubNames, usedSlugs) {
  const seconds = durationSeconds(v.duration);
  const podcast = /set piece|podcast/i.test(v.title);
  const format = podcast ? "podcast" : seconds > 0 && seconds <= 180 ? "short_film" : "catchmentary";
  let slug = slugify(cleanTitle(v.title)) || v.videoId.toLowerCase();
  if (usedSlugs.has(slug)) slug = `${slug.slice(0, 60)}-${v.videoId.toLowerCase()}`;
  usedSlugs.add(slug);
  const clubs = clubNames.filter((name) => new RegExp(`(^|[^\\p{L}])#?${escape(name)}($|[^\\p{L}])`, "iu").test(v.title));
  return {
    slug,
    youtubeId: v.videoId,
    title: TITLE_FIXES[v.videoId] ?? cleanTitle(v.title),
    fullTitle: v.title,
    clubs,
    venue: null,
    format,
    date: v.date,
    seconds,
    length: durationLabel(seconds),
    playlists: [],
    vertical: format === "short_film",
    game: false,
    muxPlaybackId: null,
    category: categoryFor(format, v.title),
    live: true,
  };
}

let pending = null;
let builtAt = 0;

async function build() {
  const base = getNetworkCatalogue();
  // New YouTube uploads since the last archive sync, newest first.
  const baseClubNames = base.clubs.map((c) => c.name).sort((a, b) => b.length - a.length);
  const usedSlugs = new Set(base.films.map((f) => f.slug));
  const uploads = await getNewUploads(new Set(base.films.map((f) => f.youtubeId)));
  const fresh = uploads.map((v) => liveFilm(v, baseClubNames, usedSlugs));
  const cat = {
    ...base,
    films: [...fresh, ...base.films],
    longForm: [...fresh.filter((f) => !f.vertical && f.seconds > 120), ...base.longForm],
    reels: [...fresh.filter((f) => f.vertical), ...base.reels],
    podcasts: [...fresh.filter((f) => f.format === "podcast"), ...base.podcasts],
  };
  const filmsBySlug = new Map(cat.films.map((f) => [f.slug, f]));
  const clubNames = cat.clubs.map((c) => c.name).sort((a, b) => b.length - a.length);
  const posts = instagramConfigured() ? await getInstagramPosts() : [];
  const ig = posts.map((p) => ({
    ...p,
    clubs: clubsForPost(p, clubNames, filmsBySlug),
    // A post takes its film's category; otherwise its caption decides.
    category: p.film ? filmsBySlug.get(p.film.slug)?.category ?? categoryFor(null, p.caption) : categoryFor(null, `${p.title}\n${p.caption}`),
  }));

  // Reels: YouTube shorts and Instagram reels in one feed, mixed so no face repeats back to back.
  const reels = mixReels([
    ...ig
      .filter((p) => (p.kind === "reel" || p.kind === "video") && p.playable)
      .map((p) => {
        const slide = p.slides.find((sl) => sl.type === "video" && sl.src);
        return {
          slug: p.id,
          title: p.title || "New from TRF",
          clubs: p.clubs,
          video: slide.src,
          poster: slide.poster ?? p.poster,
          full: p.film ? { ...p.film, seconds: filmsBySlug.get(p.film.slug)?.seconds ?? null } : null,
          date: p.date,
          category: p.category,
        };
      }),
    ...cat.reels.map((reel) => {
      const full = fullEpisodeFor(reel);
      return {
        slug: reel.slug,
        youtubeId: reel.youtubeId,
        title: TITLE_FIXES[reel.youtubeId] ?? reel.title,
        clubs: reel.clubs,
        poster: null,
        full: full ? { slug: full.slug, title: full.title, seconds: full.seconds ?? null } : null,
        date: reel.date,
        category: INTERVIEW_OR_PODCAST(reel.fullTitle) ? categoryFor(null, reel.fullTitle) : full?.category ?? "documentaries",
      };
    }),
  ].sort((a, b) => time(b.date) - time(a.date)));

  // Gallery: photos, albums, and videos Instagram won't hand over (licensed music).
  const gallery = ig.filter((p) => !((p.kind === "reel" || p.kind === "video") && p.playable));

  const clubCounts = new Map(cat.clubs.map((c) => [c.name, c.count]));
  for (const item of [...fresh, ...reels.filter((r) => r.video), ...gallery])
    for (const club of item.clubs) clubCounts.set(club, (clubCounts.get(club) || 0) + 1);
  // Each club's tile shows a real still from one of its films (panel R13): fans, not graphics,
  // and no two clubs share a still.
  const usedStills = new Set();
  const isFans = (f) => f.format !== "promo" && !/\b(best|reflectives?|awards?)\b/i.test(f.title);
  const stillFor = (name) => {
    const own = cat.longForm.filter((f) => f.clubs.includes(name));
    const pick = own.find((f) => isFans(f) && !usedStills.has(f.youtubeId)) ?? own.find((f) => !usedStills.has(f.youtubeId)) ?? own[0];
    if (pick) usedStills.add(pick.youtubeId);
    return pick?.youtubeId ?? null;
  };
  const clubs = cat.clubs
    .map((c) => ({ ...c, count: clubCounts.get(c.name) ?? c.count }))
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name))
    .map((c) => ({ ...c, still: stillFor(c.name) }));

  // The three categories, each holding full episodes and the reels cut from them.
  const categories = CATEGORIES.map((c) => ({
    ...c,
    // Every horizontal piece counts, including short podcast clips.
    films: cat.films
      .filter((f) => !f.vertical && f.format !== "promo" && f.category === c.id)
      .sort((a, b) => time(b.date) - time(a.date)),
    reels: spread(reels.filter((r) => r.category === c.id)),
  }));

  return { ...cat, reels, gallery, clubs, categories, freshCount: fresh.length };
}

/** The merged library. Rebuilt at most every 15 minutes, in step with the Instagram refresh. */
export async function getLibrary() {
  if (!pending || Date.now() - builtAt > 900_000) {
    builtAt = Date.now();
    pending = build().catch((error) => {
      pending = null;
      throw error;
    });
  }
  return pending;
}

/** A film by slug, including uploads newer than the archive. */
export async function getLibraryFilm(slug) {
  return (await getLibrary()).films.find((f) => f.slug === slug) ?? null;
}

/** Long films for these clubs, newest uploads included. */
export async function libraryFilmsForClubs(clubs = []) {
  const wanted = new Set(clubs.map((c) => c.toLowerCase()));
  return (await getLibrary()).longForm.filter((f) => f.clubs.some((c) => wanted.has(c.toLowerCase())));
}

/** What to offer after a film: same club first, then games, then the rest. */
export async function libraryNextFilms(film, limit = 6) {
  const { longForm, playable } = await getLibrary();
  const sameClub = longForm.filter((f) => f.slug !== film.slug && f.clubs.some((c) => film.clubs.includes(c)));
  const seen = new Set([film.slug]);
  const out = [];
  for (const f of [...sameClub, ...playable, ...longForm]) {
    if (seen.has(f.slug)) continue;
    seen.add(f.slug);
    out.push(f);
    if (out.length >= limit) break;
  }
  return out;
}
