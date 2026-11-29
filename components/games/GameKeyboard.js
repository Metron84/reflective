"use client";

import { useSyncExternalStore } from "react";
import styles from "./GameKeyboard.module.css";

// House rule: every TRF game types answers on its own keyboard on phones and
// tablets. The system keyboard (and the iPhone bar above it) covers the board
// and makes the page jump, so on touch screens the answer field is read-only
// and these keys fill it instead. Desktop keeps the normal text field.

const ROWS = ["QWERTYUIOP", "ASDFGHJKL", "ZXCVBNM"];

const query = "(pointer: coarse)";
function subscribe(cb) {
  if (typeof window === "undefined" || !window.matchMedia) return () => {};
  const m = window.matchMedia(query);
  m.addEventListener?.("change", cb);
  return () => m.removeEventListener?.("change", cb);
}
/** True on touch-first devices (phones, tablets). False during server render. */
export function useTouchKeyboard() {
  return useSyncExternalStore(
    subscribe,
    () => !!window.matchMedia?.(query).matches,
    () => false,
  );
}

/** Props to put on the answer <input> so the system keyboard never opens on touch. */
export function touchInputProps(touch) {
  return touch ? { readOnly: true, inputMode: "none", "data-game-keyboard": "" } : {};
}

/** Apply one key press to a value. */
export function applyKey(value, key, max = 60) {
  if (key === "del") return value.slice(0, -1);
  const next = value + key;
  const cased = next.replace(/(^|[\s'-])([a-z])/g, (m, a, b) => a + b.toUpperCase());
  return cased.slice(0, max);
}

export default function GameKeyboard({ onKey, onEnter, enterLabel = "Go", canEnter = true, disabled = false }) {
  const press = (e, k) => {
    e.preventDefault();
    if (!disabled) onKey(k);
  };
  return (
    <div className={`${styles.keys} ${disabled ? styles.off : ""}`} role="group" aria-label="Keyboard">
      {ROWS.map((row, i) => (
        <div key={row} className={styles.row}>
          {[...row].map((k) => (
            <button key={k} type="button" className={styles.key} onPointerDown={(e) => press(e, k.toLowerCase())} aria-label={k}>
              {k}
            </button>
          ))}
          {i === 2 ? (
            <button type="button" className={`${styles.key} ${styles.wide}`} onPointerDown={(e) => press(e, "del")} aria-label="Delete">
              ⌫
            </button>
          ) : null}
        </div>
      ))}
      <div className={styles.row}>
        <button type="button" className={styles.key} onPointerDown={(e) => press(e, "'")} aria-label="Apostrophe">{"'"}</button>
        <button type="button" className={styles.key} onPointerDown={(e) => press(e, "-")} aria-label="Hyphen">-</button>
        <button type="button" className={`${styles.key} ${styles.space}`} onPointerDown={(e) => press(e, " ")}>space</button>
        <button
          type="button"
          className={`${styles.key} ${styles.enter}`}
          disabled={disabled || !canEnter}
          onPointerDown={(e) => {
            e.preventDefault();
            if (!disabled && canEnter) onEnter?.();
          }}
        >
          {enterLabel}
        </button>
      </div>
    </div>
  );
}
