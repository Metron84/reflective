# TRF Network: build spec (v1, 30 Nov 2026)

Source: TRF_Network_Walkthrough.mp4 (23 Nov 2026) and the streaming network bible (Sep to Nov 2026).
Route: `/network`. App host: `watch.thereflectivefootball.com`. Feature flag: `NETWORK_ENABLED` in `lib/config.js`.

## Why it exists
Social media brings fans in. The network is where they stay, between matches. It makes TRF read as a network, not a creator.

## The thinker panel (from the thinkers database)
Builders shape each screen. Critics attack it. Steve Jobs gives the final verdict on concept and design.

| Thinker | Role | Decision it drove |
|---|---|---|
| Clayton Christensen | Builder | The job is "fill the gap between games", so Home opens on what is new for your club, not on a catalogue. |
| Reed Hastings | Builder | Everything rebuilds around the clubs you pick: "Because you support X" is the first rail. |
| Don Norman | Builder | Every action gives visible feedback: points float up, the chip pulses, answered markers turn gold. The guide is one tap away on every screen. |
| Mihaly Csikszentmihalyi | Builder | Questions never pause the film and never crowd it: at most four per film, spaced out, auto-dismissed after 25 seconds. |
| Richard Thaler | Builder | Free is the default. Anyone can watch. Joining is one tap and only asked for when you try to score. |
| Seth Godin | Builder | Share a moment to your supporters club group with the exact timestamp. |
| Daniel Kahneman | Critic | Peak-end rule: every film ends on an end card with points earned, the prediction reveal and the next film. |
| W. Edwards Deming | Critic | Points are computed only in the database. The browser can never award points. Each question scores once per account, ever. |
| Jeff Bezos | Critic | No fake inventory: shop redemptions are requests TRF fulfils by email; membership payment opens only when Stripe is connected. |
| Steve Jobs | Final verdict | One accent colour, one hero, five tabs, no clutter. Navy because footage leads. Cut anything that is not the journey. |

## Points (server-side)
- Knowledge: 50 if right. Fan reaction: 20, no wrong answers, shows how other fans answered. Prediction: locked before the moment, +30 at the reveal if right. Sponsored: 100 if right (double points), sponsor named on the card.
- Watching: 5 points per full minute actually watched, each minute of each film counted once.
- Tiers on lifetime points: Supporter 0, Season Ticket 500, Ultra 2,000, Legend 5,000.

## Screens
1. Landing (signed out): "The final whistle goes. But the football doesn't stop."
2. Join: sign in (existing TRF account), pick your clubs.
3. Guide: Watch, Answer, Earn, Spend.
4. Home: hero, Because you support, shows, reels, latest, podcasts.
5. Reels: vertical feed, "Watch the full episode".
6. Pre-roll: 5 seconds for non-members, "Presented by" the season sponsor (house card until sold).
7. Player: the game within the game.
8. Rewatch: "Already scored".
9. Share the moment.
10. Store: points shop.
11. Cards: your Fan Card, tier ladder, history.
12. Live: register for the next event.
13. Membership: Free vs Member (AED 20 a month for 3 months, then AED 40).
14. Close line: "Social media brings you in. This is where you stay."

## Open items for Melo
- Stripe keys to switch membership from "reserve your rate" to live payment.
- Season sponsor name for the pre-roll and sponsored questions.
- Questions exist for the curated films in `lib/network/questions.js`; other films play without questions.
