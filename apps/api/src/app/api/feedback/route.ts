import { NextRequest, NextResponse } from "next/server";
import {
  addFeedback,
  getFeedbackStats,
  suggestNoiseAdjustment,
} from "@/lib/feedback-store";
import { corsHeaders } from "@/lib/cors";

export async function OPTIONS(req: NextRequest) {
  return new NextResponse(null, {
    status: 204,
    headers: corsHeaders(req.headers.get("origin")),
  });
}

export async function GET(req: NextRequest) {
  const field = req.nextUrl.searchParams.get("field") ?? undefined;
  const stats = getFeedbackStats();
  const suggestedNoise = field ? suggestNoiseAdjustment(field) : null;
  return NextResponse.json(
    { stats, suggestedNoise },
    { headers: corsHeaders(req.headers.get("origin")) },
  );
}

export async function POST(req: NextRequest) {
  const origin = req.headers.get("origin");
  try {
    const body = await req.json();
    const rating = body.rating === "down" ? "down" : "up";
    const entry = addFeedback({
      rating,
      mode: body.mode === "generate" ? "generate" : "humanize",
      field: String(body.field ?? "bao_cao_mon_hoc"),
      noiseLevel: Number(body.noiseLevel ?? 0.35),
      snippet: String(body.snippet ?? "").slice(0, 200),
    });
    const suggestedNoise = suggestNoiseAdjustment(entry.field);
    return NextResponse.json(
      { ok: true, entry, suggestedNoise },
      { headers: corsHeaders(origin) },
    );
  } catch (e) {
    const message = e instanceof Error ? e.message : "Feedback error";
    return NextResponse.json(
      { error: message },
      { status: 500, headers: corsHeaders(origin) },
    );
  }
}
