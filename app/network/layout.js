import { notFound } from "next/navigation";
import NetworkShell from "@/components/network/NetworkShell";
import { getAuthContext } from "@/lib/auth/session";
import { NETWORK_ENABLED, NETWORK_INDEXABLE } from "@/lib/config";
import { NETWORK_JOIN_HREF } from "@/lib/network/links";

export const metadata = {
  title: { default: "TRF Network", template: "%s | TRF Network" },
  description: "The fan network between matches. Watch, answer, earn and spend.",
  robots: NETWORK_INDEXABLE ? undefined : { index: false, follow: false },
};

export default async function NetworkLayout({ children }) {
  if (!NETWORK_ENABLED) notFound();
  const { isSignedIn } = await getAuthContext();
  return (
    <NetworkShell signedIn={isSignedIn} joinHref={isSignedIn ? "/network/join" : NETWORK_JOIN_HREF}>
      {children}
    </NetworkShell>
  );
}
