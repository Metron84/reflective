"use client";

import Link from "next/link";
import { useState } from "react";
import { Copy, Send } from "lucide-react";
import { useNetwork } from "@/components/network/NetworkShell";
import { REASON_LABEL, TIERS, formatPoints, nextTier, tierFor } from "@/lib/network/points";
import f from "@/components/network/fancard.module.css";
import s from "@/components/network/network.module.css";

export default function FanCard({ name, club, memberNumber }) {
  const { signedIn, me, joinHref, supabase, applyResult, notify, refresh } = useNetwork();
  const [code, setCode] = useState("");
  const [amount, setAmount] = useState("");
  const [sending, setSending] = useState(false);
  const [msg, setMsg] = useState({ ok: "", err: "" });

  if (!signedIn) {
    return (
      <div className={s.wrap}>
        <div className={s.pageHead}>
          <div className={s.eyebrow}>Your Fan Card</div>
          <h1 className={`${s.display} ${s.pageTitle}`}>Every answer counts</h1>
          <p className={s.pageLine}>Join free and your Fan Card keeps your points, your tier and everything you have earned.</p>
          <div className={s.heroBtns}>
            <Link href={joinHref} className={`${s.btn} ${s.btnRed}`}>
              Join free
            </Link>
          </div>
        </div>
        <Ladder lifetime={0} />
      </div>
    );
  }

  const lifetime = me?.lifetime ?? 0;
  const tier = tierFor(lifetime);
  const next = nextTier(lifetime);
  const progress = next ? Math.round(((lifetime - tier.from) / (next.from - tier.from)) * 100) : 100;

  function tilt(e) {
    const r = e.currentTarget.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width;
    const y = (e.clientY - r.top) / r.height;
    e.currentTarget.style.setProperty("--rx", `${(0.5 - y) * 14}deg`);
    e.currentTarget.style.setProperty("--ry", `${(x - 0.5) * 18}deg`);
    e.currentTarget.style.setProperty("--mx", `${x * 100}%`);
  }

  async function copyCode() {
    try {
      await navigator.clipboard.writeText(me?.code ?? "");
      notify("Member code copied.");
    } catch {
      notify(`Your code is ${me?.code}`);
    }
  }

  async function gift(e) {
    e.preventDefault();
    setMsg({ ok: "", err: "" });
    const n = Number.parseInt(amount, 10);
    if (!code.trim()) return setMsg({ ok: "", err: "Enter your friend's member code." });
    if (!Number.isFinite(n) || n < 10) return setMsg({ ok: "", err: "Send at least 10 points." });
    setSending(true);
    const { data, error } = await supabase.rpc("network_gift", { p_code: code.trim(), p_amount: n });
    setSending(false);
    if (error || !data) return setMsg({ ok: "", err: "That didn't go through. Try again." });
    if (!data.ok) {
      const reasons = {
        unknown_code: "No member has that code. Check it with your friend.",
        self: "That's your own code. Send them to a friend.",
        not_enough: `You have ${formatPoints(data.balance)} points to send.`,
        bad_amount: "Send between 10 and 10,000 points.",
      };
      return setMsg({ ok: "", err: reasons[data.reason] ?? "That didn't go through." });
    }
    applyResult(data, 0);
    setCode("");
    setAmount("");
    setMsg({ ok: `Sent ${formatPoints(n)} points.`, err: "" });
    refresh();
  }

  return (
    <div className={s.wrap}>
      <div className={s.pageHead}>
        <div className={s.eyebrow}>Your Fan Card</div>
      </div>

      <div
        className={`${f.card} ${tier.name === "Legend" ? f.legend : ""}`}
        onPointerMove={tilt}
        onPointerLeave={(e) => {
          e.currentTarget.style.setProperty("--rx", "0deg");
          e.currentTarget.style.setProperty("--ry", "0deg");
        }}
      >
        <span className={f.holo} aria-hidden />
        <div className={f.cardTop}>
          <img src="/brand/trf-shirts.png" alt="TRF" width={48} height={24} className={f.brandMark} />
          <span className={f.tier}>{tier.name}</span>
        </div>
        <div className={`${s.display} ${f.name}`}>{name || "Member"}</div>
        <div className={f.club}>{club || "Pick your clubs"}</div>
        <div className={f.cardBottom}>
          <div>
            <span>Points</span>
            <b>{formatPoints(me?.balance ?? 0)}</b>
          </div>
          <div>
            <span>Earned all time</span>
            <b>{formatPoints(lifetime)}</b>
          </div>
          <div>
            <span>Member</span>
            <b>{memberNumber ? `#${memberNumber}` : me?.code ?? ""}</b>
          </div>
        </div>
      </div>

      <div className={`${s.panel} ${s.section}`}>
        <div className={f.progressHead}>
          <b>{next ? `${formatPoints(next.from - lifetime)} points to ${next.name}` : "You're a Legend"}</b>
          <span>{tier.perk}</span>
        </div>
        <div className={f.bar}>
          <i style={{ width: `${progress}%` }} />
        </div>
      </div>

      <Ladder lifetime={lifetime} />

      <div className={`${s.grid2} ${s.section}`}>
        <div className={s.panel}>
          <div className={s.eyebrow}>Your member code</div>
          <div className={f.codeRow}>
            <span className={`${s.display} ${f.code}`}>{me?.code ?? "······"}</span>
            <button type="button" className={s.iconBtn} onClick={copyCode} aria-label="Copy your member code">
              <Copy aria-hidden />
            </button>
          </div>
          <p className={s.pageLine}>Friends send you points with this code.</p>
        </div>
        <form className={s.panel} onSubmit={gift}>
          <div className={s.eyebrow}>Send points</div>
          <label className={s.field}>
            <span>Friend&apos;s member code</span>
            <input className={s.input} value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} maxLength={6} placeholder="ABC123" />
          </label>
          <label className={s.field}>
            <span>Points</span>
            <input className={s.input} value={amount} onChange={(e) => setAmount(e.target.value.replace(/\D/g, ""))} inputMode="numeric" placeholder="100" />
          </label>
          <button type="submit" className={`${s.btn} ${s.btnRed} ${s.btnBlock}`} disabled={sending}>
            <Send aria-hidden /> {sending ? "Sending" : "Send points"}
          </button>
          {msg.err ? <p className={s.err} role="alert">{msg.err}</p> : null}
          {msg.ok ? <p className={s.ok} role="status">{msg.ok}</p> : null}
        </form>
      </div>

      <div className={`${s.panel} ${s.section}`}>
        <div className={s.eyebrow}>Recent points</div>
        {me?.history?.length ? (
          <ul className={f.history}>
            {me.history.map((h, i) => (
              <li key={`${h.at}-${i}`}>
                <span>{REASON_LABEL[h.reason] ?? h.reason}</span>
                <b className={h.delta > 0 ? f.plus : f.minus}>
                  {h.delta > 0 ? "+" : ""}
                  {formatPoints(h.delta)}
                </b>
              </li>
            ))}
          </ul>
        ) : (
          <p className={s.pageLine}>Nothing yet. Play along with a film to start earning.</p>
        )}
        <div className={s.heroBtns}>
          <Link href="/network" className={`${s.btn} ${s.btnRed}`}>
            Watch and earn
          </Link>
          <Link href="/network/store" className={`${s.btn} ${s.btnGhost}`}>
            Spend points
          </Link>
        </div>
      </div>
    </div>
  );
}

function Ladder({ lifetime }) {
  const current = tierFor(lifetime);
  return (
    <div className={`${f.ladder} ${s.section}`}>
      {TIERS.map((t) => {
        const reached = lifetime >= t.from;
        return (
          <div key={t.name} className={`${f.rung} ${reached ? f.reached : ""} ${t.name === current.name ? f.current : ""} ${t.name === "Legend" ? f.rungLegend : ""}`}>
            <span className={f.rungName}>{t.name}</span>
            <span className={f.rungPerk}>{t.perk}</span>
            <span className={f.rungFrom}>{t.from ? `${formatPoints(t.from)} pts` : "Start here"}</span>
          </div>
        );
      })}
    </div>
  );
}
