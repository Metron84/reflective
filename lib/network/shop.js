import { JERSEY_COST } from "@/lib/network/points";

/**
 * Display copy for shop items. Costs are enforced by network_items in the database.
 * `soon`: shown, not redeemable yet. The signed jersey waits for a real, photographed
 * shirt; its price follows the Ultra tier (panel R16), and network_items must be set
 * to the same cost before it opens.
 */
export const SHOP_ITEMS = [
  { id: "gift-card-50", name: "Gift card, AED 50", cost: 1000, line: "An AED 50 gift card, sent to your email.", art: "gift" },
  { id: "fan-card-pack", name: "Fan card pack", cost: 600, line: "A sealed pack of TRF fan trading cards.", art: "pack" },
  { id: "printed-fan-card", name: "Your own printed fan card", cost: 400, line: "You, on a TRF trading card. Printed in Dubai.", art: "card" },
  { id: "signed-jersey", name: "Signed jersey", cost: JERSEY_COST, line: "The Ultra tier's reward. Shown here once the shirt is in hand.", art: null, soon: true },
];
