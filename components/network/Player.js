"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Play, Share2, Check, Lock } from "lucide-react";
import { useNetwork } from "@/components/network/NetworkShell";
import { KIND_LABEL, formatPoints, sponsorFor } from "@/lib/network/points";
import { youtubeThumbnailUrl } from "@/lib/films/youtube";
import { artFor } from "@/lib/network/art";
import { posterFor } from "@/lib/network/posters";
import p from "@/components/network/player.module.css";
import s from "@/components/network/network.module.css";

const SHOW_FOR = 25; // seconds a question stays up (Csikszentmihalyi: never crowd the film)
const PREROLL = 3; // panel R1: the sponsor's name, three seconds at most
const NEXT_IN = 10; // panel R9: the next film starts on its own after ten seconds

let ytPromise;
function loadYouTube() {
  if (typeof window === "undefined") return Promise.reject(new Error("no window"));
  if (window.YT?.Player) return Promise.resolve(window.YT);
  if (!ytPromise) {
    ytPromise = new Promise((resolve) => {
      const prev = window.onYouTubeIframeAPIReady;
      window.onYouTubeIframeAPIReady = () => {
        prev?.();
        resolve(window.YT);
      };
      const tag = document.createElement("script");
      tag.src = "https://www.youtube.com/iframe_api";
      tag.async = true;
      document.head.appendChild(tag);
    });
  }
  return ytPromise;
}

/**
 * TRF's own player (Mux HLS) with the same calls the clock uses on YouTube,
 * so questions, markers and watch credit work identically.
 */
async function createOwnPlayer(wrapper, playbackId, startAt, events) {
  const video = document.createElement("video");
  video.playsInline = true;
  video.controls = true;
  video.preload = "metadata";
  video.poster = `https://image.mux.com/${playbackId}/thumbnail.webp?width=1280`;
  video.setAttribute("aria-label", "Film");
  wrapper.appendChild(video);
  const src = `https://stream.mux.com/${playbackId}.m3u8`;
  let hls = null;
  if (video.canPlayType("application/vnd.apple.mpegurl")) {
    video.src = src;
  } else {
    const { default: Hls } = await import("hls.js");
    if (Hls.isSupported()) {
      hls = new Hls({ startPosition: startAt || -1 });
      hls.loadSource(src);
      hls.attachMedia(video);
    } else {
      video.src = src;
    }
  }
  let state = -1;
  const set = (s) => {
    state = s;
    events.onStateChange?.({ data: s });
  };
  video.addEventListener("loadedmetadata", () => {
    if (startAt && Math.abs(video.currentTime - startAt) > 1) video.currentTime = startAt;
    events.onReady?.({ target: api });
  }, { once: true });
  video.addEventListener("playing", () => set(1));
  video.addEventListener("pause", () => {
    if (!video.ended) set(2);
  });
  video.addEventListener("ended", () => set(0));
  const api = {
    playVideo: () => video.play()?.catch?.(() => {}),
    pauseVideo: () => video.pause(),
    seekTo: (t) => {
      video.currentTime = t;
    },
    getCurrentTime: () => video.currentTime || 0,
    getPlayerState: () => state,
    getDuration: () => (Number.isFinite(video.duration) ? video.duration : 0),
    destroy: () => {
      hls?.destroy();
      video.removeAttribute("src");
      video.load();
    },
  };
  return api;
}

function clock(sec) {
  const t = Math.max(0, Math.floor(sec || 0));
  return `${Math.floor(t / 60)}:${String(t % 60).padStart(2, "0")}`;
}

