"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import ProgrammeCTA from "@/components/ProgrammeCTA";
import { ANSWER_GRACE_MS, BUZZER_WINDOW_SECONDS, ROUND_MS, WINDOW_MS, cluesAt, valueAt } from "@/lib/guesser/buzzer/engine";
import { nextSyncDelay, unlockSeconds } from "@/lib/guesser/buzzer/client-clock";
import { filterNames } from "@/lib/guesser/buzzer/names";
import { armSound, getMuted, playSound, setMuted, subscribeMuted } from "@/lib/play/sound";
import styles from "./BuzzerGame.module.css";
import GameKeyboard, { applyKey, touchInputProps, useTouchKeyboard } from "@/components/games/GameKeyboard";

const API = "/api/guesser/board";
const CLUE_LABELS = ["The Opening", "Identity", "Career", "The Moment"];

async function post(action, body = {}) {
  const res = await fetch(API, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ action, ...body }),
  });
  return res.json().catch(() => null);
}

function MuteButton() {
  const muted = useSyncExternalStore(subscribeMuted, getMuted, () => false);
  useEffect(() => armSound(), []);
  return (
    <button
      type="button"
      className={styles.mute}
      onClick={() => setMuted(!muted)}
      aria-pressed={muted}
      aria-label={muted ? "Sound off. Turn sound on" : "Sound on. Turn sound off"}
    >
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M11 5 6 9H3v6h3l5 4V5z" fill="currentColor" />
        {muted ? (
          <path d="m16 9 5 6m0-6-5 6" />
        ) : (
          <>
            <path d="M15.5 8.5a5 5 0 0 1 0 7" />
            <path d="M18.5 5.5a9 9 0 0 1 0 13" />
          </>
        )}
      </svg>
    </button>
  );
}

function shareText(view) {
  const marks = view.players.map((p) => (p.points >= 3 ? "🟩" : p.points >= 1 ? "🟨" : "⬛")).join("");
  return `The Guesser #${view.number}\n${view.score}/${view.maxScore} ${marks}\nthereflectivefootball.com/guesser`;
}

/**
 * The daily buzzer board. The server owns the clock: it decides which clues are showing, what the
 * points are worth at the tap, and whether an answer arrived in time. This component only draws that
 * state and asks the server to act.
 *
 * @param {{names: [string, string, string[], string][], signedIn: boolean}} props
 */
