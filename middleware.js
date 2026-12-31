import { NextResponse } from "next/server";
import { createServerClient } from "@supabase/ssr";
import { shouldRefreshSession } from "@/lib/auth/refresh-policy";
import {
  appendExpiredCookies,
  authCookieNamesIn,
  duplicateAuthCookieNames,
} from "@/lib/auth/stale-cookies";
import { ULTIMA_ENABLED } from "@/lib/config";
import { subdomainAction } from "@/lib/subdomains";
import { withAuthCookieDomain } from "@/lib/ultima/host";
import { ultimaPausedAction } from "@/lib/ultima/paused";

const PUBLIC_PATHS = [
  "/signin",
  "/auth/callback",
  "/auth/signout",
  "/privacy",
  "/about",
  "/clockend",
  "/api/clockend",
];

function isPublicPath(pathname) {
  if (PUBLIC_PATHS.some((p) => pathname === p || pathname.startsWith(`${p}/`))) {
    return true;
  }
  if (
    pathname.startsWith("/_next") ||
    pathname.startsWith("/brand") ||
    pathname.startsWith("/deliverables") ||
    pathname.startsWith("/api/dev") ||
    pathname === "/sw.js" ||
    pathname.startsWith("/swe-worker") ||
    pathname === "/offline" ||
    pathname === "/manifest.webmanifest" ||
    pathname === "/manifest.json" ||
    pathname === "/ultima/manifest.webmanifest"
  ) {
    return true;
  }
  return false;
}

function applyAuthCookies(response, cookiesToSet, host) {
  cookiesToSet.forEach(({ name, value, options }) => {
    response.cookies.set(name, value, withAuthCookieDomain(options, host));
  });
  return response;
}

// Built after the session refresh, so request.cookies already holds the new
// tokens. Every response that reaches a page must forward these headers, or
// the page reads the old, expired token.
function forwardedHeaders(request) {
  const requestHeaders = new Headers(request.headers);
  requestHeaders.set("x-pathname", request.nextUrl.pathname);
  return requestHeaders;
}

function nextWithPath(request) {
  return NextResponse.next({ request: { headers: forwardedHeaders(request) } });
}

function rewriteWithPath(request, url) {
  return NextResponse.rewrite(url, { request: { headers: forwardedHeaders(request) } });
}

/** Subdomain routing. Each app host rewrites into its own section, or leaves it. */
function appHostResponse(request, host) {
  const action = subdomainAction(host, request.nextUrl.pathname);
  if (action.type === "redirect") {
    const dest = new URL(action.to);
    dest.search = request.nextUrl.search;
    return NextResponse.redirect(dest, 307);
  }
  if (action.type !== "rewrite") return null;
  const url = request.nextUrl.clone();
  url.pathname = action.to;
  return rewriteWithPath(request, url);
}

/** Runs before any auth or database work, so a paused Ultima costs next to nothing. */
function ultimaPausedResponse(request) {
  if (ULTIMA_ENABLED) return null;
  const action = ultimaPausedAction(request.headers.get("host"), request.nextUrl.pathname);
  if (!action) return null;
  if (action.type === "gone") {
    return NextResponse.json({ error: "Ultima is paused" }, { status: 410 });
  }
  if (action.type === "redirect") return NextResponse.redirect(action.to, 307);
  const url = request.nextUrl.clone();
  url.pathname = action.to;
  return rewriteWithPath(request, url);
}

export async function middleware(request) {
  const paused = ultimaPausedResponse(request);
  if (paused) return paused;

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  const host = request.headers.get("host") ?? "";
  if (!url || !key) {
    return appHostResponse(request, host) ?? nextWithPath(request);
  }

  // Prefetches, the service worker, manifests and static files never touch
  // the Auth server. See lib/auth/refresh-policy.js.
  if (!shouldRefreshSession(request.nextUrl.pathname, request.headers)) {
    return appHostResponse(request, host) ?? nextWithPath(request);
  }

  const cookieBag = [];
  const originalCookies = request.cookies.getAll();
  // auth-js deletes the session when a refresh fails for any reason that is
  // not a network error, including a 429. Watch the /token call so a rate
  // limit or outage leaves the cookies alone instead of signing the user out.
  let refreshFailed = false;
  let refreshRejected = false;
  const rawCookie = request.headers.get("cookie") ?? "";
  const watchedFetch = async (input, init) => {
    const isRefresh = String(input?.url ?? input).includes("/auth/v1/token");
    try {
      const res = await fetch(input, init);
      if (isRefresh && (res.status === 429 || res.status >= 500)) refreshFailed = true;
      if (isRefresh && res.status === 400) refreshRejected = true;
      return res;
    } catch (error) {
      if (isRefresh) refreshFailed = true;
      throw error;
    }
  };
  const supabase = createServerClient(url, key, {
    global: { fetch: watchedFetch },
    cookieOptions: withAuthCookieDomain({}, host),
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value, options }) => {
          request.cookies.set(name, value);
          cookieBag.push({ name, value, options });
        });
      },
    },
  });

  // Verifies the JWT locally and refreshes the session only when the access
  // token is stale. This is the only place a request refreshes. A throw here
  // (for example a refresh token used twice) must not become an HTML error.
  let claimsData = null;
  try {
    const claims = await supabase.auth.getClaims();
    claimsData = claims?.data ?? null;
  } catch {
    claimsData = null;
  }
  if (refreshFailed) {
    // Put the request cookies back exactly as they arrived. The render sees
    // the stale token and reports `unavailable`; the browser keeps its session.
    for (const { name } of request.cookies.getAll()) request.cookies.delete(name);
    for (const { name, value } of originalCookies) request.cookies.set(name, value);
    cookieBag.length = 0;
  }
  // A lone host-only session, from before the shared cookie, is left in place
  // so the parent-domain write can replace it. Two copies of one name means
  // the host-only copy is shadowing the shared one: expire only that copy.
  // A rejected refresh token (400): the session is dead, expire every copy.
  const staleHostOnly = refreshRejected ? [] : duplicateAuthCookieNames(rawCookie);
  const deadSession = refreshRejected ? authCookieNamesIn(rawCookie) : [];
  const finish = (res) => {
    applyAuthCookies(res, cookieBag, host);
    appendExpiredCookies(res, staleHostOnly, host, { scope: "host" });
    appendExpiredCookies(res, deadSession, host, { scope: "both" });
    return res;
  };
  const user = claimsData?.claims?.sub ? { id: claimsData.claims.sub } : null;
  const pathname = request.nextUrl.pathname;

  let response = nextWithPath(request);

  const playApi = pathname === "/api/play" || pathname.startsWith("/api/play/");
  if (
    user &&
    !playApi &&
    !isPublicPath(pathname) &&
    pathname !== "/welcome" &&
    !pathname.startsWith("/api/auth")
  ) {
    const { data: profile } = await supabase
      .from("profiles")
      .select("welcome_completed")
      .eq("id", user.id)
      .maybeSingle();

    if (profile && !profile.welcome_completed) {
      const welcomeUrl = request.nextUrl.clone();
      welcomeUrl.pathname = "/welcome";
      welcomeUrl.searchParams.set("next", `${pathname}${request.nextUrl.search}`);
      response = NextResponse.redirect(welcomeUrl);
      return finish(response);
    }
  }

  response = appHostResponse(request, host) ?? response;

  return finish(response);
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)",
  ],
};