export default function Player({ film, questions, startAt = 0, nextFilms = [] }) {
  const { signedIn, supabase, me, notify, applyResult, guest, guestPoints, addGuestAnswer, openKeep, claimTick } = useNetwork();
  const sponsor = sponsorFor(film.slug);
  const poster = posterFor(film.youtubeId);
  const art = artFor(film.youtubeId);
  const hostRef = useRef(null);
  const playerRef = useRef(null);
  const lastT = useRef(null);
  const watched = useRef(0);
  const shown = useRef(new Set());
  const revealing = useRef(new Set());

  const [ready, setReady] = useState(false);
  const [started, setStarted] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [ended, setEnded] = useState(false);
  const [time, setTime] = useState(startAt);
  const [duration, setDuration] = useState(film.seconds || 0);
  const [preroll, setPreroll] = useState(PREROLL);
  const [answers, setAnswers] = useState({}); // question_id -> { choice, points, resolved, answer }
  const [active, setActive] = useState(null); // { q, mode: 'ask' | 'result' | 'already' | 'reveal' | 'join', data }
  const [earned, setEarned] = useState(0);
  const [coach, setCoach] = useState(false);
  const [flash, setFlash] = useState(null); // a short verdict shown inside the picture after answering

  // First film ever: point at the markers and explain the cards (Norman: show what is possible).
  useEffect(() => {
    let seen = true;
    try {
      seen = window.localStorage.getItem("trf-network-coach-v1") === "1";
    } catch {}
    if (!seen && questions.length) {
      const id = requestAnimationFrame(() => setCoach(true));
      return () => cancelAnimationFrame(id);
    }
  }, [questions.length]);

  const coachDone = useCallback(() => {
    setCoach(false);
    try {
      window.localStorage.setItem("trf-network-coach-v1", "1");
    } catch {}
  }, []);

  const member = me?.membership === "member";
  const sorted = useMemo(() => [...questions].sort((a, b) => a.at - b.at), [questions]);

  // What this account already answered in this film.
  useEffect(() => {
    if (!supabase) return;
    let cancelled = false;
    supabase.rpc("network_film_state", { p_film: film.slug }).then(({ data }) => {
      if (cancelled || !Array.isArray(data)) return;
      const map = {};
      for (const row of data) map[row.question_id] = row;
      setAnswers(map);
    });
    return () => {
      cancelled = true;
    };
  }, [supabase, film.slug, claimTick]);

  // A guest's answers in this film, so the markers show what they already answered.
  useEffect(() => {
    if (signedIn) return;
    const map = {};
    for (const g of guest ?? []) if (g.film === film.slug) map[g.question] = { choice: g.choice, points: g.points, resolved: g.kind !== "prediction", answer: g.answer, guest: true };
    const id = requestAnimationFrame(() => setAnswers(map));
    return () => cancelAnimationFrame(id);
  }, [signedIn, guest, film.slug]);

  // Pre-roll: the film's sponsor, by name, for everyone who is not a paying member. No sponsor, no pre-roll.
  useEffect(() => {
    if (!sponsor || member || started || preroll <= 0) return;
    const id = setTimeout(() => setPreroll((n) => n - 1), 1000);
    return () => clearTimeout(id);
  }, [sponsor, member, started, preroll]);

  // Build the YouTube player.
  useEffect(() => {
    let destroyed = false;
    const wrapper = hostRef.current;
    const events = {
      onReady: (e) => {
        setReady(true);
        const d = e.target.getDuration?.();
        if (d) setDuration(d);
      },
      onStateChange: (e) => {
        const state = e.data;
        setPlaying(state === 1);
        if (state === 1) {
          setStarted(true);
          setEnded(false);
        }
        if (state === 0) setEnded(true);
      },
    };
    if (film.muxPlaybackId) {
      createOwnPlayer(wrapper, film.muxPlaybackId, Math.floor(startAt) || 0, events).then((api) => {
        if (destroyed) api.destroy();
        else playerRef.current = api;
      });
    } else {
      loadYouTube().then((YT) => {
        if (destroyed || !wrapper) return;
        // The iframe lives in a node React never renders, so unmounting stays clean.
        const target = document.createElement("div");
        wrapper.appendChild(target);
        playerRef.current = new YT.Player(target, {
          videoId: film.youtubeId,
          host: "https://www.youtube-nocookie.com",
          playerVars: { playsinline: 1, rel: 0, modestbranding: 1, start: Math.floor(startAt) || 0 },
          events,
        });
      });
    }
    return () => {
      destroyed = true;
      try {
        playerRef.current?.destroy?.();
      } catch {}
      playerRef.current = null;
      if (wrapper) wrapper.innerHTML = "";
    };
  }, [film.youtubeId, film.muxPlaybackId, startAt]);

  const award = useCallback(
    (result, pts) => {
      applyResult(result, pts);
      if (pts > 0) setEarned((n) => n + pts);
    },
    [applyResult],
  );

  const reveal = useCallback(
    async (q) => {
      if (!signedIn || !supabase || revealing.current.has(q.id)) return;
      revealing.current.add(q.id);
      const { data, error } = await supabase.rpc("network_reveal", { p_question: q.id });
      if (error || !data?.answered) return;
      setAnswers((prev) => ({ ...prev, [q.id]: { ...prev[q.id], resolved: true, answer: data.answer, points: data.points } }));
      award(data, data.points);
      setActive({ q, mode: "reveal", data });
    },
    [signedIn, supabase, award],
  );

  // The clock: questions, reveals and watch credit.
  useEffect(() => {
    const id = setInterval(() => {
      const pl = playerRef.current;
      if (!pl?.getCurrentTime) return;
      const t = pl.getCurrentTime() || 0;
      setTime(t);
      const isPlaying = pl.getPlayerState?.() === 1;

      if (isPlaying && lastT.current != null) {
        const delta = t - lastT.current;
        if (delta > 0 && delta < 2.5) watched.current += delta;
      }
      lastT.current = t;

      if (isPlaying && signedIn && watched.current >= 60) {
        watched.current -= 60;
        supabase?.rpc("network_watch_minute", { p_film: film.slug, p_minute: Math.floor(t / 60) }).then(({ data }) => {
          if (data?.credited) award(data, data.points);
        });
      }

      if (!isPlaying) return;

      for (const q of sorted) {
        const a = answers[q.id];
        if (q.kind === "prediction" && q.revealAt && t >= q.revealAt && a && !a.resolved) {
          reveal(q);
          continue;
        }
        if (t >= q.at && t < q.at + SHOW_FOR && !shown.current.has(q.id)) {
          shown.current.add(q.id);
          setActive((cur) => {
            if (cur && cur.mode === "ask") return cur;
            return { q, mode: a ? "already" : "ask" };
          });
          break;
        }
      }

      setActive((cur) => {
        if (!cur) return cur;
        if (cur.mode === "ask" && t > cur.q.at + SHOW_FOR) return null;
        if (cur.mode === "already" && t > cur.q.at + 5) return null;
        return cur;
      });
    }, 500);
    return () => clearInterval(id);
  }, [sorted, answers, signedIn, supabase, film.slug, award, reveal]);

  // Full time: settle any open prediction (Kahneman: end on the peak).
  useEffect(() => {
    if (!ended) return;
    for (const q of sorted) {
      const a = answers[q.id];
      if (q.kind === "prediction" && a && !a.resolved) Promise.resolve().then(() => reveal(q));
    }
  }, [ended, sorted, answers, reveal]);

  function showFlash(q, data) {
    const text =
      q.kind === "prediction"
        ? "Locked in"
        : q.kind === "reaction"
          ? `+${data.points}`
          : data.correct
            ? `Correct. +${data.points}`
            : "Not this time";
    setFlash({ id: q.id, text, good: q.kind === "prediction" || q.kind === "reaction" || data.correct });
    setTimeout(() => setFlash((f) => (f?.id === q.id ? null : f)), 3200);
  }

  async function answer(q, choice) {
    if (!signedIn) {
      // Panel R7: guests play. The server checks the answer; nothing is scored until they sign in.
      let data;
      try {
        const res = await fetch("/api/network/peek", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ film: film.slug, question: q.id, choice }),
        });
        data = res.ok ? await res.json() : null;
      } catch {
        data = null;
      }
      if (!data) {
        notify("That didn't go through. Try again.");
        return;
      }
      addGuestAnswer({ film: film.slug, question: q.id, token: data.token, points: data.points, choice: data.choice, answer: data.answer, correct: data.correct, kind: q.kind });
      const result = { ...data, guest: true };
      setAnswers((prev) => ({ ...prev, [q.id]: { choice: data.choice, points: data.points, resolved: q.kind !== "prediction", answer: data.answer, guest: true } }));
      if (data.points > 0) setEarned((n) => n + data.points);
      showFlash(q, data);
      setActive({ q, mode: "result", data: result });
      return;
    }
    const { data, error } = await supabase.rpc("network_answer", { p_question: q.id, p_choice: choice });
    if (error) {
      notify("That didn't go through. Try again.");
      return;
    }
    const row = {
      choice: data.already ? data.choice : choice,
      points: data.points,
      resolved: q.kind !== "prediction",
      answer: data.answer,
    };
    setAnswers((prev) => ({ ...prev, [q.id]: row }));
    award(data, data.points);
    if (!data.already) showFlash(q, data);
    setActive({ q, mode: data.already ? "already" : "result", data: { ...data, choice: row.choice } });
  }

  function startPlay() {
    const pl = playerRef.current;
    if (!pl?.playVideo) return;
    setStarted(true);
    pl.playVideo();
  }

  function jumpTo(q) {
    const pl = playerRef.current;
    if (!pl?.seekTo) return;
    shown.current.delete(q.id);
    pl.seekTo(Math.max(0, q.at - 1), true);
    pl.playVideo?.();
    setStarted(true);
  }

  async function shareMoment() {
    const sec = Math.floor(time);
    const url = `${window.location.origin}${window.location.pathname}?t=${sec}`;
    const text = `${film.title} at ${clock(sec)}, on the TRF Network`;
    try {
      if (navigator.share) {
        await navigator.share({ title: film.title, text, url });
        return;
      }
    } catch {
      return;
    }
    try {
      await navigator.clipboard.writeText(`${text}\n${url}`);
      notify("Link copied. Send it to your supporters club group.");
    } catch {
      window.open(`https://wa.me/?text=${encodeURIComponent(`${text}\n${url}`)}`, "_blank", "noopener");
    }
  }

  const answeredCount = sorted.filter((q) => answers[q.id]).length;
  const showPreroll = Boolean(sponsor) && !member && !started && preroll > 0;
  const asking = active?.mode === "ask" ? active : null;
  const keepHere = () => {
    playerRef.current?.pauseVideo?.();
    openKeep(`/network/watch/${film.slug}?t=${Math.floor(time)}`);
  };

  return (
    <div className={p.layout}>
      <div className={p.main}>
        <div className={p.stage}>
          <div ref={hostRef} className={p.frame} />
          {!started ? (
            <div className={p.cover}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={art?.src ?? youtubeThumbnailUrl(film.youtubeId, "hq720")} alt="" className={p.coverImg} />
              {showPreroll ? (
                <div className={p.preroll} role="status">
                  <div className={p.prerollTag}>Presented by</div>
                  <div className={`${s.display} ${p.prerollName}`}>{sponsor.name}</div>
                </div>
              ) : (
                <button type="button" className={p.bigPlay} onClick={startPlay} disabled={!ready} aria-label={`Play ${film.title}`}>
                  <Play aria-hidden />
                  <span>{ready ? (startAt ? `Play from ${clock(startAt)}` : "Play") : "Loading"}</span>
                </button>
              )}
            </div>
          ) : null}
          {/* Panel R1: the channel mark, on the picture, two seconds, then gone. */}
          {started ? <div className={p.bug} aria-hidden>TRF NETWORK</div> : null}
          {asking ? (
            <QuestionOverlay
              key={asking.q.id}
              q={asking.q}
              time={time}
              onAnswer={(q, i) => {
                coachDone();
                return answer(q, i);
              }}
            />
          ) : null}
          {flash ? (
            <div className={`${p.flash} ${flash.good ? p.flashGood : ""}`} role="status">
              {flash.text}
            </div>
          ) : null}
        </div>

        <div className={p.strip} aria-label="Questions in this film">
          <div className={p.track}>
            <div className={p.fill} style={{ width: `${duration ? Math.min(100, (time / duration) * 100) : 0}%` }} />
            {sorted.map((q) => {
              const a = answers[q.id];
              return (
                <button
                  key={q.id}
                  type="button"
                  className={`${p.marker} ${a ? p.markerDone : ""}`}
                  style={{ left: `${duration ? (q.at / duration) * 100 : 0}%` }}
                  onClick={() => jumpTo(q)}
                  aria-label={`${KIND_LABEL[q.kind]} at ${clock(q.at)}${a ? ", answered" : ""}`}
                >
                  {a ? <Check aria-hidden /> : "?"}
                </button>
              );
            })}
          </div>
          {coach && !active ? (
            <div className={p.coach} role="note">
              <b>New here?</b> Red dots are questions. They pop up as the film plays, or tap one to jump to it.
              <button type="button" onClick={coachDone}>
                Got it
              </button>
            </div>
          ) : null}
          <div className={p.stripMeta}>
            <span>
              {clock(time)} / {clock(duration)}
            </span>
            <span>
              {sorted.length ? `${answeredCount} of ${sorted.length} answered` : "Watch to earn points"}
            </span>
          </div>
        </div>

      </div>

      <aside className={p.side}>
        {ended ? (
          <EndCard earned={earned} signedIn={signedIn} guestPoints={guestPoints} onKeep={keepHere} next={nextFilms[0]} questions={sorted} answers={answers} balance={me?.balance} />
        ) : active && active.mode !== "ask" ? (
          <QuestionCard
            key={`${active.q.id}-${active.mode}`}
            active={active}
            answers={answers}
            signedIn={signedIn}
            sponsor={sponsor}
            guestPoints={guestPoints}
            onKeep={keepHere}
            onClose={() => setActive(null)}
          />
        ) : (
          <IdleCard sorted={sorted} answers={answers} time={time} earned={earned} signedIn={signedIn} guestPoints={guestPoints} onKeep={keepHere} balance={me?.balance} asking={Boolean(asking)} />
        )}
      </aside>

      <div className={p.info}>
        <div className={p.titleRow}>
          {poster ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img className={p.poster} src={poster.src} srcSet={poster.srcSet} sizes="(min-width: 1000px) 200px, 118px" width="1360" height="2048" alt="" />
          ) : null}
          <div className={p.titleText}>
           
            <h1 className={p.title}>{film.title}</h1>
            {poster?.line ? <p className={p.tagline}>{poster.line}</p> : null}
            {film.clubs.length ? <div className={p.clubsLine}>{film.clubs.slice(0, 3).join(", ")}</div> : null}
          </div>
          <button type="button" className={`${s.btn} ${s.btnGhost}`} style={{ whiteSpace: "nowrap", flex: "0 0 auto" }} onClick={shareMoment}>
            <Share2 aria-hidden /> Share this moment
          </button>
        </div>
      </div>

    </div>
  );
}

