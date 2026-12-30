"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { House, Shield, Radio, IdCard, ShoppingBag, CircleHelp, X } from "lucide-react";
import { createClient } from "@/lib/supabase/browser";
import { formatPoints } from "@/lib/network/points";
import Tour from "@/components/network/Tour";
import { SignInBox } from "@/components/network/JoinSignIn";
import { isGoogleAuthEnabled } from "@/lib/auth/config";
import s from "@/components/network/network.module.css";

const NetworkContext = createContext(null);
const TOUR_KEY = "trf-network-tour-v1";
const GUEST_KEY = "trf-network-guest-v1";
const ADULT_KEY = "trf-network-18-v1";

function readGuest() {
  try {
    const list = JSON.parse(window.localStorage.getItem(GUEST_KEY) || "[]");
    return Array.isArray(list) ? list : [];
  } catch {
    return [];
  }
}

function writeGuest(list) {
  try {
    if (list.length) window.localStorage.setItem(GUEST_KEY, JSON.stringify(list));
    else window.localStorage.removeItem(GUEST_KEY);
  } catch {}
}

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
  { href: "/network", label: "Home", Icon: House, match: (p) => p === "/network" },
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
  const [guest, setGuest] = useState([]); // answers a guest made: { film, question, token, points }
  const [keep, setKeep] = useState(null); // { then } while the keep-your-points sheet is open
  const [claimTick, setClaimTick] = useState(0);
  const [ageCheck, setAgeCheck] = useState(false);
  const [scrolled, setScrolled] = useState(false); // the bar is clear over the opening picture, solid after it

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // The network is 18+. Everyone confirms once per device before watching.
  useEffect(() => {
    let ok = false;
    try {
      ok = window.localStorage.getItem(ADULT_KEY) === "1";
    } catch {}
    if (ok) return;
    const id = requestAnimationFrame(() => setAgeCheck(true));
    return () => cancelAnimationFrame(id);
  }, []);

  const confirmAdult = useCallback(() => {
    try {
      window.localStorage.setItem(ADULT_KEY, "1");
    } catch {}
    setAgeCheck(false);
  }, []);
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

  // The tour plays only when asked for (the ? button). Panel R6: no automatic tour;
  // the one-time red-dot coach in the player teaches the game at the moment it matters.
  useEffect(() => {
    if (pathname !== "/network") return;
    if (new URLSearchParams(window.location.search).get("tour") !== "1") return;
    const id = setTimeout(() => setGuideOpen(true), 400);
    return () => clearTimeout(id);
  }, [pathname]);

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

  // Guest answers survive a reload and the trip through sign-in.
  useEffect(() => {
    const id = requestAnimationFrame(() => setGuest(readGuest()));
    return () => cancelAnimationFrame(id);
  }, []);

  const addGuestAnswer = useCallback((entry) => {
    setGuest((list) => {
      const next = [...list.filter((x) => x.question !== entry.question), entry];
      writeGuest(next);
      return next;
    });
  }, []);

  const guestPoints = guest.reduce((n, x) => n + (Number(x.points) || 0), 0);

  const openKeep = useCallback((then) => setKeep({ then: then || pathname }), [pathname]);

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

  // Signed in with guest answers waiting: the server checks each signed answer and the database scores it.
  const claiming = useRef(false);
  useEffect(() => {
    if (!signedIn || claiming.current) return;
    const list = readGuest();
    if (!list.length) return;
    claiming.current = true;
    fetch("/api/network/claim", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ tokens: list.map((x) => x.token) }),
    })
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (!data) return;
        writeGuest([]);
        setGuest([]);
        if (data.claimed) {
          applyResult(data, data.points);
          notify(data.points ? `${formatPoints(data.points)} points kept. They're yours.` : "Your answers are saved to your account.");
          setClaimTick((n) => n + 1);
        }
      })
      .catch(() => {})
      .finally(() => {
        claiming.current = false;
      });
  }, [signedIn, applyResult, notify]);

  const value = useMemo(
    () => ({ signedIn, supabase, me, setMe, refresh, notify, applyResult, joinHref, openGuide: openTour, guest, guestPoints, addGuestAnswer, openKeep, claimTick }),
    [signedIn, supabase, me, refresh, notify, applyResult, joinHref, openTour, guest, guestPoints, addGuestAnswer, openKeep, claimTick],
  );

  // Pages that already ask a guest to join don't need the header asking too.
  const quietHeader = ["/network/join", "/network/cards", "/network/store"].some((p) => pathname === p || pathname.startsWith(`${p}/`));

  return (
    <NetworkContext.Provider value={value}>
      <div className={s.app}>
        <header className={`${s.top} ${scrolled ? s.topSolid : ""}`}>
          <div className={`${s.wrap} ${s.topIn}`}>
            <Link href="/network" className={s.brand} aria-label="TRF Network home">
              <img src="/brand/trf-shirts.png" alt="TRF" width={56} height={28} className={s.brandMark} />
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
              ) : quietHeader ? null : guestPoints > 0 ? (
                <button type="button" className={s.signIn} onClick={() => openKeep()} data-tour="points">
                  <span className={s.chipDot} /> {formatPoints(guestPoints)} to keep
                </button>
              ) : (
                <Link href={joinHref} className={s.signIn} data-tour="points">
                  Sign in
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
          Social media brings you in. This is where you stay. The TRF Network is for over-18s.
          <b>Football is nothing without the fans.</b>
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
        {ageCheck ? <AgeGate onConfirm={confirmAdult} /> : null}
        {keep && !signedIn ? <KeepSheet points={guestPoints} then={keep.then} onClose={() => setKeep(null)} /> : null}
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

/** Panel R7: a guest's points are theirs. Signing in happens over the film, and lands back on the same minute. */
function KeepSheet({ points, then, onClose }) {
  useEffect(() => {
    const onKey = (e) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);
  return (
    <div className={s.overlay} role="dialog" aria-modal="true" aria-label="Keep your points" onClick={onClose}>
      <div className={`${s.sheet} ${s.keepSheet}`} onClick={(e) => e.stopPropagation()}>
        <div className={s.sheetHead}>
          <div>
            {points > 0 ? (
              <>
                <div className={`${s.display} ${s.keepBig}`}>+{formatPoints(points)}</div>
                <div className={`${s.display} ${s.keepLine}`}>is yours. Keep it.</div>
              </>
            ) : (
              <div className={`${s.display} ${s.keepLine}`}>Sign in to score</div>
            )}
          </div>
          <button type="button" className={s.iconBtn} onClick={onClose} aria-label="Close">
            <X aria-hidden />
          </button>
        </div>
        <p className={s.pageLine}>Sign in and your answers score. You come straight back to this film, at this minute.</p>
        <SignInBox googleEnabled={isGoogleAuthEnabled()} then={then} emailNote="Open it on this phone and you'll land back on this film." />
        <button type="button" className={s.keepLater} onClick={onClose}>
          Not now, keep watching
        </button>
      </div>
    </div>
  );
}

/** The TRF Network is for over-18s: one confirmation per device, before anything plays. */
function AgeGate({ onConfirm }) {
  return (
    <div className={`${s.overlay} ${s.ageOverlay}`} role="dialog" aria-modal="true" aria-label="Age check">
      <div className={`${s.sheet} ${s.ageSheet}`}>
        <div className={s.eyebrow}>18+ only</div>
        <div className={`${s.display} ${s.keepLine}`} style={{ marginTop: 10 }}>
          The TRF Network is for adults
        </div>
        <p className={s.pageLine}>Confirm you&apos;re 18 or over to watch, play and earn points.</p>
        <button type="button" className={`${s.btn} ${s.btnRed} ${s.btnBlock}`} onClick={onConfirm}>
          I&apos;m 18 or over
        </button>
        <a href="https://www.youtube.com/@TheReflectiveFootball" className={s.keepLater} style={{ textAlign: "center", textDecoration: "none" }}>
          I&apos;m under 18
        </a>
      </div>
    </div>
  );
}
