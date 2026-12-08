"use client";

import Link from "next/link";
import { useState } from "react";
import { X, Check, Gift, Users } from "lucide-react";
import { useNetwork } from "@/components/network/NetworkShell";
import { MEMBERSHIP, formatPoints } from "@/lib/network/points";
import { ART } from "@/components/network/StoreArt";
import st from "@/components/network/store.module.css";
import s from "@/components/network/network.module.css";

function Art({ kind }) {
  if (!kind) return <span className={st.soonArt}>Coming soon</span>;
  const Render = ART[kind] ?? ART.gift;
  return <Render />;
}

function Progress({ balance, cost }) {
  const pct = Math.max(0, Math.min(100, Math.round((balance / cost) * 100)));
  return (
    <div className={st.progress} aria-label={`${pct}% of the way`}>
      <i style={{ width: `${pct}%` }} />
    </div>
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
  // Panel R16: lead with the nearest reward, not the furthest one.
  const open = items.filter((i) => !i.soon).sort((a, b) => a.cost - b.cost);
  const featured = signedIn ? open.find((i) => i.cost > balance) ?? open[open.length - 1] : open[0];
  const rest = items.filter((i) => i !== featured).sort((a, b) => Number(Boolean(a.soon)) - Number(Boolean(b.soon)) || a.cost - b.cost);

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
      </div>

      <div className={`${s.glass} ${st.balance}`}>
        <div>
          <span className={st.balLabel}>{signedIn ? "Your points" : "Start earning"}</span>
          {signedIn ? (
            <b className={st.balValue}>{formatPoints(balance)}</b>
          ) : (
            <p className={st.balPitch}>Every answer and every minute you watch pays points.</p>
          )}
        </div>
        {signedIn ? (
          <Link href="/network" className={`${s.btn} ${s.btnGhost} ${st.balBtn}`}>
            Earn more
          </Link>
        ) : null}
      </div>

      {featured ? (
        <section className={st.feature}>
          <div className={st.stage}>
            <div className={st.spot} aria-hidden />
            <div className={st.floatArt}>
              <Art kind={featured.art} />
            </div>
          </div>
          <div className={st.featureBody}>
            <span className={`${s.badge} ${s.badgeGold}`}>{signedIn && balance >= featured.cost ? "Ready to redeem" : "Your next reward"}</span>
            <h2 className={`${s.display} ${st.featureName}`}>{featured.name}</h2>
            <p className={st.line}>{featured.line}</p>
            <div className={st.featureCost}>{formatPoints(featured.cost)} pts</div>
            {signedIn ? (
              <>
                <Progress balance={balance} cost={featured.cost} />
                <p className={st.toGo}>
                  {balance >= featured.cost ? "You can redeem this now." : `${formatPoints(featured.cost - balance)} points to go.`}
                </p>
                {balance >= featured.cost ? (
                  <button type="button" className={`${s.btn} ${s.btnRed}`} onClick={() => setPick(featured)}>
                    Redeem
                  </button>
                ) : null}
              </>
            ) : (
              <Link href={joinHref} className={`${s.btn} ${s.btnRed}`}>
                Join free to start earning
              </Link>
            )}
          </div>
        </section>
      ) : null}

      <div className={st.grid}>
        {rest.map((item) => {
          const affordable = signedIn && balance >= item.cost;
          return (
            <div key={item.id} className={st.item}>
              <div className={st.artBox}>
                <div className={st.spotSmall} aria-hidden />
                <div className={st.floatArt}>
                  <Art kind={item.art} />
                </div>
              </div>
              <div className={st.body}>
                <div className={st.name}>{item.name}</div>
                <div className={st.line}>{item.line}</div>
                {signedIn && !item.soon ? <Progress balance={balance} cost={item.cost} /> : null}
                <div className={st.foot}>
                  <span className={st.cost}>{formatPoints(item.cost)} pts</span>
                  {item.soon ? (
                    <span className={`${s.btn} ${s.btnGhost} ${st.redeem} ${st.soonBtn}`}>Coming soon</span>
                  ) : signedIn ? (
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
          <div className={`${st.artBox} ${st.iconBox}`}>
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
          <div className={`${st.artBox} ${st.iconBox}`}>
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