/** Panel R8: the question sits inside the picture, with a ring that runs down its 25 seconds. */
function QuestionOverlay({ q, time, onAnswer }) {
  const [busy, setBusy] = useState(false);
  const left = Math.max(0, Math.min(SHOW_FOR, q.at + SHOW_FOR - time));
  const r = 16;
  const len = 2 * Math.PI * r;
  async function pick(i) {
    if (busy) return;
    setBusy(true);
    await onAnswer(q, i);
    setBusy(false);
  }
  return (
    <div className={`${p.overlay} ${q.kind === "sponsored" ? p.overlaySponsored : ""}`} role="region" aria-live="polite" aria-label={KIND_LABEL[q.kind]}>
      <div className={p.ovRow}>
        <svg className={p.ring} viewBox="0 0 40 40" aria-hidden>
          <circle cx="20" cy="20" r={r} className={p.ringTrack} />
          <circle cx="20" cy="20" r={r} className={p.ringRun} strokeDasharray={len} strokeDashoffset={len * (1 - left / SHOW_FOR)} />
          <text x="20" y="24" textAnchor="middle">{Math.ceil(left)}</text>
        </svg>
        <div className={p.ovBody}>
          <div className={p.ovKind}>
            {KIND_LABEL[q.kind]} · {POINTS_LINE[q.kind]}
          </div>
          <div className={p.ovPrompt}>{q.prompt}</div>
        </div>
      </div>
      <div className={p.ovOpts}>
        {q.options.map((label, i) => (
          <button key={label} type="button" className={p.ovOpt} onClick={() => pick(i)} disabled={busy}>
            {label}
          </button>
        ))}
      </div>
    </div>
  );
}

