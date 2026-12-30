import { redirect } from "next/navigation";
import JoinFlow from "@/components/network/JoinFlow";
import { safeNextPath } from "@/lib/auth/safe-next";
import JoinSignIn from "@/components/network/JoinSignIn";
import { getAuthContext } from "@/lib/auth/session";
import { getClubOptions } from "@/lib/auth/clubs";
import { isGoogleAuthEnabled } from "@/lib/auth/config";
import { artFor } from "@/lib/network/art";
import { getNetworkCatalogue } from "@/lib/network/catalogue";

export const metadata = { title: "Join" };

export default async function JoinPage({ searchParams }) {
  const query = await searchParams;
  const { isSignedIn, profile } = await getAuthContext();
  // Where to go after joining: the film a guest was watching when they chose to keep their points.
  const then = typeof query?.then === "string" && query.then.startsWith("/network") ? safeNextPath(query.then, null) : null;
  if (isSignedIn && then && profile?.welcome_completed) redirect(then);
  if (!isSignedIn) {
    const posters = getNetworkCatalogue().longForm.map((f) => f.youtubeId).filter((id) => artFor(id)).slice(0, 24);
    return (
      <JoinSignIn
        posters={posters}
        googleEnabled={isGoogleAuthEnabled()}
        initialError={query?.error ? "That link has expired. Send a new one." : null}
        then={then}
      />
    );
  }
  const filmed = getNetworkCatalogue().clubs.map((c) => c.name);
  const current = Array.isArray(profile?.clubs) ? profile.clubs : [];
  const tiles = [...new Set([...current, ...filmed])];
  return (
    <JoinFlow
      firstTime={!profile?.welcome_completed}
      name={profile?.welcome_completed ? profile?.preferred_name ?? "" : ""}
      consent={Boolean(profile?.marketing_consent)}
      tiles={tiles}
      initial={current}
      allClubs={getClubOptions()}
      then={then}
    />
  );
}
