"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { House, Shield, Radio, IdCard, ShoppingBag, CircleHelp } from "lucide-react";
import { createClient } from "@/lib/supabase/browser";
import { formatPoints } from "@/lib/network/points";
import Tour from "@/components/network/Tour";
import s from "@/components/network/network.module.css";

const NetworkContext = createContext(null);
const TOUR_KEY = "trf-network-tour-v1";

function tourSteps(signedIn) {
  return [
    { target: "hero-cta", title: "Start here", body: "Tap to watch. Every film plays right here on the network." },
    { target: "chips", title: "Pick a category", body: "Jump to Play along, Reels, Shows or Podcasts." },
    { target: "play-row", title: "Play along", body: "Films with the red badge ask questions while you watch. The film keeps playing. Right answers pay points." },
    signedIn
      ? { target: "points", title: "Your points", body: "Every answer, and every full minute you watch, lands here." }
      : { target: "points", title: "Join free", body: "Join to keep your points. One tap with Google, or an email link." },
    { target: "tab-store", title: "Spend them", body: "Gift cards, fan card packs and a signed jersey are waiting in the Store." },
    { target: "help", title: "Lost?", body: "Tap here any time and this tour plays again." },
  ];
}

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
  const router = useRouter();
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

  // The tour: first visit (signed in or not), after joining (?tour=1), or from the ? button.
  const autoTour = useRef(false);
  useEffect(() => {
    if (pathname !== "/network") return;
    const asked = new URLSearchParams(window.location.search).get("tour") === "1";
    if (!asked && autoTour.current) return;
    let seen = false;
    try {
      seen = window.localStorage.getItem(TOUR_KEY) === "1";
    } catch {}
    if (!asked && signedIn && !me) return; // wait for the account to load
    if (asked || !seen || (signedIn && me && !me.guide_seen)) {
      autoTour.current = true;
      const id = setTimeout(() => setGuideOpen(true), 700);
      return () => clearTimeout(id);
    }
  }, [pathname, signedIn, me]);

  const tourDone = useCallback(async () => {
    setGuideOpen(false);
    try {
      window.localStorage.setItem(TOUR_KEY, "1");
    } catch {}
    if (new URLSearchParams(window.location.search).get("tour")) router.replace("/network", { scroll: false });
    if (supabase && me && !me.guide_seen) {
      await supabase.rpc("network_guide_done");
      setMe((prev) => (prev ? { ...prev, guide_seen: true } : prev));
    }
  }, [router, supabase, me]);

  const openTour = useCallback(() => {
    if (pathname === "/network") setGuideOpen(true);
    else router.push("/network?tour=1");
  }, [pathname, router]);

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
    () => ({ signedIn, supabase, me, setMe, refresh, notify, applyResult, joinHref, openGuide: openTour }),
    [signedIn, supabase, me, refresh, notify, applyResult, joinHref, openTour],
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
                <Link key={tab.href} href={tab.href} className={`${s.tabTop} ${tab.match(pathname) ? s.tabTopOn : ""}`} data-tour={`tab-${tab.label.toLowerCase()}`}>
                  {tab.label}
                </Link>
              ))}
            </nav>
            <div className={s.topRight}>
              {signedIn ? (
                <Link href="/network/cards" className={`${s.chip} ${pulse ? s.chipPulse : ""}`} aria-label="Your points" data-tour="points">
                  <span className={s.chipDot} />
                  {formatPoints(me?.balance ?? 0)} PTS
                </Link>
              ) : (
                <Link href={joinHref} className={s.joinBtn} data-tour="points">
                  Join free
                </Link>
              )}
              <button type="button" className={s.iconBtn} onClick={openTour} aria-label="Take the tour" data-tour="help">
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
            <Link key={href} href={href} className={`${s.tabB} ${match(pathname) ? s.tabBOn : ""}`} data-tour={`tab-${label.toLowerCase()}`}>
              <Icon aria-hidden />
              {label}
            </Link>
          ))}
        </nav>

        {guideOpen ? <Tour steps={tourSteps(signedIn)} onDone={tourDone} /> : null}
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