const POINTS_LINE = { knowledge: "+50", reaction: "+20", prediction: "+30 bonus", sponsored: "+100" };

function IdleCard({ sorted, answers, time, earned, signedIn, guestPoints, onKeep, balance, asking }) {
  const upcoming = sorted.find((q) => q.at > time && !answers[q.id]);
  return (
    <div className={p.card}>
      <div className={s.eyebrow}>{sorted.length ? "The game within the game" : "Watch and earn"}</div>
      {asking ? (
        <p className={p.idleLine}>
          <b>Question on screen.</b> Answer it in the picture.
        </p>
      ) : upcoming ? (
        <p className={p.idleLine}>
          Next question at <b>{clock(upcoming.at)}</b>. Keep watching.
        </p>
      ) : sorted.length ? (
        <p className={p.idleLine}>Every question in this film has passed. Tap a red marker to go back to one.</p>
      ) : (
        <p className={p.idleLine}>No questions in this one. Every full minute you watch still earns 5 points.</p>
      )}
      {signedIn ? (
        <div className={p.idleStats}>
          <div>
            <b>{formatPoints(earned)}</b>
            <span>this film</span>
          </div>
          <div>
            <b>{formatPoints(balance ?? 0)}</b>
            <span>your points</span>
          </div>
        </div>
      ) : guestPoints > 0 ? (
        <button type="button" className={`${s.btn} ${s.btnRed} ${s.btnBlock}`} style={{ marginTop: 14 }} onClick={onKeep}>
          Keep my {formatPoints(guestPoints)} points
        </button>
      ) : sorted.length ? (
        <p className={p.idleSub}>Answer as you go. Sign in later and the points are yours.</p>
      ) : null}
    </div>
  );
}

