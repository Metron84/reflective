import Live from "@/components/network/Live";
import { LIVE_EVENTS, LIVE_LINKS } from "@/lib/network/live";
import { getAuthContext } from "@/lib/auth/session";

export const metadata = { title: "Live" };

export default async function LivePage() {
  const { profile } = await getAuthContext();
  return <Live events={LIVE_EVENTS} links={LIVE_LINKS} myClubs={profile?.clubs ?? []} />;
}
