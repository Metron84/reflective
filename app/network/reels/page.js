import ReelsFeed from "@/components/network/ReelsFeed";
import { fullEpisodeFor, getNetworkCatalogue } from "@/lib/network/catalogue";

export const metadata = { title: "Reels" };

export default async function ReelsPage({ searchParams }) {
  const query = await searchParams;
  const { reels } = getNetworkCatalogue();
  const items = reels.map((reel) => {
    const full = fullEpisodeFor(reel);
    return {
      slug: reel.slug,
      youtubeId: reel.youtubeId,
      title: reel.title,
      clubs: reel.clubs,
      full: full ? { slug: full.slug, title: full.title } : null,
    };
  });
  const start = items.findIndex((r) => r.slug === query?.start);
  const ordered = start > 0 ? [...items.slice(start), ...items.slice(0, start)] : items;
  return <ReelsFeed reels={ordered} />;
}