function QuestionCard({ active, answers, signedIn, sponsor, guestPoints, onKeep, onClose }) {
  const { q, mode, data } = active;
  const a = answers[q.id];
  const sponsored = q.kind === "sponsored";
  const total = data?.distribution ? Object.values(data.distribution).reduce((x, y) => x + Number(y), 0) : 0;
  const guestResult = !signedIn && data?.guest;

  return (
    <div className={`${p.card} ${p.qcard} ${sponsored ? p.sponsored : ""}`} role="region" aria-live="polite" aria-label={KIND_LABEL[q.kind]}>
      <div className={p.qHead}>
        <span className={p.qKind}>{KIND_LABEL[q.kind]}</span>
        <span className={p.qPts}>{POINTS_LINE[q.kind]}</span>
      </div>
      {sponsored && sponsor ? (
        <div className={p.sponsor}>
          Presented by{" "}
          {sponsor.url ? (
            <a href={sponsor.url} target="_blank" rel="noopener sponsored" className={p.sponsorLink}>
              {sponsor.name}
            </a>
          ) : (
            sponsor.name
          )}
        </div>
      ) : null}
      <h2 className={p.qText}>{q.prompt}</h2>

      {mode === "already" ? (
        <div className={p.already}>
          <Lock aria-hidden />
          <div>
            <b>Already scored</b>
            <span>Points are earned once per question. Keep watching to earn more.</span>
          </div>
        </div>
      ) : null}

      {mode === "result" || mode === "reveal" ? (
        <div className={p.opts}>
          {q.options.map((label, i) => {
            const chosen = (data?.choice ?? a?.choice) === i;
            const knownAnswer = data?.answer ?? null;
            const isRight = knownAnswer != null && knownAnswer === i;
            const isWrong = chosen && knownAnswer != null && knownAnswer !== i;
            const share = total && data?.distribution ? Math.round((Number(data.distribution[i] || 0) / total) * 100) : null;
            return (
              <div key={label} className={`${p.opt} ${chosen ? p.optChosen : ""} ${isRight ? p.optRight : ""} ${isWrong ? p.optWrong : ""}`}>
                {share != null ? <span className={p.optBar} style={{ width: `${share}%` }} /> : null}
                <span className={p.optLabel}>
                  {label}
                  {share != null ? <em>{share}%</em> : null}
                </span>
              </div>
            );
          })}
        </div>
      ) : null}

      {mode === "result" ? (
        <p className={p.verdict}>
          {q.kind === "prediction"
            ? "Locked in. The reveal comes later in the film."
            : q.kind === "reaction"
              ? `No wrong answers. +${data.points}.${total ? " That's how the fans voted." : ""}`
              : data.correct
                ? `Correct. +${data.points}`
                : "Not this time. The right answer is in green."}
        </p>
      ) : null}
      {(mode === "result" || mode === "reveal") && data?.points_off ? (
        <p className={p.coachLine}>Points on this film switch on when it moves to the TRF player.</p>
      ) : null}
      {mode === "reveal" ? (
        <p className={p.verdict}>{data.correct ? `Called it. Bonus +${data.points}` : "Not this time. That's the result in green."}</p>
      ) : null}

      {guestResult && guestPoints > 0 ? (
        <div className={p.keepBox}>
          <div className={`${s.display} ${p.keepBig}`}>+{formatPoints(guestPoints)}</div>
          <p>is yours. Keep it.</p>
          <button type="button" className={`${s.btn} ${s.btnRed} ${s.btnBlock}`} onClick={onKeep}>
            Keep my points
          </button>
        </div>
      ) : null}

      <button type="button" className={p.closeLink} onClick={onClose}>
        Back to the film
      </button>
    </div>
  );
}

