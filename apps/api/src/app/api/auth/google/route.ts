import { NextRequest, NextResponse } from "next/server";
import { getAuthUrl } from "@/lib/google";

export async function GET(req: NextRequest) {
  const returnTo = req.nextUrl.searchParams.get("return") ?? "";
  const state = Buffer.from(JSON.stringify({ returnTo })).toString("base64url");
  try {
    const url = getAuthUrl(state);
    return NextResponse.redirect(url);
  } catch (e) {
    const message = e instanceof Error ? e.message : "OAuth not configured";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