export default function BuzzerGame({ names, signedIn: signedInProp }) {
  const [view, setView] = useState(null);
  const [error, setError] = useState("");
  // Local drawing clock: when the last server reading arrived, now, and when the tap froze it.
  const [times, setTimes] = useState({ synced: 0, now: 0, froze: 0 });
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [query, setQuery] = useState("");
  const touch = useTouchKeyboard();
  const [options, setOptions] = useState(null);
  const [freezing, setFreezing] = useState(false);
  const [copied, setCopied] = useState(false);
  const lastSecond = useRef(-1);
  const inputRef = useRef(null);
  const gameRef = useRef(null);
  const buzzing = useRef(false);
  const viewRef = useRef(null);

  const apply = useCallback((data) => {
    if (!data || data.ok === false) {
      setError("Something went wrong. Refresh to try again.");
      return null;
    }
    const prev = viewRef.current;
    const doneBefore = prev ? prev.players.filter((p) => p.state === "done").length : 0;
    const newlyDone = data.players.filter((p) => p.state === "done").length > doneBefore;
    if (newlyDone) {
      const finished = data.players.filter((p) => p.state === "done").at(-1);
      playSound(finished?.correct ? "correct" : "wrong");
    } else if (data.outcome === "wrong" || data.outcome === "late") {
      playSound("wrong");
    }
    viewRef.current = data;
    const at = performance.now();
    setTimes({ synced: at, now: at, froze: 0 });
    setView(data);
    setFreezing(false);
    setError("");
    return data;
  }, []);

  const sync = useCallback(() => {
    return fetch(API, { cache: "no-store" })
      .then((r) => r.json())
      .then(apply)
      .catch(() => setError("Lost the connection. Refresh to try again."));
  }, [apply]);

  // First load: ask the server where today's board stands.
  useEffect(() => {
    let alive = true;
    fetch(API, { cache: "no-store" })
      .then((r) => r.json())
      .then((d) => alive && apply(d))
      .catch(() => alive && setError("The board did not load. Refresh to try again."));
    return () => {
      alive = false;
    };
  }, [apply]);

  const cur = view?.current ?? null;
  const running = Boolean(cur && !cur.frozen && !freezing);

  // A steady local clock for drawing. It never decides anything.
  useEffect(() => {
    if (!cur) return undefined;
    const id = setInterval(() => setTimes((t) => ({ ...t, now: performance.now() })), 100);
    return () => clearInterval(id);
  }, [cur]);

  const sinceSync = times.now - times.synced;
  const elapsed = !cur
    ? 0
    : cur.frozen
      ? cur.elapsedMs
      : freezing
        ? Math.min(ROUND_MS, cur.elapsedMs + (times.froze - times.synced))
        : Math.min(ROUND_MS, cur.elapsedMs + sinceSync);
  const answerLeft = cur?.frozen ? Math.max(0, cur.answerRemainingMs - sinceSync) : 0;
  // After a wrong answer or a time-out the buzzer stays locked until the server says otherwise. The
  // countdown is counted from the server's `unlocksInMs`, but it never re-enables the box: only a
  // fresh server reading with `lockedOut: false` does.
  const locked = Boolean(cur?.lockedOut) && !freezing;
  const unlockLeftSeconds = unlockSeconds(cur, sinceSync);

  // Ask the server again when the next thing is due: a new clue, the end of the round, or the
  // end of the typing window. If the server's clock is a touch behind ours, ask again shortly.
  useEffect(() => {
    if (!cur || freezing) return undefined;
    const id = setTimeout(sync, nextSyncDelay(cur));
    return () => clearTimeout(id);
  }, [view, cur, freezing, sync]);

  // A tick for every second the clock runs.
  const second = Math.floor(elapsed / 1000);
  useEffect(() => {
    if (!running) {
      lastSecond.current = -1;
      return;
    }
    if (second !== lastSecond.current && second > 0) playSound("tick");
    lastSecond.current = second;
  }, [second, running]);

  const expected = cur && !cur.frozen ? cluesAt(elapsed) : 0;
  useEffect(() => {
    if (cur && !cur.frozen && !freezing && expected > cur.unlocked) {
      const id = setTimeout(sync, 300);
      return () => clearTimeout(id);
    }
    return undefined;
  }, [expected, cur, freezing, sync]);

  async function start() {
    armSound();
    setBusy(true);
    setNotice("");
    setQuery("");
    setOptions(null);
    apply(await post("start"));
    setBusy(false);
  }

  // Keep the status line, cylinders, answer box and clue on screen once the keyboard opens.
  function frameBoard() {
    if (typeof window === "undefined" || !window.matchMedia("(max-width: 640px)").matches) return;
    gameRef.current?.scrollIntoView({ block: "start", behavior: "auto" });
  }

  // Tapping the answer box is the buzz. The input takes focus from the player's own tap, so the
  // keyboard opens at once; the server then freezes the clock.
  async function tap() {
    if (!cur || cur.frozen || locked || freezing || buzzing.current) return;
    buzzing.current = true;
    playSound("buzz");
    setTimes((t) => ({ ...t, froze: performance.now() }));
    setFreezing(true);
    setNotice("");
    setTimeout(frameBoard, 60);
    setTimeout(frameBoard, 350);
    const data = apply(await post("buzz"));
    buzzing.current = false;
    if (data?.current?.frozen && !touch) {
      setTimeout(() => inputRef.current?.focus({ preventScroll: true }), 30);
    }
  }

  // Desktop: the space bar is the buzzer.
  useEffect(() => {
    if (!running || touch) return undefined;
    const onKey = (e) => {
      if (e.code !== "Space" || e.repeat || e.target?.tagName === "INPUT") return;
      e.preventDefault();
      tap();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  async function submit(body) {
    if (busy) return;
    setBusy(true);
    const data = apply(await post("answer", body));
    setBusy(false);
    if (!data) return;
    setQuery("");
    setOptions(null);
    if (data.outcome === "unknown") setNotice("Pick a name from the list.");
    else if (data.outcome === "ambiguous") {
      setNotice("More than one player has that name. Pick one.");
      setOptions(data.options);
    } else if (data.outcome === "repeat") {
      setNotice("You already tried that one.");
    } else if (data.outcome === "late") setNotice("Time ran out. The clock is moving again.");
    else setNotice("");
    if (data.outcome === "unknown" || data.outcome === "ambiguous" || data.outcome === "repeat") setTimeout(() => inputRef.current?.focus(), 50);
  }

  async function copyShare() {
    const text = shareText(view);
    try {
      if (navigator.share) await navigator.share({ text });
      else {
        await navigator.clipboard.writeText(text);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
      }
    } catch {
      /* the player closed the share sheet */
    }
  }

  const suggestions = options
    ? options.map((id) => names.find((n) => n[0] === id)).filter(Boolean)
    : filterNames(names, query, 5);

  if (error && !view) {
    return (
      <div className={styles.game}>
        <p className={styles.notice} role="alert">{error}</p>
      </div>
    );
  }
  if (!view) {
    return (
      <div className={styles.game}>
        <p className={styles.copy} aria-live="polite">Loading today&apos;s board.</p>
      </div>
    );
  }

  const signedIn = signedInProp || view.signedIn;
  const doneCount = view.players.filter((p) => p.state === "done").length;
  const lastDone = [...view.players].reverse().find((p) => p.state === "done");

  const playing = view.status === "live" || view.status === "between";
  const header = (
    <>
      <div className={styles.top}>
        <p className={styles.kicker}>The Guesser #{view.number}</p>
        {playing ? <p className={`${styles.kicker} ${styles.player}`}>Player {view.index} of {view.total}</p> : null}
        <div className={styles.topEnd}>
          {view.status !== "intro" ? (
            <p className={styles.scoreline} aria-label={`${view.score} of ${view.maxScore} points`}>
              {view.score}/{view.maxScore}
            </p>
          ) : null}
          <MuteButton />
        </div>
      </div>
      <ol className={styles.dots} aria-hidden="true">
        {view.players.map((p) => (
          <li
            key={p.n}
            className={`${styles.dot} ${p.state === "done" ? (p.points > 0 ? styles.dotGood : styles.dotMiss) : p.n === view.index ? styles.dotNow : ""}`}
          />
        ))}
      </ol>
      {error ? <p className={styles.notice} role="alert">{error}</p> : null}
    </>
  );

  if (view.status === "intro") {
    return (
      <div className={styles.game}>
        {header}
        <section className={styles.panel}>
          <h2 className={styles.title}>Five players. Twenty points.</h2>
          <p className={styles.copy}>
            A new clue lands every {BUZZER_WINDOW_SECONDS} seconds, just as the points drop. Tap to answer to
            freeze the clock, then name the player. A wrong answer costs nothing, but you only get one.
          </p>
          <button type="button" className={styles.primary} onClick={start} disabled={busy}>
            Start today&apos;s board
          </button>
        </section>
      </div>
    );
  }

  if (view.status === "between") {
    const reveal = lastDone;
    return (
      <div className={styles.game}>
        {header}
        {reveal ? (
          <section className={`${styles.panel} ${styles.reveal}`} aria-live="polite">
            <p className={styles.kicker}>
              {reveal.correct ? `Correct. ${reveal.points} point${reveal.points === 1 ? "" : "s"}` : "No points this time"}
            </p>
            <p className={styles.revealName}>{reveal.name}</p>
          </section>
        ) : null}
        <button type="button" className={styles.primary} onClick={start} disabled={busy}>
          {doneCount === 0 ? "Start" : `Player ${view.index}`}
        </button>
      </div>
    );
  }

  if (view.status === "complete") {
    return (
      <div className={styles.game}>
        {header}
        <section className={styles.panel}>
          <p className={styles.kicker}>Full time</p>
          <p className={styles.big} data-testid="buzzer-score">{view.score}/{view.maxScore}</p>
          <ul className={styles.rows}>
            {view.players.map((p) => (
              <li key={p.n} className={styles.row}>
                <span>{p.name}</span>
                <span className={styles.rowPts}>{p.points}</span>
              </li>
            ))}
          </ul>
          <button type="button" className={`${styles.primary} ${styles.ghost}`} onClick={copyShare}>
            {copied ? "Copied" : "Share your score"}
          </button>
        </section>
        <ProgrammeCTA signedIn={signedIn} />
        <p className={styles.copy}>A new board arrives at midnight Dubai time.</p>
        <div className={styles.links}>
          <Link href="/reflections" className={`${styles.primary} ${styles.ghost}`}>Vote in The Reflectives</Link>
          <Link href="/films" className={`${styles.primary} ${styles.ghost}`}>Watch the films</Link>
        </div>
      </div>
    );
  }

  // Live round.
  const value = valueAt(elapsed);
  const unlocked = Math.max(cur.unlocked, 1);
  const inFinal = elapsed >= WINDOW_MS * 4;
  const finalLeft = inFinal ? Math.max(0, 1 - (elapsed - WINDOW_MS * 4) / WINDOW_MS) : 1;
  const held = cur.frozen || freezing;
  const shown = cur.clues.slice(0, unlocked);
  const newest = shown.length - 1;
  const pts = (n) => `${n} point${n === 1 ? "" : "s"}`;
  const finalNext = cur.unlocksAtMs >= WINDOW_MS * 4;
  const head = locked
    ? finalNext
      ? "Not quite. The final window unlocks your buzzer."
      : "Not quite. Next clue unlocks your buzzer."
    : notice
      ? notice
      : held
        ? `Frozen at ${pts(cur.frozen ? cur.value : value)}`
        : `${pts(value)} right now`;

  return (
    <div className={styles.game} ref={gameRef}>
      {header}

      <div className={styles.set}>
        <section className={styles.screen} aria-label="Clues">
          {shown.slice(0, newest).map((text, i) => (
            <p key={i} className={styles.past}>
              <span className={styles.pastLabel}>Clue {i + 1} · {CLUE_LABELS[i]}</span>
              {text}
            </p>
          ))}
          <p className={`${styles.clue} ${newest > 0 ? styles.clueNew : ""}`} key={newest}>
            <span className={styles.clueLabel}>Clue {newest + 1} · {CLUE_LABELS[newest]}</span>
            {shown[newest]}
          </p>
          {cur.wrong?.length ? (
            <p className={styles.tried}>
              <span className={styles.triedLabel}>Not</span> {cur.wrong.join(", ")}
            </p>
          ) : null}
        </section>

        <div className={`${styles.tower} ${held ? styles.towerHeld : ""}`} aria-hidden="true">
          {[4, 3, 2, 1].map((n, i) => {
            const into = elapsed - i * WINDOW_MS;
            const fill = into <= 0 ? 1 : into >= WINDOW_MS ? 0 : 1 - into / WINDOW_MS;
            const active = into >= 0 && into < WINDOW_MS;
            const spent = into >= WINDOW_MS;
            return (
              <div key={n} className={`${styles.led} ${active ? styles.ledOn : ""} ${spent ? styles.ledSpent : ""}`}>
                {active ? <div className={styles.ledFill} style={{ height: `${Math.round(fill * 100)}%` }} /> : null}
                <span className={styles.ledNum}>{n}</span>
              </div>
            );
          })}
        </div>
      </div>

      <div className={`${styles.final} ${inFinal ? styles.finalLive : ""}`} aria-hidden="true">
        <div className={styles.finalBar}>
          <div className={styles.finalFill} style={{ width: `${Math.round(finalLeft * 100)}%` }} />
        </div>
        <p className={styles.finalLabel}>Final {BUZZER_WINDOW_SECONDS}s · 1 pt</p>
      </div>

      {!held ? (
        <div className={styles.podium}>
          <button
            type="button"
            className={styles.buzz}
            onClick={tap}
            disabled={locked}
            aria-label={locked ? `Buzzer locked for ${unlockLeftSeconds} seconds` : "Buzz to answer"}
          >
            {locked ? <span className={styles.buzzLock}>{unlockLeftSeconds}</span> : "BUZZ"}
          </button>
          <div className={styles.plinth} />
        </div>
      ) : null}

      <form
        className={`${styles.answer} ${held ? styles.answerHeld : locked ? styles.answerOut : styles.answerIdle}`}
        onSubmit={(e) => {
          e.preventDefault();
          if (cur.frozen && query.trim()) submit({ text: query });
        }}
      >
        <p className={styles.frozen} role="status">
          <span>{head}</span>
          {cur.frozen ? (
            <span className={styles.countdown} aria-label={`${Math.ceil(answerLeft / 1000)} seconds left`}>
              {Math.ceil(answerLeft / 1000)}
            </span>
          ) : locked ? (
            <span className={styles.countdown} aria-label={`${unlockLeftSeconds} seconds until the buzzer unlocks`}>
              {unlockLeftSeconds}
            </span>
          ) : null}
        </p>
        <div className={styles.field}>
          <input
            ref={inputRef}
            className={styles.input}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onFocus={tap}
            onClick={tap}
            placeholder="Type the player's name"
            disabled={locked}
            autoComplete="off"
            autoCapitalize="words"
            spellCheck={false}
            aria-label="Tap to answer, then type the player's name"
            enterKeyHint="go"
            {...touchInputProps(touch)}
          />
          <button type="submit" className={styles.go} disabled={busy || !cur.frozen || !query.trim()}>
            Answer
          </button>
        </div>
        {cur.frozen && suggestions.length ? (
          <ul className={styles.picks}>
            {suggestions.map(([id, name, , context]) => (
              <li key={id}>
                <button type="button" className={styles.pick} onClick={() => submit({ personId: id })} disabled={busy}>
                  <span>{name}</span>
                  <span className={styles.pickCtx}>{context}</span>
                </button>
              </li>
            ))}
          </ul>
        ) : null}
        {touch && cur.frozen ? (
          <GameKeyboard
            onKey={(k) => setQuery((q) => applyKey(q, k))}
            onEnter={() => { if (query.trim()) submit({ text: query }); }}
            enterLabel="Answer"
            canEnter={!busy && !!query.trim()}
          />
        ) : null}
      </form>

      <p className={styles.sr} aria-live="polite">
        Clue {unlocked} showing. {value} points on offer.
      </p>
    </div>
  );
}
