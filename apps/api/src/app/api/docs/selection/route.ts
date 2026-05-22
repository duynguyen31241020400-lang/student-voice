import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/session";
import { getDocumentText } from "@/lib/google";
import { corsHeaders } from "@/lib/cors";

export async function POST(req: NextRequest) {
  const origin = req.headers.get("origin");
  const session = await getSession();
  if (!session?.accessToken) {
    return NextResponse.json(
      { error: "Not authenticated. Open /api/auth/google first." },
      { status: 401, headers: corsHeaders(origin) },
    );
  }

  try {
    const body = await req.json();
    const documentId = String(body.documentId ?? "").trim();
    if (!documentId) {
      return NextResponse.json(
        { error: "documentId required" },
        { status: 400, headers: corsHeaders(origin) },
      );
    }

    const selection = body.selection as
      | { startIndex: number; endIndex: number }
      | undefined;

    const range = await getDocumentText(session, documentId, selection);
    return NextResponse.json(range, { headers: corsHeaders(origin) });
  } catch (e) {
    const message = e instanceof Error ? e.message : "Docs API error";
    return NextResponse.json(
      { error: message },
      { status: 500, headers: corsHeaders(origin) },
    );
  }
}
