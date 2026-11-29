import { NextResponse } from "next/server";
import { buildReport } from "@/lib/analysis/report";

export const dynamic = "force-dynamic";

const ALLOWED = ["https://analysis.thereflectivefootball.com"];

export async function GET(request) {
  const key = process.env.SPORTMONKS_API_KEY?.trim();
  const origin = request.headers.get("origin");
  const cors = origin && ALLOWED.includes(origin) ? { "Access-Control-Allow-Origin": origin } : {};
  if (!key) return NextResponse.json({ error: "Report data is not configured." }, { status: 500, headers: cors });
  const q = Object.fromEntries(request.nextUrl.searchParams);
  try {
    const body = await buildReport(key, q);
    return NextResponse.json(body, {
      headers: { ...cors, "Cache-Control": q.debug ? "no-store" : "s-maxage=21600, stale-while-revalidate=86400" },
    });
  } catch (e) {
    return NextResponse.json({ error: String(e?.message || e) }, { status: 502, headers: cors });
  }
}
