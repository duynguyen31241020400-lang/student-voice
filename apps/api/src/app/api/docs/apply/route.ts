import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/session";
import { replaceDocumentRange } from "@/lib/google";
import { corsHeaders } from "@/lib/cors";

export async function POST(req: NextRequest) {
  const origin = req.headers.get("origin");
  const session = await getSession();
  if (!session?.accessToken) {
    return NextResponse.json(
      { error: "Not authenticated" },
      { status: 401, headers: corsHeaders(origin) },
    );
  }

  try {
    const body = await req.json();
    const { documentId, startIndex, endIndex, text } = body;
    if (!documentId || !text || startIndex == null || endIndex == null) {
      return NextResponse.json(
        { error: "documentId, startIndex, endIndex, text required" },
        { status: 400, headers: corsHeaders(origin) },
      );
    }

    await replaceDocumentRange(
      session,
      String(documentId),
      Number(startIndex),
      Number(endIndex),
      String(text),
    );

    return NextResponse.json({ ok: true }, { headers: corsHeaders(origin) });
  } catch (e) {
    const message = e instanceof Error ? e.message : "Apply failed";
    return NextResponse.json(
      { error: message },
      { status: 500, headers: corsHeaders(origin) },
    );
  }
}
