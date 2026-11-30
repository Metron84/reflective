/** Sign in with the TRF account, then land on the network's join step. */
export const NETWORK_JOIN_HREF = `/signin?next=${encodeURIComponent("/network/join")}`;

export function signInHref(next) {
  return `/signin?next=${encodeURIComponent(next || "/network/join")}`;
}
