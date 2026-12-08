"use client";

import { useState } from "react";
import { Mail, ArrowRight } from "lucide-react";
import { createClient } from "@/lib/supabase/browser";
import { youtubeThumbnailUrl } from "@/lib/films/youtube";
import j from "@/components/network/join.module.css";
import s from "@/components/network/network.module.css";

function GoogleMark() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden width="20" height="20">
      <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
      <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
      <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" />
      <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
    </svg>
  );
}

/** Where a sign-in lands: the join step, then back to `then` (the film a guest was watching). */
function callbackUrl(then) {
  const next = encodeURIComponent(then ? `/network/join?then=${encodeURIComponent(then)}` : "/network/join");
  return `${window.location.origin}/auth/callback?next=${next}&host=${encodeURIComponent(window.location.host)}`;
}

/** Google in one tap, or an email link. Used on the Join page and in the keep-your-points sheet. */
export function SignInBox({ googleEnabled, then = null, initialError = null, emailNote = "Open it on this phone and you'll land straight back here." }) {
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState(initialError);

  async function google() {
    setError(null);
    setPending(true);
    const supabase = createClient();
    if (!supabase) {
      setPending(false);
      return setError("Joining isn't available right now.");
    }
    const { error: authError } = await supabase.auth.signInWithOAuth({ provider: "google", options: { redirectTo: callbackUrl(then) } });
    if (authError) {
      setPending(false);
      setError("Google isn't available right now. Use your email instead.");
    }
  }

  async function sendLink(e) {
    e.preventDefault();
    const value = email.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) return setError("Enter a valid email address.");
    setError(null);
    setPending(true);
    const supabase = createClient();
    if (!supabase) {
      setPending(false);
      return setError("Joining isn't available right now.");
    }
    const { error: authError } = await supabase.auth.signInWithOtp({ email: value, options: { emailRedirectTo: callbackUrl(then) } });
    setPending(false);
    if (authError) return setError("That email didn't go through. Try again.");
    setSent(true);
  }

  if (sent) {
    return (
      <div className={`${s.glass} ${j.sent}`} role="status">
        <Mail aria-hidden />
        <div>
          <b>Check your email</b>
          <span>
            We sent a link to {email.trim()}. {emailNote}
          </span>
          <button type="button" className={j.textBtn} onClick={() => setSent(false)}>
            Use a different email
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className={`${s.glass} ${j.box}`}>
      {googleEnabled ? (
        <>
          <button type="button" className={j.google} onClick={google} disabled={pending}>
            <GoogleMark /> Continue with Google
          </button>
          <div className={j.or}>
            <span>or</span>
          </div>
        </>
      ) : null}
      <form onSubmit={sendLink} noValidate>
        <label className={s.field}>
          <span>Your email</span>
          <input
            className={s.input}
            type="email"
            inputMode="email"
            autoComplete="email"
            value={email}
            onChange={(e) => {
              setEmail(e.target.value);
              setError(null);
            }}
            placeholder="you@email.com"
          />
        </label>
        <button type="submit" className={`${s.btn} ${s.btnRed} ${s.btnBlock}`} disabled={pending}>
          {pending ? "Sending" : "Email me a link"} <ArrowRight aria-hidden />
        </button>
      </form>
      {error ? <p className={s.err} role="alert">{error}</p> : null}
      <p className={j.fine}>No password. Same account as thereflectivefootball.com.</p>
    </div>
  );
}

/** Joining without leaving the network: Google in one tap, or an email link that lands back here. */
export default function JoinSignIn({ posters = [], googleEnabled, initialError = null, then = null }) {
  return (
    <div className={j.signin}>
      <div className={j.mosaic} aria-hidden>
        {posters.map((id, i) => (
          /* eslint-disable-next-line @next/next/no-img-element */
          <img key={`${id}-${i}`} src={youtubeThumbnailUrl(id, "mqdefault")} alt="" style={{ animationDelay: `${(i % 6) * -3}s` }} />
        ))}
      </div>
      <div className={j.signinShade} aria-hidden />
      <div className={`${s.wrap} ${j.signinIn}`}>
        <div className={j.stepper} aria-label="Step 1 of 2">
          <span className={j.stepOn} />
          <span />
        </div>
        <div className={s.eyebrow}>Free to join</div>
        <h1 className={`${s.display} ${j.signinTitle}`}>Join the TRF Network</h1>
        <p className={s.pageLine}>Watch the fans, answer as you go, earn points and spend them. It takes a minute.</p>
        <SignInBox googleEnabled={googleEnabled} then={then} initialError={initialError} />
      </div>
    </div>
  );
}
