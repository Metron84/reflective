import { NextResponse } from "next/server";
import { checkGuestAnswer } from "@/lib/network/questions";
import { signPayload, verifyPayload } from "@/lib/signing";

export const dynamic = "force-dynamic";

const COOKIE = "trf_net_guest";
const WEEK = 7 * 24 * 60 * 60;

/**
 * Guests play too: check one answer and say what it would score.
 * Nothing is stored in the database. The first answer to each question sticks
 * (a signed cookie), and the guest gets a signed token the claim route turns
 * into real points once they sign in. The browser never awards points.
 */
export async function POST(request) {
  let body;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "bad_request" }, { status: 400 });
  }
  const film = typeof body?.film === "string" ? body.film.slice(0, 200) : "";
  const question = typeof body?.question === "string" ? body.question.slice(0, 100) : "";
  let choice = Number(body?.choice);

  const saved = verifyPayload(request.cookies.get(COOKIE)?.value ?? "") ?? {};
  const map = saved && typeof saved === "object" && !Array.isArray(saved) ? { ...saved } : {};
  const first = Number.isInteger(map[question]) ? map[question] : null;
  if (first != null) choice = first;

  const result = checkGuestAnswer(film, question, choice);
  if (!result) return NextResponse.json({ error: "unknown_question" }, { status: 400 });

  map[question] = choice;
  const keys = Object.keys(map);
  if (keys.length > 80) for (const k of keys.slice(0, keys.length - 80)) delete map[k];

  const token = signPayload({ f: film, q: question, c: choice, t: Date.now() });
  const res = NextResponse.json({ ...result, choice, already: first != null, token });
  res.cookies.set(COOKIE, signPayload(map), { httpOnly: true, sameSite: "lax", secure: true, path: "/", maxAge: WEEK });
  return res;
}
