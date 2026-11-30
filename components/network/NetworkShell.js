"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { House, Shield, Radio, IdCard, ShoppingBag, CircleHelp } from "lucide-react";
import { createClient } from "@/lib/supabase/browser";
import { formatPoints } from "@/lib/network/points";
import Guide from "@/components/network/Guide";
import s from "@/components/network/network.module.css";

const NetworkContext = createContext(null);

export function useNetwork() {
  const ctx = useContext(NetworkContext);
  if (!ctx) throw new Error("useNetwork must be used inside NetworkShell");
  return ctx;
}

const TABS = [
  { href: "/network", label: "Home", Icon: House, match: (p) => p === "/network" || p.startsWith("/network/watch") || p.startsWith("/network/reels") },
  { href: "/network/clubs", label: "Clubs", Icon: Shield, match: (p) => p.startsWith("/network/clubs") },
  { href: "/network/live", label: "Live", Icon: Radio, match: (p) => p.startsWith("/network/live") },
  { href: "/network/cards", label: "Cards", Icon: IdCard, match: (p) => p.startsWith("/network/cards") },
  { href: "/network/store", label: "Store", Icon: ShoppingBag, match: (p) => p.startsWith("/network/store") },
];

/** Paths inside the app as the browser sees them: "/store" on the watch host, "/network/store" on the main site. */
function normalisePath(pathname) {
  const p = pathname || "/";
  if (p === "/network" || p.startsWith("/network/")) return p;
  return p === "/" ? "/network" : `/network${p}`;
}

export default function NetworkShell({ signedIn, joinHref, children }) {
  const pathname = normalisePath(usePathname());
  const supabase = useMemo(() => (signedIn ? createClient() : null), [signedIn]);
  const [me, setMe] = useState(null);
  const [toast, setToast] = useState(null);
  const [floats, setFloats] = useState([]);
  const [pulse, setPulse] = useState(false);
  const [guideOpen, setGuideOpen] = useState(false);
  const toastTimer = useRef(null);

  const refresh = useCallback(async () => {
    if (!supabase) return null;
    const { data, error } = await supabase.rpc("network_me");
    if (!error && data) setMe(data);
    return data ?? null;
  }, [supabase]);

  useEffect(() => {
    if (!supabase) return;
    let live = true;
    supabase.rpc("network_me").then(({ data, error }) => {
      if (live && !error && data) setMe(data);
    });
    return () => {
      live = false;
    };
  }, [supabase]);

  // First visit after joining: the guide opens once, then never on its own again.
  const autoGuided = useRef(false);
  useEffect(() => {
    if (!me || me.guide_seen || autoGuided.current || pathname.startsWith("/network/join")) return;
    autoGuided.current = true;
    setGuideOpen(true);
  }, [me, pathname]);

  const guideDone = useCallback(async () => {
    if (!supabase || me?.guide_seen) return;
    await supabase.rpc("network_guide_done");
    setMe((prev) => (prev ? { ...prev, guide_seen: true } : prev));
  }, [supabase, me]);

  const notify = useCallback((message) => {
    setToast(message);
    clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(null), 3200);
  }, []);

  /** Apply a balance returned by a database call, and celebrate any points. */
  const applyResult = useCallback((result, points = 0) => {
    if (result && typeof result.balance === "number") {
      setMe((prev) => ({ ...(prev ?? {}), balance: result.balance, lifetime: result.lifetime ?? prev?.lifetime ?? 0, tier: result.tier ?? prev?.tier }));
    }
    if (points > 0) {
      const id = Math.random().toString(36).slice(2);
      setFloats((list) => [...list, { id, text: `+${points}` }]);
      setTimeout(() => setFloats((list) => list.filter((f) => f.id !== id)), 1400);
      setPulse(true);
      setTimeout(() => setPulse(false), 800);
    }
  }, []);

  const value = useMemo(
    () => ({ signedIn, supabase, me, setMe, refresh, notify, applyResult, joinHref, openGuide: () => setGuideOpen(true) }),
    [signedIn, supabase, me, refresh, notify, applyResult, joinHref],
  );

  return (
    <NetworkContext.Provider value={value}>
      <div className={s.app}>
        <header className={s.top}>
          <div className={`${s.wrap} ${s.topIn}`}>
            <Link href="/network" className={s.brand} aria-label="TRF Network home">
              <span className={s.brandBlock}>TRF</span>
              <span className={s.brandWord}>NETWORK</span>
            </Link>
            <nav className={s.tabsTop} aria-label="Network">
              {TABS.map((tab) => (
                <Link key={tab.href} href={tab.href} className={`${s.tabTop} ${tab.match(pathname) ? s.tabTopOn : ""}`}>
                  {tab.label}
                </Link>
              ))}
            </nav>
            <div className={s.topRight}>
              {signedIn ? (
                <Link href="/network/cards" className={`${s.chip} ${pulse ? s.chipPulse : ""}`} aria-label="Your points">
                  <span className={s.chipDot} />
                  {formatPoints(me?.balance ?? 0)} PTS
                </Link>
              ) : (
                <Link href={joinHref} className={s.joinBtn}>
                  Join free
                </Link>
              )}
              <button type="button" className={s.iconBtn} onClick={() => setGuideOpen(true)} aria-label="Open the guide">
                <CircleHelp aria-hidden />
              </button>
            </div>
          </div>
        </header>

        {children}

        <footer className={s.footLine}>
          Social media brings you in. This is where you stay.
          <b>Football is nothing without the fans</b>
        </footer>

        <nav className={s.tabsBottom} aria-label="Network">
          {TABS.map(({ href, label, Icon, match }) => (
            <Link key={href} href={href} className={`${s.tabB} ${match(pathname) ? s.tabBOn : ""}`}>
              <Icon aria-hidden />
              {label}
            </Link>
          ))}
        </nav>

        {guideOpen ? (
          <Guide
            onClose={() => {
              setGuideOpen(false);
              guideDone();
            }}
          />
        ) : null}
        {toast ? (
          <div className={s.toast} role="status">
            <i />
            {toast}
          </div>
        ) : null}
        {floats.map((f) => (
          <div key={f.id} className={s.float} aria-hidden>
            {f.text}
          </div>
        ))}
      </div>
    </NetworkContext.Provider>
  );
}
