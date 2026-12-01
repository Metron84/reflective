/**
 * One library for the network: YouTube films and Instagram posts merged into
 * shared categories. Source never decides where something lives; shape and
 * subject do. Reels are reels wherever they were posted; clubs collect every
 * film, reel and photo of their fans.
 */
import "server-only";
import { CATEGORIES, categoryFor, fullEpisodeFor, getNetworkCatalogue } from "@/lib/network/catalogue";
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

let pending = null;
let builtAt = 0;

async function build() {
  const cat = getNetworkCatalogue();
  const filmsBySlug = new Map(cat.films.map((f) => [f.slug, f]));
  const clubNames = cat.clubs.map((c) => c.name).sort((a, b) => b.length - a.length);
  const posts = instagramConfigured() ? await getInstagramPosts() : [];
  const ig = posts.map((p) => ({
    ...p,
    clubs: clubsForPost(p, clubNames, filmsBySlug),
    // A post takes its film's category; otherwise its caption decides.
    category: p.film ? filmsBySlug.get(p.film.slug)?.category ?? categoryFor(null, p.caption) : categoryFor(null, `${p.title}\n${p.caption}`),
  }));

  // Reels: YouTube shorts and Instagram reels in one feed, newest first.
  const reels = [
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
          full: p.film,
          date: p.date,
          category: p.category,
        };
      }),
    ...cat.reels.map((reel) => {
      const full = fullEpisodeFor(reel);
      return {
        slug: reel.slug,
        youtubeId: reel.youtubeId,
        title: reel.title,
        clubs: reel.clubs,
        poster: null,
        full: full ? { slug: full.slug, title: full.title } : null,
        date: reel.date,
        category: INTERVIEW_OR_PODCAST(reel.fullTitle) ? categoryFor(null, reel.fullTitle) : full?.category ?? "documentaries",
      };
    }),
  ].sort((a, b) => time(b.date) - time(a.date));

  // Gallery: photos, albums, and videos Instagram won't hand over (licensed music).
  const gallery = ig.filter((p) => !((p.kind === "reel" || p.kind === "video") && p.playable));

  const clubCounts = new Map(cat.clubs.map((c) => [c.name, c.count]));
  for (const item of [...reels.filter((r) => r.video), ...gallery])
    for (const club of item.clubs) clubCounts.set(club, (clubCounts.get(club) || 0) + 1);
  const clubs = cat.clubs
    .map((c) => ({ ...c, count: clubCounts.get(c.name) ?? c.count }))
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));

  // The three categories, each holding full episodes and the reels cut from them.
  const categories = CATEGORIES.map((c) => ({
    ...c,
    // Every horizontal piece counts, including short podcast clips.
    films: cat.films
      .filter((f) => !f.vertical && f.format !== "promo" && f.category === c.id)
      .sort((a, b) => time(b.date) - time(a.date)),
    reels: reels.filter((r) => r.category === c.id),
  }));

  return { ...cat, reels, gallery, clubs, categories };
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
