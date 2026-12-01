import ReelsFeed from "@/components/network/ReelsFeed";
import { getLibrary } from "@/lib/network/library";

export const metadata = { title: "Reels" };

export default async function ReelsPage({ searchParams }) {
  const query = await searchParams;
  const { reels } = await getLibrary();
  const start = reels.findIndex((r) => r.slug === query?.start);
  const ordered = start > 0 ? [...reels.slice(start), ...reels.slice(0, start)] : reels;
  return <ReelsFeed reels={ordered} />;
}
