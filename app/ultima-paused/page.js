import HubPage from "@/components/hub/HubPage";
import { GUESSER_STRAPLINE } from "@/lib/config";
import { getGames } from "@/lib/games";

export const metadata = {
  title: "Ultima is paused",
  description: "Ultima is paused for now. Play the other games from The Reflective Football.",
  robots: { index: false, follow: true },
};

// King of the Burgers lives on /competitions only.
const HIDDEN = new Set(["ultima", "king-of-the-burgers"]);

/** Served for every /ultima address while ULTIMA_ENABLED is false. See middleware.js. */
export default function UltimaPausedPage() {
  const cards = getGames()
    .filter((game) => game.status === "live" && !HIDDEN.has(game.slug))
    .map((game) => ({
      ...game,
      strapline: game.slug === "the-guesser" ? GUESSER_STRAPLINE : null,
    }));

  return (
    <HubPage
      crumb="Ultima"
      eyebrow="Ultima"
      title="Ultima is paused"
      context="The league is closed for now. Pick another game below."
      cards={cards}
      next={{ href: "/films", eyebrow: "Films", title: "Watch the films" }}
    />
  );
}
