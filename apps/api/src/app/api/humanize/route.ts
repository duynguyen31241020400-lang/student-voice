import { NextRequest, NextResponse } from "next/server";
import { humanize, resolveLlmConfig, tierLabel, tierFromNoise } from "@student-voice/style";
import type { FieldType, PipelineOptions } from "@student-voice/style";
import { resolveFormality, resolveLocale } from "@student-voice/style";
import { corsHeaders } from "@/lib/cors";
import { parseCustomFewShots } from "@/lib/parse-samples";

export async function OPTIONS(req: NextRequest) {
  return new NextResponse(null, {
    status: 204,
    headers: corsHeaders(req.headers.get("origin")),
  });
}

export async function POST(req: NextRequest) {
  const origin = req.headers.get("origin");
  try {
    const body = await req.json();
    const text = String(body.text ?? "").trim();
    if (!text) {
      return NextResponse.json(
        { error: "text is required" },
        { status: 400, headers: corsHeaders(origin) },
      );
    }

    const locale = resolveLocale(body.locale as string | undefined);
    const options: PipelineOptions = {
      field: (body.field as FieldType) ?? "bao_cao_mon_hoc",
      noiseLevel: Number(body.noiseLevel ?? 0.35),
      preserveTerms: Boolean(body.preserveTerms ?? true),
      targetWords: body.targetWords ? Number(body.targetWords) : undefined,
      customFewShots: parseCustomFewShots(body.customFewShots),
      locale,
      formality: resolveFormality(body.formality as string | undefined, locale),
    };

    const llm = resolveLlmConfig();
    const result = await humanize({ text, options }, llm);

    return NextResponse.json(
      {
        text: result.text,
        metrics: result.metrics,
        bandChecks: result.bandChecks,
        inBand: result.inBand,
        provider: llm.provider,
        model: llm.model,
        pipelineMode: process.env.PIPELINE_MODE ?? "hybrid",
        locale: options.locale,
        formality: options.formality,
        styleTier: result.styleTier ?? tierFromNoise(options.noiseLevel),
        styleTierLabel: tierLabel(
          result.styleTier ?? tierFromNoise(options.noiseLevel),
        ),
        usedMock: llm.provider === "mock",
        warning:
          llm.provider === "mock"
            ? "Server đang chạy MOCK (chưa có LLM_API_KEY). Thêm key trên Vercel → Redeploy."
            : undefined,
      },
      { headers: corsHeaders(origin) },
    );
  } catch (e) {
    const message = e instanceof Error ? e.message : "Unknown error";
    return NextResponse.json(
      { error: message },
      { status: 500, headers: corsHeaders(origin) },
    );
  }
}
