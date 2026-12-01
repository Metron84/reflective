import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { getNetworkCatalogue } from "@/lib/network/catalogue";
import { NETWORK_QUESTIONS } from "@/lib/network/questions";
import { MEMBERSHIP, POINTS, TIERS, formatPoints } from "@/lib/network/points";
import { SHOP_ITEMS } from "@/lib/network/shop";
import b from "@/components/network/briefing.module.css";
import s from "@/components/network/network.module.css";

export const metadata = { title: "Partner briefing", robots: { index: false, follow: false } };

const MUX_STORAGE_PER_MIN = 0.0024;
const MUX_FREE_MINUTES = 100000;
const MUX_DELIVERY_PER_MIN = 0.0008;

export default function BriefingPage() {
  const cat = getNetworkCatalogue();
  const filmsWithGame = Object.keys(NETWORK_QUESTIONS).length;
  const questionCount = Object.values(NETWORK_QUESTIONS).reduce((n, list) => n + list.length, 0);
  const archiveMinutes = Math.round(cat.films.reduce((n, f) => n + (f.seconds || 0), 0) / 60);
  const storageMonthly = (archiveMinutes * MUX_STORAGE_PER_MIN).toFixed(2);
  const example = cat.playable.find((f) => NETWORK_QUESTIONS[f.slug]?.some((q) => q.kind === "sponsored")) ?? cat.playable[0];
  const perFilmMax = POINTS.knowledge + POINTS.reaction + POINTS.prediction + POINTS.sponsored + POINTS.watchMinute * 10;
  const giftCard = SHOP_ITEMS.find((i) => i.id === "gift-card-50");
  const filmsPerGiftCard = Math.ceil(giftCard.cost / perFilmMax);
  const intro = MEMBERSHIP.introPrice * 100;
  const full = MEMBERSHIP.price * 100;

  const streams = [
    { n: "01", title: "Membership", line: `AED ${MEMBERSHIP.introPrice} a month for the first ${MEMBERSHIP.introMonths} months, then AED ${MEMBERSHIP.price}. No sponsor messages, the full archive, partner discounts.`, math: `100 members = AED ${formatPoints(intro)} a month, then AED ${formatPoints(full)}.`, href: "/network/store#membership", cta: "See membership" },
    { n: "02", title: "Show sponsors", line: "Every show carries a sponsor, and every film opens with a 5-second message for free viewers.", math: "Sold per show or per season, the same way as the sponsorship rates we already have.", href: `/network/watch/${example.slug}`, cta: "See the pre-roll" },
    { n: "03", title: "Sponsored questions", line: "A brand owns a question inside a film. It pays double points, so fans chase it.", math: "Every answer is counted: the brand sees exactly how many fans engaged.", href: `/network/watch/${example.slug}`, cta: "See a sponsored question" },
    { n: "04", title: "Prize partners", line: "Brands put their products in the Store as prizes. Fans earn them with points, and the brand gets placement in front of football fans.", math: "Partner-funded prizes keep the Store free for TRF to run.", href: "/network/store", cta: "See the Store" },
    { n: "05", title: "Live nights", line: "Fans register tables for TRF nights at partner venues. Venues pay for the crowd, and the night is filmed for the network.", math: "Venue fees and sponsor slots on each night.", href: "/network/live", cta: "See Live" },
    { n: "06", title: "The audience data", line: "Signed-in fans, their clubs, what they watched, for how long, and what they answered.", math: "This is what turns TRF from a content creator into a media company sponsors pay.", href: "/network/cards", cta: "See the Fan Card" },
  ];

  return (
    <div className={`${s.wrap} ${b.page}`}>
      <header className={b.hero}>
        <div className={s.eyebrow}>Partner briefing</div>
        <h1 className={`${s.display} ${b.title}`}>The TRF Network</h1>
        <p className={b.promise}>
          In five minutes: what it is, where the money comes from, how the game works, what it costs, and the three decisions we need from you.
        </p>
        <div className={b.slogan}>Social media brings fans in. This is where they stay.</div>
      </header>

      <section className={b.section}>
        <h2 className={b.h2}>
          <span>1</span> What it is
        </h2>
        <div className={b.grid2}>
          <div className={`${s.glass} ${b.card}`}>
            <b>The product</b>
            <p>TRF&apos;s own streaming network for the gap between matches. Fans watch our films, answer questions as they play, earn points, and spend them.</p>
          </div>
          <div className={`${s.glass} ${b.card}`}>
            <b>Why it matters</b>
            <p>On Instagram and YouTube, TRF looks like a content creator. Our own network makes TRF a media company: we own the audience, the data and the sponsor inventory.</p>
          </div>
        </div>
        <div className={b.stats}>
          <div>
            <b>{cat.films.length}</b>
            <span>films and reels</span>
          </div>
          <div>
            <b>{formatPoints(archiveMinutes)}</b>
            <span>minutes of footage</span>
          </div>
          <div>
            <b>{filmsWithGame}</b>
            <span>films with questions</span>
          </div>
          <div>
            <b>{questionCount}</b>
            <span>questions live</span>
          </div>
        </div>
      </section>

      <section className={b.section}>
        <h2 className={b.h2}>
          <span>2</span> Where the money comes from
        </h2>
        <div className={b.streams}>
          {streams.map((st) => (
            <article key={st.n} className={b.stream}>
              <div className={b.streamN}>{st.n}</div>
              <h3>{st.title}</h3>
              <p>{st.line}</p>
              <p className={b.math}>{st.math}</p>
              <Link href={st.href} className={b.see}>
                {st.cta} <ArrowRight aria-hidden />
              </Link>
            </article>
          ))}
        </div>
      </section>

      <section className={b.section}>
        <h2 className={b.h2}>
          <span>3</span> How the questions work
        </h2>
        <ol className={b.steps}>
          <li>
            <b>Written after the edit.</b>{" "}Every new film gets up to four questions, one of each type. Facts come only from the film itself, never from guesswork.
          </li>
          <li>
            <b>Stored on our server.</b>{" "}Questions and right answers live in TRF&apos;s database. The fan&apos;s phone never sees the answers, and the server does all the scoring.
          </li>
          <li>
            <b>Timed to the film.</b>{" "}They appear at set points in the film. Each stays up for 25 seconds and the film never pauses.
          </li>
          <li>
            <b>Scored once.</b>{" "}Each question pays once per account. Rewatching shows &quot;Already scored&quot;, so points can&apos;t be farmed.
          </li>
          <li>
            <b>Shipped with every upload.</b>{" "}When a film goes up, its questions go live with it, so the game grows with the archive.
          </li>
        </ol>

        <div className={`${s.glass} ${b.timeline}`}>
          <div className={b.tlHead}>
            <b>Inside one film</b>
            <span>Where the questions sit</span>
          </div>
          <div className={b.track}>
            {[
              { at: 12, label: "Prediction locks", kind: "p" },
              { at: 30, label: "Knowledge", kind: "k" },
              { at: 55, label: "Fan reaction", kind: "r" },
              { at: 78, label: "Sponsored", kind: "s" },
              { at: 92, label: "Prediction reveal", kind: "v" },
            ].map((m) => (
              <div key={m.at} className={`${b.mark} ${b[`m_${m.kind}`]}`} style={{ left: `${m.at}%` }}>
                <i />
                <span>{m.label}</span>
              </div>
            ))}
          </div>
          <div className={b.tlFoot}>
            <span>Start</span>
            <span>Full time</span>
          </div>
        </div>

        <div className={b.table}>
          {[
            ["Knowledge", "One right answer", `+${POINTS.knowledge}`],
            ["Fan reaction", "No wrong answers; shows how other fans voted", `+${POINTS.reaction}`],
            ["Prediction", "Locked before the moment, revealed later", `+${POINTS.prediction}`],
            ["Sponsored", "Owned by a brand, double points", `+${POINTS.sponsored}`],
            ["Watching", "Every full minute actually watched, counted once", `+${POINTS.watchMinute}/min`],
          ].map(([k, d, p]) => (
            <div key={k} className={b.row}>
              <b>{k}</b>
              <span>{d}</span>
              <em>{p}</em>
            </div>
          ))}
        </div>
      </section>

      <section className={b.section}>
        <h2 className={b.h2}>
          <span>4</span> The points maths
        </h2>
        <div className={b.grid2}>
          <div className={`${s.glass} ${b.card}`}>
            <b>What a fan can earn</b>
            <p>
              A fan who gets every question right in a 10-minute film earns about {perFilmMax} points. The {giftCard.name.toLowerCase()} costs {formatPoints(giftCard.cost)}, so it takes about {filmsPerGiftCard} films.
            </p>
          </div>
          <div className={`${s.glass} ${b.card} ${b.warn}`}>
            <b>The honest catch</b>
            <p>
              If TRF paid for every prize, that would be expensive. So the plan is that prize partners fund the Store, or we raise the prices. That&apos;s decision 2 below.
            </p>
          </div>
        </div>
        <div className={b.tiers}>
          {TIERS.map((t) => (
            <div key={t.name}>
              <b>{t.name}</b>
              <span>{t.from ? `${formatPoints(t.from)} pts` : "Start"}</span>
            </div>
          ))}
        </div>
      </section>

      <section className={b.section}>
        <h2 className={b.h2}>
          <span>5</span> Hosting the films ourselves
        </h2>
        <div className={b.compare}>
          <div className={b.today}>
            <b>Today: YouTube player</b>
            <ul>
              <li>YouTube&apos;s logo and links show on every film.</li>
              <li>YouTube&apos;s rules don&apos;t allow prizes for watching its embedded videos.</li>
              <li>YouTube keeps the viewing data.</li>
            </ul>
          </div>
          <div className={b.next}>
            <b>Next: TRF&apos;s own player (Mux)</b>
            <ul>
              <li>Only TRF branding on screen.</li>
              <li>Points and prizes run on our own player, within the rules.</li>
              <li>We own every viewing minute and answer.</li>
              <li>The player is already built into the network and ready for the files.</li>
              <li>Every Instagram post imports on its own and plays here, with no Instagram branding.</li>
            </ul>
          </div>
        </div>
        <div className={b.costs}>
          <div>
            <b>${storageMonthly}</b>
            <span>a month to store all {formatPoints(archiveMinutes)} minutes</span>
          </div>
          <div>
            <b>Free</b>
            <span>first {formatPoints(MUX_FREE_MINUTES)} minutes watched each month</span>
          </div>
          <div>
            <b>${MUX_DELIVERY_PER_MIN}</b>
            <span>per minute watched after that ($80 per extra 100,000)</span>
          </div>
        </div>
        <p className={b.note}>Mux&apos;s published prices. In this private preview, points stay on so you can try the game. Before public launch, they switch off on any film still on YouTube.</p>
      </section>

      <section className={b.section}>
        <h2 className={b.h2}>
          <span>6</span> What happens next
        </h2>
        <ol className={b.road}>
          <li>Move the play-along films to TRF&apos;s own player.</li>
          <li>Connect payments so membership goes live.</li>
          <li>Sign the first sponsor for questions and the pre-roll.</li>
          <li>Public launch on watch.thereflectivefootball.com.</li>
        </ol>
      </section>

      <section className={`${b.section} ${b.decide}`}>
        <h2 className={b.h2}>
          <span>7</span> Three decisions we need from you
        </h2>
        <ol className={b.asks}>
          <li>
            <b>One brand each</b> for the first sponsored question and pre-roll. A name and a contact is enough.
          </li>
          <li>
            <b>How prizes are funded:</b> by prize partners, or by TRF at higher point prices.
          </li>
          <li>
            <b>Approve the setup:</b> Mux for the films (about $2 to $3 a month to start) and Stripe for membership.
          </li>
        </ol>
        <div className={s.heroBtns}>
          <Link href="/network" className={`${s.btn} ${s.btnRed}`}>
            Try the network
          </Link>
          <Link href={`/network/watch/${example.slug}`} className={`${s.btn} ${s.btnGhost}`}>
            Play a film with questions
          </Link>
        </div>
      </section>
    </div>
  );
}
