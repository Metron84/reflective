import ReelsFeed from "@/components/network/ReelsFeed";
import { fullEpisodeFor, getNetworkCatalogue } from "@/lib/network/catalogue";
import { getInstagramPosts, instagramConfigured } from "@/lib/network/instagram";

export const metadata = { title: "Reels" };

export default async function ReelsPage({ searchParams }) {
  const query = await searchParams;
  const { reels } = getNetworkCatalogue();
  // Instagram reels first (newest), played in TRF's own player.
  const posts = instagramConfigured() ? await getInstagramPosts() : [];
  const fromInstagram = posts
    .filter((p) => (p.kind === "reel" || p.kind === "video") && p.playable)
    .map((p) => {
      const slide = p.slides.find((sl) => sl.type === "video" && sl.src);
      return {
        slug: p.id,
        title: p.title || "New from TRF",
        label: "New",
        clubs: [],
        video: slide.src,
        poster: slide.poster ?? p.poster,
        full: p.film,
      };
    });
  const items = [
    ...fromInstagram,
    ...reels.map((reel) => {
      const full = fullEpisodeFor(reel);
      return {
        slug: reel.slug,
        youtubeId: reel.youtubeId,
        title: reel.title,
        clubs: reel.clubs,
        full: full ? { slug: full.slug, title: full.title } : null,
      };
    }),
  ];
  const start = items.findIndex((r) => r.slug === query?.start);
  const ordered = start > 0 ? [...items.slice(start), ...items.slice(0, start)] : items;
  return <ReelsFeed reels={ordered} />;
}
