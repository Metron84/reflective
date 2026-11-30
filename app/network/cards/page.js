import FanCard from "@/components/network/FanCard";
import { getAuthContext } from "@/lib/auth/session";

export const metadata = { title: "Your Fan Card" };

export default async function CardsPage() {
  const { profile } = await getAuthContext();
  return <FanCard name={profile?.preferred_name ?? ""} club={profile?.clubs?.[0] ?? ""} memberNumber={profile?.member_number ?? null} />;
}
