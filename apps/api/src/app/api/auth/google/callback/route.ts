import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import { exchangeCode } from "@/lib/google";
import { getApiBaseUrl } from "@/lib/base-url";
import { encodeSession, sessionCookieOptions } from "@/lib/session";

export async function GET(req: NextRequest) {
  const code = req.nextUrl.searchParams.get("code");
  const stateRaw = req.nextUrl.searchParams.get("state");
  let returnTo = "";
  if (stateRaw) {
    try {
      const state = JSON.parse(
        Buffer.from(stateRaw, "base64url").toString("utf8"),
      ) as { returnTo?: string };
      returnTo = state.returnTo ?? "";
    } catch {
      /* ignore */
    }
  }

  if (!code) {
    return NextResponse.json({ error: "missing code" }, { status: 400 });
  }

  const secret = process.env.SESSION_SECRET;
  if (!secret) {
    return NextResponse.json({ error: "SESSION_SECRET not set" }, { status: 500 });
  }

  try {
    const session = await exchangeCode(code);
    const token = encodeSession(session, secret);
    const jar = await cookies();
    jar.set(sessionCookieOptions(token));

    const redirect = returnTo || `${getApiBaseUrl()}/auth/success`;
    return NextResponse.redirect(redirect);
  } catch (e) {
    const message = e instanceof Error ? e.message : "OAuth failed";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
