"use client";

import Reveal from "./Reveal";
import styles from "./OpeningScreen.module.css";

/** @param {{ onStart: () => void }} props */
export default function OpeningScreen({ onStart }) {
  return (
    <section className={styles.screen}>
      <div className={styles.stack}>
        <Reveal delay={0}>
          <div className={styles.coin} aria-hidden="true">
            <div className={styles.coinFace}>
              <span className={styles.coinShield}>
                <span className={styles.coinFc}>FC</span>
              </span>
            </div>
            <div className={`${styles.coinFace} ${styles.coinBack}`}>
              <span className={styles.coinShield}>
                <span className={styles.coinFc}>?</span>
              </span>
            </div>
          </div>
        </Reveal>
        <Reveal delay={120} className={styles.copy}>
          <h1 className={styles.mark}>
            The Crest
          </h1>
          <p className={styles.line}>
            Find the club that sounds like your heart, thinks like your mind and
            feels like your soul.
          </p>
          <button type="button" className={styles.start} onClick={onStart}>
            Begin
          </button>
        </Reveal>
      </div>
    </section>
  );
}
