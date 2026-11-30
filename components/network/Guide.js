"use client";

import { useState } from "react";
import { X } from "lucide-react";
import { POINTS } from "@/lib/network/points";
import g from "@/components/network/guide.module.css";
import s from "@/components/network/network.module.css";

export const GUIDE_STEPS = [
  { word: "Watch", line: "Films, shows, reels and debates. Every full minute you watch earns points." },
  { word: "Answer", line: `Questions pop up while you watch. Knowledge pays ${POINTS.knowledge}, fan reactions ${POINTS.reaction}, predictions ${POINTS.prediction}, sponsored questions ${POINTS.sponsored}.` },
  { word: "Earn", line: "Every question scores once. Watch it again and it won't pay twice, so your points mean something." },
  { word: "Spend", line: "Gift cards, fan cards and signed jerseys in the Store. Climb from Supporter to Legend." },
];

/** The guide: four steps, one tap away on every screen. */
export default function Guide({ onClose, onDone, finishLabel = "Start watching" }) {
  const [step, setStep] = useState(0);
  const last = step === GUIDE_STEPS.length - 1;
  const finish = () => {
    onDone?.();
    onClose?.();
  };
  return (
    <div className={s.overlay} role="dialog" aria-modal="true" aria-label="How the TRF Network works" onClick={onClose}>
      <div className={s.sheet} onClick={(e) => e.stopPropagation()}>
        <div className={s.sheetHead}>
          <div className={s.eyebrow}>Your TRF guide</div>
          <button type="button" className={s.iconBtn} onClick={onClose} aria-label="Close the guide">
            <X aria-hidden />
          </button>
        </div>
        <ol className={g.steps}>
          {GUIDE_STEPS.map((item, i) => (
            <li key={item.word} className={`${g.step} ${i === step ? g.on : ""} ${i < step ? g.done : ""}`}>
              <button type="button" className={g.stepBtn} onClick={() => setStep(i)}>
                <span className={g.num}>{i + 1}</span>
                <span className={g.word}>{item.word}</span>
              </button>
              {i === step ? <p className={g.line}>{item.line}</p> : null}
            </li>
          ))}
        </ol>
        <div className={g.actions}>
          {last ? (
            <button type="button" className={`${s.btn} ${s.btnRed} ${s.btnBlock}`} onClick={finish}>
              {finishLabel}
            </button>
          ) : (
            <button type="button" className={`${s.btn} ${s.btnRed} ${s.btnBlock}`} onClick={() => setStep(step + 1)}>
              Next
            </button>
          )}
        </div>
        <p className={g.hint}>Tap the ? at the top any time to bring the guide back.</p>
      </div>
    </div>
  );
}
