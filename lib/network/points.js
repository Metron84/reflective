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

export const KIND_LABEL = {
  knowledge: "Knowledge question",
  reaction: "Fan reaction",
  prediction: "Prediction",
  sponsored: "Sponsored question",
};

export const MEMBERSHIP = {
  introPrice: 20,
  introMonths: 3,
  price: 40,
  currency: "AED",
};

/** Season sponsor. null until a sponsor signs: the house card runs instead. */
export const SEASON_SPONSOR = null;
export const SPONSOR_LABEL = SEASON_SPONSOR ?? "The Reflective Football";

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
