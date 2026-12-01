import { NextResponse } from "next/server";
import { getLibrary } from "@/lib/network/library";
import { youtubeStatus } from "@/lib/network/youtube-live";

export const dynamic = "force-dynamic";

/** Health check for the live YouTube feed. Reports status only, never the key. */
export async function GET() {
  const lib = await getLibrary();
  return NextResponse.json({ ...youtubeStatus, inLibrary: lib.freshCount ?? 0 });
}
