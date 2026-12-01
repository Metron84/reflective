import { NextResponse } from "next/server";
import { revalidateTag } from "next/cache";
import { refreshInstagramToken } from "@/lib/network/instagram";

export const dynamic = "force-dynamic";

function isAuthorized(request) {
  const secret = process.env.CRON_SECRET;
  if (!secret) return false;
  return request.headers.get("authorization") === `Bearer ${secret}`;
}

/** Weekly: extend the Instagram token's 60 days and pull fresh media URLs. */
export async function GET(request) {
  if (!isAuthorized(request)) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const result = await refreshInstagramToken();
  revalidateTag("instagram", "max");
  return NextResponse.json(result, { status: result.ok ? 200 : 502 });
}
