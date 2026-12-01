import JoinFlow from "@/components/network/JoinFlow";
import JoinSignIn from "@/components/network/JoinSignIn";
import { getAuthContext } from "@/lib/auth/session";
import { getClubOptions } from "@/lib/auth/clubs";
import { isGoogleAuthEnabled } from "@/lib/auth/config";
import { getNetworkCatalogue } from "@/lib/network/catalogue";

export const metadata = { title: "Join" };

export default async function JoinPage({ searchParams }) {
  const query = await searchParams;
  const { isSignedIn, profile } = await getAuthContext();
  if (!isSignedIn) {
    const posters = getNetworkCatalogue().longForm.slice(0, 12).map((f) => f.youtubeId);
    return (
      <JoinSignIn
        posters={posters}
        googleEnabled={isGoogleAuthEnabled()}
        initialError={query?.error ? "That link has expired. Send a new one." : null}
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
    />
  );
}
