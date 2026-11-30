"use client";

import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { Check } from "lucide-react";
import Guide from "@/components/network/Guide";
import { useNetwork } from "@/components/network/NetworkShell";
import j from "@/components/network/join.module.css";
import s from "@/components/network/network.module.css";

export default function JoinFlow({ name, tiles, initial, allClubs }) {
  const router = useRouter();
  const { supabase, setMe } = useNetwork();
  const [picked, setPicked] = useState(initial);
  const [extra, setExtra] = useState([]);
  const [query, setQuery] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [guide, setGuide] = useState(false);

  const shown = useMemo(() => [...new Set([...tiles, ...extra])], [tiles, extra]);
  const suggestions = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (q.length < 2) return [];
    return allClubs.filter((c) => c.toLowerCase().includes(q) && !shown.includes(c)).slice(0, 6);
  }, [query, allClubs, shown]);

  function toggle(club) {
    setError("");
    setPicked((list) => (list.includes(club) ? list.filter((c) => c !== club) : [...list, club]));
  }

  function add(club) {
    setExtra((list) => [...list, club]);
    setPicked((list) => (list.includes(club) ? list : [...list, club]));
    setQuery("");
  }

  async function save() {
    if (!picked.length) {
      setError("Pick at least one club so the network can build around you.");
      return;
    }
    setSaving(true);
    setError("");
    const res = await fetch("/api/network/clubs", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ clubs: picked }),
    });
    setSaving(false);
    if (!res.ok) {
      setError("That didn't save. Try again.");
      return;
    }
    setGuide(true);
  }

  async function finish() {
    if (supabase) {
      await supabase.rpc("network_guide_done");
      setMe((prev) => (prev ? { ...prev, guide_seen: true } : prev));
    }
    router.push("/network");
    router.refresh();
  }

  return (
    <div className={s.wrap}>
      <div className={s.pageHead}>
        <div className={s.eyebrow}>Welcome{name ? `, ${name}` : ""}</div>
        <h1 className={`${s.display} ${s.pageTitle}`}>Pick your clubs</h1>
        <p className={s.pageLine}>The network rebuilds around them. Your first pick leads your home screen. Pick nations too.</p>
      </div>

      <div className={j.grid}>
        {shown.map((club) => {
          const on = picked.includes(club);
          const order = picked.indexOf(club);
          return (
            <button key={club} type="button" className={`${j.tile} ${on ? j.on : ""}`} onClick={() => toggle(club)} aria-pressed={on}>
              <span className={j.name}>{club}</span>
              {on ? (
                <span className={j.tick}>
                  {order === 0 ? "1st" : <Check aria-hidden />}
                </span>
              ) : null}
            </button>
          );
        })}
      </div>

      <label className={s.field} style={{ maxWidth: 420 }}>
        <span>Another club</span>
        <input className={s.input} value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search clubs" />
      </label>
      {suggestions.length ? (
        <div className={j.suggest}>
          {suggestions.map((club) => (
            <button key={club} type="button" className={j.sug} onClick={() => add(club)}>
              + {club}
            </button>
          ))}
        </div>
      ) : null}

      <div className={j.bar}>
        <div className={j.barIn}>
          <span className={j.count}>{picked.length ? `${picked.length} picked` : "Nothing picked yet"}</span>
          <button type="button" className={`${s.btn} ${s.btnRed}`} onClick={save} disabled={saving}>
            {saving ? "Saving" : "Continue"}
          </button>
        </div>
        {error ? <p className={s.err} role="alert">{error}</p> : null}
      </div>

      {guide ? <Guide onClose={finish} onDone={() => {}} finishLabel="Start watching" /> : null}
    </div>
  );
}
