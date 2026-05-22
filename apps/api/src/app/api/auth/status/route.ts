import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/session";
import { corsHeaders } from "@/lib/cors";

export async function GET(req: NextRequest) {
  const session = await getSession();
  return NextResponse.json(
    {
      authenticated: Boolean(session?.accessToken),
      email: session?.email ?? null,
    },
    { headers: corsHeaders(req.headers.get("origin")) },
  );
}
