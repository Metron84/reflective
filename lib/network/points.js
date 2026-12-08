/** Points and tiers. The database decides points; these are for display only. */

export const POINTS = {
  knowledge: 50,
  reaction: 20,
  prediction: 30,
  sponsored: 100,
  watchMinute: 5,
};

export const TIERS = [
  { name: "Supporter", from: 0, perk: "Gift cards and fan card packs" },
  { name: "Season Ticket", from: 500, perk: "TRF merch and chant tees" },
  { name: "Ultra", from: 2000, perk: "Signed jerseys and relics" },
  { name: "Legend", from: 5000, perk: "A seat at the show and the chance to meet the cast" },
];

export function tierFor(lifetime = 0) {
  let current = TIERS[0];
  for (const tier of TIERS) if (lifetime >= tier.from) current = tier;
  return current;
}

export function nextTier(lifetime = 0) {
  return TIERS.find((tier) => tier.from > lifetime) ?? null;
}


export const MEMBERSHIP = {
  introPrice: 20,
  introMonths: 3,
  price: 40,
  currency: "AED",
};

/**
 * The network's sponsors. Each film carries one, chosen by its slug, so a
 * fan sees the same sponsor every time they watch that film. With an empty
 * list there is no pre-roll and no "presented by" line anywhere.
 * Panel R1: the pre-roll is the sponsor's name only, 3 seconds at most.
 */
export const SPONSORS = [
  { name: "TapiTap", url: "https://tapitap.app" },
  { name: "SlippedIn", url: "https://slip.thereflectivefootball.com" },
];

export function sponsorFor(slug = "") {
  if (!SPONSORS.length) return null;
  let h = 0;
  for (const ch of String(slug)) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return SPONSORS[h % SPONSORS.length];
}

export const KIND_LABEL = {
  knowledge: "Knowledge question",
  reaction: "Fan reaction",
  prediction: "Prediction",
  sponsored: SPONSORS.length ? "Sponsored question" : "Double points",
};

/** The signed jersey is the Ultra tier's reward, so it costs what Ultra takes to reach. */
export const JERSEY_COST = TIERS.find((t) => t.name === "Ultra").from;

export const REASON_LABEL = {
  answer: "Question",
  prediction: "Prediction",
  watch: "Watching",
  redeem: "Redeemed",
  gift_out: "Sent",
  gift_in: "Received",
};

export function formatPoints(n) {
  return Number(n ?? 0).toLocaleString("en-GB");
}
