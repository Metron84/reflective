/**
 * The order of the reels. Uploads arrive in batches from one shoot, so "newest first"
 * shows the same face five times running. This keeps the same person, or the same
 * shoot, well apart. A new upload still goes to the front.
 */

/** The front row, chosen by eye on 30 Dec 2026: sixteen different faces. */
const FRONT = [
  "2eDp_ohBKQI", // Danny Guthrie
  "hX9QzjxsRjE", // England
  "AODOuzXeuaA", // PSG
  "TznnYBr3nhM", // Dubai Hammers
  "wFxvJAUEBiY", // Arsenal
  "Oe6pmZFrLV8", // Norway
  "ZwK9zFzxsT4", // Crystal Palace
  "80NBlqlxikY", // Mexico
  "nDNqzyQC2nE", // Bader Al-Akkad
  "fn5lkwUw54A", // Spain
  "1S4KOD6abjg", // Chelsea
  "hbHALAUgwHk", // Aston Villa
  "3vjFiJTfTX4", // Belgium
  "hhWvL13E0VE", // The Reflections, animated
  "EyPVXDKPl2o", // West Ham
  "Bn03_KrHIv0", // Manchester United
];
const CHOSEN_ON = Date.parse("2026-12-30T06:00:00Z");

/** Who is in a reel, where neither its film nor its clubs say so. */
const WHO = {};
const same = (who, ids) => ids.forEach((id) => (WHO[id] = who));
same("danny", ["2eDp_ohBKQI", "UWiCCRWK6zc", "kh_K0JncPRg", "3neSneH5uwo", "_vM5rlA_Kis"]);
same("bader", ["nDNqzyQC2nE", "CHUkJAu_24M", "8iL9SwAA7Ps", "29YOXUlnBxg", "2o-ivhtaqRo"]);
same("gooner-mid-match", ["9jttsrFBFN0", "wFxvJAUEBiY"]);
same("reflections", ["sxz5lPQ801E", "hhWvL13E0VE", "uwauSqa1Qzs", "_ZShgaFPZOg", "h4dTMLEXzhw"]);

function whoIn(reel) {
  return (
    WHO[reel.youtubeId] ??
    reel.full?.slug ??
    reel.clubs?.[0] ??
    (reel.date ? `shoot-${String(reel.date).slice(0, 10)}` : reel.slug)
  );
}

/** Takes reels in order, skipping anyone seen in the last `gap` until they are due again. */
export function spread(reels, gap = 7) {
  const left = [...reels];
  const out = [];
  const lastSeen = new Map();
  while (left.length) {
    let pick = left.findIndex((r) => !(out.length - (lastSeen.get(whoIn(r)) ?? -Infinity) <= gap));
    if (pick < 0) {
      // Everyone left was seen lately: take whoever was seen longest ago.
      pick = left.reduce((best, r, i) => (lastSeen.get(whoIn(r)) < lastSeen.get(whoIn(left[best])) ? i : best), 0);
    }
    const [reel] = left.splice(pick, 1);
    lastSeen.set(whoIn(reel), out.length);
    out.push(reel);
  }
  return out;
}

/** New uploads, then the chosen front row, then the rest: nobody twice in a row. Expects newest first. */
export function mixReels(reels) {
  const place = new Map(FRONT.map((id, i) => [id, i]));
  const front = reels.filter((r) => place.has(r.youtubeId)).sort((a, b) => place.get(a.youtubeId) - place.get(b.youtubeId));
  const isNew = (r) => !place.has(r.youtubeId) && Date.parse(r.date ?? "") > CHOSEN_ON;
  return spread([...reels.filter(isNew), ...front, ...reels.filter((r) => !place.has(r.youtubeId) && !isNew(r))]);
}
