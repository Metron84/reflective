import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { verifyPayload } from "@/lib/signing";

export const dynamic = "force-dynamic";

const WEEK_MS = 7 * 24 * 60 * 60 * 1000;

/**
 * After a guest signs in, their answers become real. Only answers the peek
 * route signed are accepted, and the database scores them (network_answer),
 * once per account, exactly as if they had been signed in all along.
 */
export async function POST(request) {
  const supabase = await createClient();
  if (!supabase) return NextResponse.json({ error: "unavailable" }, { status: 503 });
  const { data: auth } = await supabase.auth.getUser();
  if (!auth?.user) return NextResponse.json({ error: "not_signed_in" }, { status: 401 });

  let body;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "bad_request" }, { status: 400 });
  }
  const tokens = Array.isArray(body?.tokens) ? body.tokens.slice(0, 40) : [];
  const now = Date.now();
  let points = 0;
  let claimed = 0;
  let last = null;
  const films = new Set();
  for (const token of tokens) {
    const data = verifyPayload(typeof token === "string" ? token : "");
    if (!data?.q || !Number.isInteger(data.c) || !data.t || now - data.t > WEEK_MS) continue;
    const { data: result, error } = await supabase.rpc("network_answer", { p_question: data.q, p_choice: data.c });
    if (error || !result || result.already) continue;
    claimed += 1;
    points += Number(result.points) || 0;
    last = result;
    if (data.f) films.add(data.f);
  }
  return NextResponse.json({
    claimed,
    points,
    films: [...films],
    balance: last?.balance,
    lifetime: last?.lifetime,
    tier: last?.tier,
  });
}
