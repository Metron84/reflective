/**
 * Live YouTube uploads for the network.
 *
 * The films archive (content/films) is a snapshot from the last manual
 * sync. This reads the channel's uploads with the YouTube Data API on the
 * server, hourly, so anything posted since then appears on its own.
 * Hand-tagged archive entries always win; new uploads are added alongside.
 *
 * Quota: about 10 units an hour (the free tier is 10,000 a day).
 * Needs YOUTUBE_API_KEY (already in Vercel); YOUTUBE_CHANNEL_ID optional.
 */
import "server-only";

const API =
  (process.env.NODE_ENV !== "production" && process.env.NETWORK_YT_API_BASE) ||
  "https://www.googleapis.com/youtube/v3";
const REVALIDATE = 3600;
// @TheReflectiveFootball, checked against youtube.com/@TheReflectiveFootball (Dec 2026).
const TRF_CHANNEL_ID = "UCnGquVFEXU2UaZ5nbN55y_g";
const MAX_PAGES = 12; // 600 uploads

/** Last result, for the status check. Holds no secrets. */
export const youtubeStatus = { configured: false, ok: null, error: null, newUploads: 0, at: null };

async function yt(path, params) {
  const qs = new URLSearchParams({ ...params, key: process.env.YOUTUBE_API_KEY });
  const res = await fetch(`${API}/${path}?${qs}`, { next: { revalidate: REVALIDATE, tags: ["youtube-uploads"] } });
  if (!res.ok) {
    // Never log the URL: it carries the key.
    let reason = "";
    try {
      reason = (await res.json())?.error?.errors?.[0]?.reason ?? "";
    } catch {}
    throw new Error(`youtube_${path}_${res.status}${reason ? `_${reason}` : ""}`);
  }
  return res.json();
}

/**
 * Uploads not in `knownIds`, newest first: { videoId, title, date, duration }.
 * Returns [] when the key is missing or YouTube is unreachable.
 */
export async function getNewUploads(knownIds) {
  youtubeStatus.configured = Boolean(process.env.YOUTUBE_API_KEY);
  youtubeStatus.at = new Date().toISOString();
  if (!process.env.YOUTUBE_API_KEY) return [];
  try {
    // A channel's uploads playlist is its ID with UC swapped for UU: no lookup needed.
    const channelId = process.env.YOUTUBE_CHANNEL_ID || TRF_CHANNEL_ID;
    const uploads = channelId.startsWith("UC") ? `UU${channelId.slice(2)}` : null;
    if (!uploads) {
      Object.assign(youtubeStatus, { ok: false, error: "channel_not_found", newUploads: 0 });
      return [];
    }

    const fresh = [];
    let pageToken = "";
    for (let page = 0; page < MAX_PAGES; page += 1) {
      const data = await yt("playlistItems", {
        part: "contentDetails",
        playlistId: uploads,
        maxResults: "50",
        ...(pageToken ? { pageToken } : {}),
      });
      const items = data.items ?? [];
      for (const it of items) {
        const id = it.contentDetails?.videoId;
        if (id && !knownIds.has(id)) fresh.push(id);
      }
      // Uploads come newest first: once a whole page is already known, stop.
      if (!data.nextPageToken || items.every((it) => knownIds.has(it.contentDetails?.videoId))) break;
      pageToken = data.nextPageToken;
    }
    if (!fresh.length) {
      Object.assign(youtubeStatus, { ok: true, error: null, newUploads: 0 });
      return [];
    }

    const out = [];
    for (let i = 0; i < fresh.length; i += 50) {
      const data = await yt("videos", { part: "snippet,contentDetails,status", id: fresh.slice(i, i + 50).join(",") });
      for (const v of data.items ?? []) {
        if (v.status?.privacyStatus && v.status.privacyStatus !== "public") continue;
        if (v.snippet?.liveBroadcastContent && v.snippet.liveBroadcastContent !== "none") continue;
        out.push({
          videoId: v.id,
          title: v.snippet?.title ?? "",
          date: v.snippet?.publishedAt ?? null,
          duration: v.contentDetails?.duration ?? null,
        });
      }
    }
    Object.assign(youtubeStatus, { ok: true, error: null, newUploads: out.length });
    return out.sort((a, b) => String(b.date).localeCompare(String(a.date)));
  } catch (error) {
    Object.assign(youtubeStatus, { ok: false, error: String(error?.message || "unknown").slice(0, 80), newUploads: 0 });
    console.error("[network/youtube-live]", error?.message);
    return [];
  }
}
