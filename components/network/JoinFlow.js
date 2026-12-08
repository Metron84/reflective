"use client";

import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { Check, Search } from "lucide-react";
import j from "@/components/network/join.module.css";
import s from "@/components/network/network.module.css";

/** Step 2 of joining: your name and your clubs. Then back to the film you were watching, or home. */
export default function JoinFlow({ firstTime, name: initialName, consent: initialConsent, tiles, initial, allClubs, then = null }) {
  const router = useRouter();
  const [name, setName] = useState(initialName);
  const [consent, setConsent] = useState(initialConsent);
  const [adult, setAdult] = useState(!firstTime);
  const [picked, setPicked] = useState(initial);
  const [extra, setExtra] = useState([]);
  const [query, setQuery] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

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
    if (!name.trim()) return setError("Add the name you want on your Fan Card.");
    if (!picked.length) return setError("Pick at least one club so the network can build around you.");
    if (!adult) return setError("The TRF Network is for over-18s. Tick the box to confirm.");
    setSaving(true);
    setError("");
    const res = await fetch("/api/auth/welcome", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ preferredName: name.trim(), clubs: picked, marketingConsent: consent, network: true, ageAttested: adult }),
    });
    setSaving(false);
    if (!res.ok) return setError("That didn't save. Try again.");
    router.push(then || "/network");
    router.refresh();
  }

  return (
    <div className={`${s.wrap} ${j.page}`}>
      <div className={s.pageHead}>
        {firstTime ? (
          <div className={j.stepper} aria-label="Step 2 of 2">
            <span className={j.stepDone} />
            <span className={j.stepOn} />
          </div>
        ) : null}
        <div className={s.eyebrow}>{firstTime ? "Almost in" : "Your clubs"}</div>
        <h1 className={`${s.display} ${s.pageTitle}`}>{firstTime ? "Make it yours" : "Pick your clubs"}</h1>
        <p className={s.pageLine}>The network rebuilds around your clubs. Your first pick leads your home screen. Nations count too.</p>
      </div>

      <label className={s.field} style={{ maxWidth: 420 }}>
        <span>Name on your Fan Card</span>
        <input className={s.input} value={name} onChange={(e) => setName(e.target.value.slice(0, 40))} placeholder="Your name" autoComplete="given-name" />
      </label>

      <div className={j.grid}>
        {shown.map((club) => {
          const on = picked.includes(club);
          const order = picked.indexOf(club);
          return (
            <button key={club} type="button" className={`${j.tile} ${on ? j.on : ""}`} onClick={() => toggle(club)} aria-pressed={on}>
              <span className={j.name}>{club}</span>
              {on ? <span className={j.tick}>{order === 0 ? "1st" : <Check aria-hidden />}</span> : null}
            </button>
          );
        })}
      </div>

      <label className={`${s.field} ${j.searchField}`}>
        <span>Another club</span>
        <span className={j.searchWrap}>
          <Search aria-hidden />
          <input className={s.input} value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search clubs" />
        </span>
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

      {firstTime ? (
        <label className={j.consent}>
          <input type="checkbox" checked={adult} onChange={(e) => setAdult(e.target.checked)} />
          <span>I&apos;m 18 or over. The TRF Network is for adults only.</span>
        </label>
      ) : null}

      <label className={j.consent}>
        <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} />
        <span>Send me TRF news and invites to nights in Dubai.</span>
      </label>

      <div className={j.bar}>
        <div className={j.barIn}>
          <span className={j.count}>{picked.length ? `${picked.length} picked` : "Nothing picked yet"}</span>
          <button type="button" className={`${s.btn} ${s.btnRed}`} onClick={save} disabled={saving}>
            {saving ? "Saving" : firstTime ? "Enter the network" : "Save"}
          </button>
        </div>
        {error ? (
          <p className={s.err} role="alert">
            {error}
          </p>
        ) : null}
      </div>
    </div>
  );
}
