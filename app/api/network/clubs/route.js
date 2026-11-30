import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

/** Save the clubs the network is built around. Same profile field the rest of the site uses. */
export async function POST(request) {
  const supabase = await createClient();
  if (!supabase) return NextResponse.json({ message: "Not configured." }, { status: 503 });
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ message: "Sign in required." }, { status: 401 });

  let body;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ message: "Invalid request." }, { status: 400 });
  }
  const clubs = Array.isArray(body?.clubs)
    ? [...new Set(body.clubs.filter((c) => typeof c === "string").map((c) => c.trim()).filter((c) => c && c.length <= 60))].slice(0, 12)
    : null;
  if (!clubs) return NextResponse.json({ message: "Pick at least one club." }, { status: 400 });

  const { error } = await supabase.from("profiles").update({ clubs }).eq("id", user.id);
  if (error) return NextResponse.json({ message: "Could not save." }, { status: 500 });
  return NextResponse.json({ ok: true, clubs });
}
