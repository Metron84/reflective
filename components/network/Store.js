"use client";

import Link from "next/link";
import { useState } from "react";
import { X, Check, Gift, Users } from "lucide-react";
import { useNetwork } from "@/components/network/NetworkShell";
import { MEMBERSHIP, formatPoints } from "@/lib/network/points";
import st from "@/components/network/store.module.css";
import s from "@/components/network/network.module.css";

function Art({ kind }) {
  if (kind === "gift") {
    return (
      <svg viewBox="0 0 160 100" className={st.art} aria-hidden>
        <rect x="18" y="16" width="124" height="68" rx="10" fill="#F2EDE4" />
        <rect x="18" y="16" width="124" height="16" fill="#D8232A" />
        <text x="30" y="66" fontFamily="var(--font-display)" fontSize="20" fill="#0A111F">AED 50</text>
      </svg>
    );
  }
  if (kind === "pack") {
    return (
      <svg viewBox="0 0 160 100" className={st.art} aria-hidden>
        <rect x="40" y="12" width="56" height="78" rx="6" fill="#1E283C" stroke="#F2EDE4" strokeOpacity="0.4" transform="rotate(-10 68 51)" />
        <rect x="56" y="10" width="56" height="78" rx="6" fill="#D8232A" />
        <text x="84" y="54" textAnchor="middle" fontFamily="var(--font-display)" fontSize="14" fill="#F2EDE4">TRF</text>
      </svg>
    );
  }
  if (kind === "card") {
    return (
      <svg viewBox="0 0 160 100" className={st.art} aria-hidden>
        <rect x="56" y="8" width="54" height="84" rx="6" fill="#F2EDE4" />
        <circle cx="83" cy="38" r="14" fill="#0A111F" />
        <rect x="64" y="58" width="38" height="6" rx="3" fill="#D8232A" />
        <rect x="68" y="70" width="30" height="4" rx="2" fill="#0A111F" opacity="0.4" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 160 100" className={st.art} aria-hidden>
      <path d="M58 14 L40 26 L48 42 L56 38 L56 90 L104 90 L104 38 L112 42 L120 26 L102 14 Q80 26 58 14 Z" fill="#D8232A" />
      <path d="M66 66 q8 -10 14 0 t14 -4" stroke="#F2EDE4" strokeWidth="3" fill="none" strokeLinecap="round" />
    </svg>
  );
}

export default function Store({ items }) {
  const { signedIn, me, joinHref, supabase, applyResult, notify, setMe } = useNetwork();
  const [pick, setPick] = useState(null);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [reserving, setReserving] = useState(false);
  const balance = me?.balance ?? 0;
  const membership = me?.membership ?? "free";

  async function redeem() {
    if (!pick) return;
    setBusy(true);
    setError("");
    const { data, error: err } = await supabase.rpc("network_redeem", { p_item: pick.id, p_note: note || null });
    setBusy(false);
    if (err || !data) return setError("That didn't go through. Try again.");
    if (!data.ok) return setError(`You need ${formatPoints(pick.cost - (data.balance ?? 0))} more points for this one.`);
    applyResult(data, 0);
    setPick(null);
    setNote("");
    notify(`${pick.name}: requested. TRF will email you to arrange it. ${formatPoints(data.balance)} points left.`);
  }

  async function reserve() {
    setReserving(true);
    const { data, error: err } = await supabase.rpc("network_reserve_membership");
    setReserving(false);
    if (err || !data?.ok) return notify("That didn't go through. Try again.");
    setMe((prev) => ({ ...(prev ?? {}), membership: data.membership }));
    notify(`Your AED ${MEMBERSHIP.introPrice} rate is reserved.`);
  }

  return (
    <div className={s.wrap}>
      <div className={s.pageHead}>
        <div className={s.eyebrow}>The points shop</div>
        <h1 className={`${s.display} ${s.pageTitle}`}>Spend what you earned</h1>
        <p className={s.pageLine}>
          {signedIn ? (
            <>
              You have <b>{formatPoints(balance)} points</b> to spend.
            </>
          ) : (
            "Join free, watch, answer, and your points land here."
          )}
        </p>
      </div>

      <div className={st.grid}>
        {items.map((item) => {
          const affordable = signedIn && balance >= item.cost;
          return (
            <div key={item.id} className={st.item}>
              <div className={st.artBox}>
                <Art kind={item.art} />
              </div>
              <div className={st.body}>
                <div className={st.name}>{item.name}</div>
                <div className={st.line}>{item.line}</div>
                <div className={st.foot}>
                  <span className={st.cost}>{formatPoints(item.cost)} pts</span>
                  {signedIn ? (
                    <button type="button" className={`${s.btn} ${affordable ? s.btnRed : s.btnGhost} ${st.redeem}`} onClick={() => setPick(item)} disabled={!affordable}>
                      {affordable ? "Redeem" : `${formatPoints(item.cost - balance)} to go`}
                    </button>
                  ) : (
                    <Link href={joinHref} className={`${s.btn} ${s.btnGhost} ${st.redeem}`}>
                      Join to earn
                    </Link>
                  )}
                </div>
              </div>
            </div>
          );
        })}
        <Link href="/network/cards" className={st.item}>
          <div className={st.artBox}>
            <Gift className={st.icon} aria-hidden />
          </div>
          <div className={st.body}>
            <div className={st.name}>Send points</div>
            <div className={st.line}>To a friend, or pool them for your supporters club.</div>
            <div className={st.foot}>
              <span className={st.cost}>Any amount</span>
              <span className={`${s.btn} ${s.btnGhost} ${st.redeem}`}>Send</span>
            </div>
          </div>
        </Link>
        <a href="mailto:melo@thereflectivefootball.com?subject=Club%20prices%20on%20the%20TRF%20Network" className={st.item}>
          <div className={st.artBox}>
            <Users className={st.icon} aria-hidden />
          </div>
          <div className={st.body}>
            <div className={st.name}>Club prices</div>
            <div className={st.line}>Official supporters clubs get club prices for their members.</div>
            <div className={st.foot}>
              <span className={st.cost}>For clubs</span>
              <span className={`${s.btn} ${s.btnGhost} ${st.redeem}`}>Ask us</span>
            </div>
          </div>
        </a>
      </div>

      <section className={s.section} id="membership">
        <div className={s.eyebrow}>Membership</div>
        <h2 className={`${s.display}`} style={{ fontSize: "clamp(28px, 6vw, 44px)", marginTop: 8 }}>
          How do you want to watch?
        </h2>
        <div className={`${s.grid2} ${s.section}`} style={{ marginTop: 16 }}>
          <div className={st.plan}>
            <div className={st.planName}>Free</div>
            <div className={st.planSub}>With short sponsor messages</div>
            <ul className={st.feats}>
              <li><Check aria-hidden /> Reels, films, shows and debates</li>
              <li><Check aria-hidden /> Answer, earn and spend points</li>
              <li><Check aria-hidden /> Share moments with your club</li>
            </ul>
            {signedIn ? (
              <span className={`${s.btn} ${s.btnGhost} ${s.btnBlock}`}>You&apos;re watching free</span>
            ) : (
              <Link href={joinHref} className={`${s.btn} ${s.btnGhost} ${s.btnBlock}`}>
                Join free
              </Link>
            )}
          </div>
          <div className={`${st.plan} ${st.planStar}`}>
            <div className={`${st.planName} ${st.red}`}>Member</div>
            <div className={st.planSub}>
              AED {MEMBERSHIP.introPrice} a month for your first {MEMBERSHIP.introMonths} months
            </div>
            <div className={st.planThen}>then AED {MEMBERSHIP.price} a month</div>
            <ul className={st.feats}>
              <li><Check aria-hidden /> No sponsor messages</li>
              <li><Check aria-hidden /> The full archive and podcasts</li>
              <li><Check aria-hidden /> Discounts with partner brands</li>
              <li><Check aria-hidden /> First access to every event</li>
            </ul>
            {!signedIn ? (
              <Link href={joinHref} className={`${s.btn} ${s.btnRed} ${s.btnBlock}`}>
                Become a member
              </Link>
            ) : membership === "member" ? (
              <span className={`${s.btn} ${s.btnGreen} ${s.btnBlock}`}>You&apos;re a member</span>
            ) : membership === "reserved" ? (
              <>
                <span className={`${s.btn} ${s.btnGreen} ${s.btnBlock}`}>Your AED {MEMBERSHIP.introPrice} rate is reserved</span>
                <p className={st.note}>Payment opens soon. We&apos;ll email you before anything is charged.</p>
              </>
            ) : (
              <>
                <button type="button" className={`${s.btn} ${s.btnRed} ${s.btnBlock}`} onClick={reserve} disabled={reserving}>
                  {reserving ? "Reserving" : "Become a member"}
                </button>
                <p className={st.note}>Founding members lock in AED {MEMBERSHIP.introPrice}. Nothing is charged today.</p>
              </>
            )}
          </div>
        </div>
      </section>

      {pick ? (
        <div className={s.overlay} role="dialog" aria-modal="true" aria-label={`Redeem ${pick.name}`} onClick={() => setPick(null)}>
          <div className={s.sheet} onClick={(e) => e.stopPropagation()}>
            <div className={s.sheetHead}>
              <div>
                <div className={s.eyebrow}>Redeem</div>
                <div className={`${s.display}`} style={{ fontSize: 26, marginTop: 6 }}>{pick.name}</div>
              </div>
              <button type="button" className={s.iconBtn} onClick={() => setPick(null)} aria-label="Close">
                <X aria-hidden />
              </button>
            </div>
            <p className={s.pageLine}>
              {formatPoints(pick.cost)} points from your {formatPoints(balance)}. TRF emails you to arrange it.
            </p>
            <label className={s.field}>
              <span>Anything we should know? (size, club, name for the card)</span>
              <input className={s.input} value={note} onChange={(e) => setNote(e.target.value)} maxLength={300} />
            </label>
            <button type="button" className={`${s.btn} ${s.btnRed} ${s.btnBlock}`} onClick={redeem} disabled={busy}>
              {busy ? "Redeeming" : `Redeem for ${formatPoints(pick.cost)} pts`}
            </button>
            {error ? <p className={s.err} role="alert">{error}</p> : null}
          </div>
        </div>
      ) : null}
    </div>
  );
}
