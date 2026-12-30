/**
 * The picture on a reel. YouTube no longer serves the tall "oardefault" picture,
 * and the uploaded covers are wide, so a tall crop cuts heads and words off.
 * A frame from inside the reel fills the tall card with the person in it.
 */
import { youtubeThumbnailUrl } from "@/lib/films/youtube";

const FRAMES = ["maxres2", "maxres1", "maxres3", "hq2", "hqdefault"];

/** Where the person stands off-centre: checked by eye, 30 Dec 2026. */
const POSITION = {
  "8iL9SwAA7Ps": "72% 50%",
  "2o-ivhtaqRo": "37% 50%",
  nDNqzyQC2nE: "58% 50%",
};

export function reelPicture(reel) {
  if (!reel.youtubeId) return { sources: [reel.poster] };
  return {
    sources: [reel.poster, ...FRAMES.map((q) => youtubeThumbnailUrl(reel.youtubeId, q))],
    position: POSITION[reel.youtubeId],
  };
}