/** Panel R9: every film ends on what you gained, then the next film starts on its own. */
function EndCard({ earned, signedIn, guestPoints, onKeep, next, questions, answers, balance }) {
  const router = useRouter();
  const [count, setCount] = useState(NEXT_IN);
  const [cancelled, setCancelled] = useState(false);
  const scored = questions.filter((q) => answers[q.id] && (q.kind === "reaction" || answers[q.id].points > 0)).length;
  const keep = !signedIn && guestPoints > 0;

  useEffect(() => {
    if (!next || cancelled || keep) return;
    if (count <= 0) {
      router.push(`/network/watch/${next.slug}`);
      return;
    }
    const id = setTimeout(() => setCount((n) => n - 1), 1000);
    return () => clearTimeout(id);
  }, [next, cancelled, keep, count, router]);

  const big = signedIn ? earned : guestPoints;
  return (
    <div className={`${p.card} ${p.endCard}`}>
      <div className={s.eyebrow}>Full time</div>
      {big > 0 ? (
        <>
          <div className={`${s.display} ${p.endBig}`}>+{formatPoints(big)}</div>
          <p className={p.idleLine}>
            {keep ? "Yours to keep. " : "Points from this film. "}
            {questions.length ? `${scored} of ${questions.length} questions scored.` : ""}
          </p>
          {signedIn ? <p className={p.coachLine}>You have {formatPoints(balance ?? 0)} points.</p> : null}
        </>
      ) : (
        <>
          <div className={`${s.display} ${p.endMid}`}>That&apos;s the film</div>
          <p className={p.idleLine}>{questions.length ? "Answer as you go next time. Every right answer scores." : "Thanks for watching the fans."}</p>
        </>
      )}
      {keep ? (
        <button type="button" className={`${s.btn} ${s.btnRed} ${s.btnBlock}`} onClick={onKeep}>
          Keep my {formatPoints(guestPoints)} points
        </button>
      ) : null}
      {next ? (
        <>
          <Link href={`/network/watch/${next.slug}`} className={`${p.nextUp} ${posterFor(next.youtubeId) ? p.nextPoster : ""}`}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={posterFor(next.youtubeId)?.src ?? youtubeThumbnailUrl(next.youtubeId, "mqdefault")} alt="" />
            <div>
              <span>{!keep && !cancelled ? `Up next in ${count}` : "Up next"}</span>
              <b>{next.title}</b>
            </div>
          </Link>
          {!keep && !cancelled ? (
            <div className={p.nextBtns}>
              <Link href={`/network/watch/${next.slug}`} className={`${s.btn} ${s.btnRed}`}>
                <Play aria-hidden /> Play now
              </Link>
              <button type="button" className={`${s.btn} ${s.btnGhost}`} onClick={() => setCancelled(true)}>
                Cancel
              </button>
            </div>
          ) : null}
        </>
      ) : null}
      {signedIn ? (
        <Link href="/network/store" className={`${s.btn} ${s.btnGhost} ${s.btnBlock}`} style={{ marginTop: 10 }}>
          Spend your points
        </Link>
      ) : null}
    </div>
  );
}
