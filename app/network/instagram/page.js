import Link from "next/link";
import InstagramGallery from "@/components/network/InstagramGallery";
import { getInstagramPosts, instagramConfigured } from "@/lib/network/instagram";
import s from "@/components/network/network.module.css";

export const metadata = { title: "Instagram" };
export const revalidate = 900;

export default async function InstagramPage({ searchParams }) {
  const query = await searchParams;
  const posts = instagramConfigured() ? await getInstagramPosts() : [];
  const reels = posts.filter((p) => p.kind === "reel" || p.kind === "video").length;

  return (
    <div className={s.wrap}>
      <div className={s.pageHead}>
        <div className={s.eyebrow}>@thereflectivefootball</div>
        <h1 className={`${s.display} ${s.pageTitle}`}>Everything from Instagram</h1>
        <p className={s.pageLine}>
          {posts.length
            ? `${posts.length} posts, ${reels} reels. New posts land here on their own.`
            : "Every TRF post lands here on its own, ready to watch without leaving the network."}
        </p>
        <div className={s.heroBtns}>
          <Link href="/network/reels" className={`${s.btn} ${s.btnRed}`}>
            Swipe the reels
          </Link>
          <Link href="/network" className={`${s.btn} ${s.btnGhost}`}>
            Watch the films
          </Link>
        </div>
      </div>
      {posts.length ? <InstagramGallery posts={posts} openId={query?.open ?? null} /> : null}
    </div>
  );
}
