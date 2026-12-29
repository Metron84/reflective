/**
 * TRF Network film posters: one 2:3 one-sheet per film, keyed by YouTube video ID.
 *
 * Files: public/posters/<youtubeId>-480.webp and -960.webp.
 * `line` is the tagline lettered on the poster, repeated as text on the film's page.
 * A film without an entry here keeps its YouTube still, framed to the same shape.
 */
const POSTERS = {
  RyvKEf5OFdk: "One match ago, we were strangers.",
  "8wqgpatCxsA": "You can miss someone you hate.",
  UwLYUJRIYMc: "Every goalkeeper has someone behind him.",
  JXDaFcskkqQ: "Mexico waited 40 years for this night.",
  "1JebGnBDdp4": "Brazil came to dance. Norway came to row.",
  "1TNQs-ERtds": "92 years. Four penalties.",
  X9kwKLe_29k: "You don't need to know the words.",
  lrRfE5PHSZI: "Someone knew before kick-off.",
  Amn_9SKggYE: "What his parents told him at fifteen.",
  dP8_U1RgNNU: "Retired at 27. Now what?",
  Vi1dg8jQxU8: "At 17, cancer. At 22, his own club.",
  XdZwHz9pIE4: "His mum didn't recognise him.",
  Tss1e9O5TuE: "Far from Ibrox. Never away.",
  "6pcK8yhkSpQ": "One goal to rule them all.",
  ViD5W8WsH1w: "Who is football for?",
  Uo4AtZnZHMs: "Some scores are never settled.",
  nGJQebANqj4: "Sixty years waiting. Enter a German.",
  "Iqh1-AKQ6FM": "28 years away. No excuses.",
  bzGZ1gkKOHM: "The kitchen can wait.",
  "3RGs6-Wli9g": "Somebody had to row first.",
  XogzKHXrWCE: "England's record scorer. Still on trial.",
  "7UFWTZ6Qa3k": "They came back anyway.",
  LV84AQf2jo0: "Tactics are for other people.",
  C8wF_IYaz58: "Goalless. Not faithless.",
};

/** { src, srcSet, line } for a film with a poster, otherwise null. */
export function posterFor(youtubeId) {
  if (!youtubeId || !Object.hasOwn(POSTERS, youtubeId)) return null;
  const base = `/posters/${youtubeId}`;
  return {
    src: `${base}-960.webp`,
    srcSet: `${base}-480.webp 480w, ${base}-960.webp 960w`,
    line: POSTERS[youtubeId],
  };
}
