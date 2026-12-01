/**
 * Instagram import for the TRF Network.
 *
 * Reads every post on TRF's Instagram professional account through the
 * Instagram API with Instagram Login, server side only. New posts appear on
 * the network within 15 minutes (fetch revalidation). Nothing is copied by
 * hand and nothing plays in an Instagram embed: videos play in TRF's own
 * <video> element, so there is no Instagram branding and no tap-out.
 *
 * Setup (Melo, in Vercel, never via chat):
 *   INSTAGRAM_ACCESS_TOKEN  long-lived Instagram User token (Meta App Dashboard,
 *                           Instagram > API setup with Instagram business login).
 * The weekly cron /api/cron/network/instagram-refresh keeps the token alive.
 *
 * Known limit: Instagram omits media_url on videos that use licensed music.
 * Those posts show their cover and open the matching film instead; the
 * permanent fix is uploading the master files to Mux.
 */
import "server-only";
import { getNetworkCatalogue } from "@/lib/network/catalogue";

const API = "https://graph.instagram.com/v26.0";
const FIELDS = [
  "id",
  "caption",
  "media_type",
  "media_product_type",
  "media_url",
  "thumbnail_url",
  "permalink",
  "timestamp",
  "children{media_type,media_url,thumbnail_url}",
].join(",");
const MAX_PAGES = 12; // 12 x 50 = 600 posts
const REVALIDATE = 900; // 15 minutes

export function instagramConfigured() {
  return Boolean(process.env.INSTAGRAM_ACCESS_TOKEN) || mockEnabled();
}

function mockEnabled() {
  return process.env.NODE_ENV !== "production" && process.env.NETWORK_IG_MOCK === "1";
}

async function fetchAllMedia(token) {
  const out = [];
  let url = `${API}/me/media?fields=${encodeURIComponent(FIELDS)}&limit=50&access_token=${encodeURIComponent(token)}`;
  for (let page = 0; url && page < MAX_PAGES; page += 1) {
    const res = await fetch(url, { next: { revalidate: REVALIDATE, tags: ["instagram"] } });
    if (!res.ok) {
      // Never log the URL: it carries the token.
      console.error("[network/instagram] media fetch failed", res.status);
      break;
    }
    const json = await res.json();
    out.push(...(json.data ?? []));
    url = json.paging?.next ?? null;
  }
  return out;
}

/** First line of the caption, without hashtags, mentions or emoji. */
export function captionTitle(caption) {
  const line = String(caption || "")
    .split("\n")
    .map((l) => l.trim())
    .find((l) => l.replace(/[#@]\S+/g, "").trim().length > 0);
  if (!line) return "";
  const clean = line
    .replace(/[#@]\S+/g, "")
    .replace(/[\u{1F1E6}-\u{1F1FF}\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE0F}\u{200D}]/gu, "")
    .replace(/\s{2,}/g, " ")
    .trim();
  return clean.length > 90 ? `${clean.slice(0, 87).trimEnd()}...` : clean;
}

/** The caption without its title line and trailing hashtags. */
function captionBody(caption, title) {
  const lines = String(caption || "")
    .replace(/(\s*#\S+)+\s*$/g, "")
    .trim()
    .split("\n");
  if (title && captionTitle(lines[0]) === title.replace(/\.\.\.$/, "")) lines.shift();
  return lines.join("\n").trim();
}

/** The long film a post belongs to: an explicit link first, then a title match. */
function matchFilm(caption, longForm) {
  const text = String(caption || "").toLowerCase();
  if (!text) return null;
  for (const film of longForm) {
    if (text.includes(`/films/${film.slug}`) || text.includes(film.youtubeId.toLowerCase())) return film;
  }
  for (const film of longForm) {
    const title = film.title.toLowerCase();
    if (title.length >= 14 && text.includes(title)) return film;
  }
  return null;
}

function normalise(raw, longForm) {
  const kind =
    raw.media_type === "CAROUSEL_ALBUM"
      ? "carousel"
      : raw.media_type === "VIDEO"
        ? raw.media_product_type === "REELS"
          ? "reel"
          : "video"
        : "photo";
  const slides =
    kind === "carousel"
      ? (raw.children?.data ?? []).map((c) => ({
          type: c.media_type === "VIDEO" ? "video" : "photo",
          src: c.media_type === "VIDEO" ? c.media_url ?? null : c.media_url ?? null,
          poster: c.thumbnail_url ?? (c.media_type === "VIDEO" ? null : c.media_url) ?? null,
        }))
      : [
          {
            type: kind === "photo" ? "photo" : "video",
            src: raw.media_url ?? null,
            poster: raw.thumbnail_url ?? (kind === "photo" ? raw.media_url : null) ?? null,
          },
        ];
  const film = matchFilm(raw.caption, longForm);
  return {
    id: `ig-${raw.id}`,
    kind,
    title: captionTitle(raw.caption),
    caption: captionBody(raw.caption, captionTitle(raw.caption)),
    date: raw.timestamp ?? null,
    poster: slides[0]?.poster ?? slides[0]?.src ?? null,
    slides: slides.filter((sl) => sl.src || sl.poster),
    playable: slides.some((sl) => sl.type === "video" && sl.src),
    film: film ? { slug: film.slug, title: film.title } : null,
  };
}

/** Every Instagram post, newest first, ready for the network. */
export async function getInstagramPosts() {
  const token = process.env.INSTAGRAM_ACCESS_TOKEN;
  let raw = [];
  if (token) {
    try {
      raw = await fetchAllMedia(token);
    } catch (error) {
      console.error("[network/instagram] fetch error", error?.message);
      raw = [];
    }
  } else if (mockEnabled()) {
    raw = (await import("@/lib/network/instagram-mock")).default;
  }
  const { longForm } = getNetworkCatalogue();
  return raw
    .map((item) => normalise(item, longForm))
    .filter((p) => p.slides.length > 0)
    .sort((a, b) => String(b.date).localeCompare(String(a.date)));
}

/** Keep the long-lived token alive (valid 60 days; refreshed weekly). */
export async function refreshInstagramToken() {
  const token = process.env.INSTAGRAM_ACCESS_TOKEN;
  if (!token) return { ok: false, error: "not_configured" };
  const res = await fetch(
    `https://graph.instagram.com/refresh_access_token?grant_type=ig_refresh_token&access_token=${encodeURIComponent(token)}`,
    { cache: "no-store" },
  );
  if (!res.ok) return { ok: false, error: `refresh_failed_${res.status}` };
  const json = await res.json();
  // Only the expiry is returned to the caller; the token itself never leaves the server.
  return { ok: true, expiresInDays: Math.round((json.expires_in ?? 0) / 86400) };
}
