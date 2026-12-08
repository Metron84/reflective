import Link from "next/link";
import { EditRail, SpotlightBlock } from "@/components/network/Edit";
import { getEdit, SPOTLIGHT_CONTACT } from "@/lib/network/edit";
import s from "@/components/network/network.module.css";
import e from "@/components/network/edit.module.css";

export const metadata = { title: "The Edit" };

export default async function EditPage() {
  const edit = await getEdit();
  return (
    <div className={s.wrap}>
      <div className={s.pageHead}>
        <div className={s.eyebrow}>The Monthly Edit</div>
        <h1 className={`${s.display} ${s.pageTitle}`}>Curated. Never for sale.</h1>
        <p className={s.pageLine}>Every month TRF picks the films worth your time. A new Edit lands with each monthly release.</p>
        <div className={e.rules}>
          <div className={e.rule}>The Edit is chosen by TRF alone. No club, sponsor or partner can buy a place in it.</div>
          <div className={e.rule}>The Club Spotlight is a paid partnership for one supporters club a month. It is always labelled.</div>
          <div className={e.rule}>The Spotlight sits next to the Edit, never inside it.</div>
        </div>
      </div>
      <EditRail edit={edit} />
      <SpotlightBlock spotlight={edit.spotlight} />
      <div className={s.heroBtns} style={{ marginBottom: 30 }}>
        <a href={SPOTLIGHT_CONTACT} className={`${s.btn} ${s.btnGhost}`}>
          {edit.spotlight ? "Ask about the Spotlight" : "Put your club in the Spotlight"}
        </a>
        <Link href="/network/world-cup" className={`${s.btn} ${s.btnGhost}`}>
          World Cup 2026 in Dubai
        </Link>
        <Link href="/network" className={`${s.btn} ${s.btnRed}`}>
          Back to your home
        </Link>
      </div>
    </div>
  );
}
