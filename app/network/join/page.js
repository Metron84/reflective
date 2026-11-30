import { redirect } from "next/navigation";
import JoinFlow from "@/components/network/JoinFlow";
import { getAuthContext } from "@/lib/auth/session";
import { getClubOptions } from "@/lib/auth/clubs";
import { getNetworkCatalogue } from "@/lib/network/catalogue";
import { NETWORK_JOIN_HREF } from "@/lib/network/links";

export const metadata = { title: "Join" };

export default async function JoinPage() {
  const { isSignedIn, profile } = await getAuthContext();
  if (!isSignedIn) redirect(NETWORK_JOIN_HREF);
  const filmed = getNetworkCatalogue().clubs.map((c) => c.name);
  const current = Array.isArray(profile?.clubs) ? profile.clubs : [];
  const tiles = [...new Set([...current, ...filmed])];
  return <JoinFlow name={profile?.preferred_name ?? ""} tiles={tiles} initial={current} allClubs={getClubOptions()} />;
}
