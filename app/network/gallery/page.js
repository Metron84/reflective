import Link from "next/link";
import InstagramGallery from "@/components/network/InstagramGallery";
import { getLibrary } from "@/lib/network/library";
import s from "@/components/network/network.module.css";

export const metadata = { title: "Gallery" };

export default async function GalleryPage({ searchParams }) {
  const query = await searchParams;
  const { gallery } = await getLibrary();

  return (
    <div className={s.wrap}>
      <div className={s.pageHead}>
        <div className={s.eyebrow}>Gallery</div>
        <h1 className={`${s.display} ${s.pageTitle}`}>The fans, frame by frame</h1>
        <p className={s.pageLine}>
          {gallery.length ? `${gallery.length} photos and albums. New ones land here on their own.` : "Photos and albums land here on their own."}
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
      {gallery.length ? <InstagramGallery posts={gallery} openId={query?.open ?? null} /> : null}
    </div>
  );
}
