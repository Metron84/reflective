"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowRight, Check, Ticket } from "lucide-react";
import { useNetwork } from "@/components/network/NetworkShell";
import l from "@/components/network/live.module.css";
import s from "@/components/network/network.module.css";

export default function Live({ events, links, myClubs }) {
  const { signedIn, supabase, joinHref, notify } = useNetwork();
  const [booked, setBooked] = useState({});

  useEffect(() => {
    if (!supabase) return;
    supabase.rpc("network_my_bookings").then(({ data }) => {
      if (!Array.isArray(data)) return;
      const map = {};
      for (const b of data) map[b.event_id] = b;
      setBooked(map);
    });
  }, [supabase]);

  return (
    <div className={s.wrap}>
      <div className={s.pageHead}>
        <div className={s.eyebrow}>Live</div>
        <h1 className={`${s.display} ${s.pageTitle}`}>Be in the room</h1>
        <p className={s.pageLine}>TRF nights are filmed. Register, bring your people, and you might end up on the network.</p>
      </div>

      {events.map((event) => (
        <EventCard
          key={`${event.id}-${booked[event.id] ? "booked" : "open"}`}
          event={event}
          booking={booked[event.id]}
          signedIn={signedIn}
          joinHref={joinHref}
          myClubs={myClubs}
          onBook={async (club, party, note) => {
            const { data, error } = await supabase.rpc("network_book", { p_event: event.id, p_club: club, p_party: party, p_note: note || null });
            if (error || !data?.ok) {
              notify("That didn't go through. Try again.");
              return false;
            }
            setBooked((prev) => ({ ...prev, [event.id]: { event_id: event.id, club, party_size: party } }));
            notify(event.date ? "You're booked in." : "You're on the list. We'll send you the date first.");
            return true;
          }}
        />
      ))}

      <section className={s.section}>
        <div className={s.eyebrow}>More TRF nights</div>
        <div className={`${s.grid3}`} style={{ marginTop: 12 }}>
          {links.map((link) => (
            <a key={link.href} href={link.href} className={l.link}>
              <b>{link.title}</b>
              <span>{link.line}</span>
              <em>
                Open <ArrowRight aria-hidden />
              </em>
            </a>
          ))}
        </div>
      </section>
    </div>
  );
}

function EventCard({ event, booking, signedIn, joinHref, myClubs, onBook }) {
  const defaultClub = event.clubs.find((c) => myClubs.includes(c)) ?? event.clubs[0];
  const [club, setClub] = useState(booking?.club ?? defaultClub);
  const [party, setParty] = useState(booking?.party_size ?? 2);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [editing, setEditing] = useState(false);

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    const ok = await onBook(club, party, note);
    setBusy(false);
    if (ok) setEditing(false);
  }

  return (
    <article className={l.event}>
      <div className={l.eventMain}>
        <div className={l.tags}>
          {event.date ? <span className={`${s.badge} ${s.badgeRed}`}>{event.date}</span> : null}
          {event.filmed ? <span className={s.badge}>Filmed for the network</span> : null}
        </div>
        <h2 className={`${s.display} ${l.eventTitle}`}>{event.title}</h2>
        <p className={s.pageLine}>{event.line}</p>
        <p className={l.venue}>{event.venue}</p>
        {/* Panel R19: no red "to be announced" badge. The open date is a small line, with what to do now. */}
        {!event.date ? <p className={l.soon}>The next night is being set now. Register and you hear the date first.</p> : null}
        <div className={l.clubs}>
          {event.clubs.map((c) => (
            <span key={c}>{c}</span>
          ))}
        </div>
      </div>
      <div className={l.eventSide}>
        {!signedIn ? (
          <>
            <p className={l.sideLine}>Join free to register your table.</p>
            <Link href={joinHref} className={`${s.btn} ${s.btnRed} ${s.btnBlock}`}>
              <Ticket aria-hidden /> Join and register
            </Link>
          </>
        ) : booking && !editing ? (
          <>
            <div className={l.done}>
              <Check aria-hidden />
              <div>
                <b>You&apos;re on the list</b>
                <span>
                  {booking.party_size} {booking.party_size === 1 ? "seat" : "seats"} with {booking.club}
                </span>
              </div>
            </div>
            <button type="button" className={`${s.btn} ${s.btnGhost} ${s.btnBlock}`} onClick={() => setEditing(true)} style={{ marginTop: 10 }}>
              Change it
            </button>
          </>
        ) : (
          <form onSubmit={submit}>
            <label className={s.field}>
              <span>Your club</span>
              <select className={s.input} value={club} onChange={(e) => setClub(e.target.value)}>
                {event.clubs.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </label>
            <label className={s.field}>
              <span>How many of you?</span>
              <select className={s.input} value={party} onChange={(e) => setParty(Number(e.target.value))}>
                {Array.from({ length: 12 }, (_, i) => i + 1).map((n) => (
                  <option key={n} value={n}>
                    {n}
                  </option>
                ))}
              </select>
            </label>
            <label className={s.field}>
              <span>Want to debate on stage? Tell us (optional)</span>
              <input className={s.input} value={note} onChange={(e) => setNote(e.target.value)} maxLength={300} />
            </label>
            <button type="submit" className={`${s.btn} ${s.btnRed} ${s.btnBlock}`} disabled={busy}>
              <Ticket aria-hidden /> {busy ? "Saving" : event.date ? "Book my table" : "Register my table"}
            </button>
          </form>
        )}
      </div>
    </article>
  );
}
