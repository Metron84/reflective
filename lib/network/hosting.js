/**
 * Films TRF hosts itself (Mux). Add a film here once its Mux asset is ready:
 *   "film-slug": "MUX_PLAYBACK_ID",
 * A film listed here plays in the TRF player (no YouTube branding) and always
 * scores points; run scripts/network-seed.mjs afterwards so the database marks
 * it self_hosted.
 */
export const SELF_HOSTED = {};

export function muxPlaybackIdFor(slug) {
  return SELF_HOSTED[slug] ?? null;
}
