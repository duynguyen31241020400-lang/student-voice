import { NextResponse } from "next/server";
import { resolveLlmConfig } from "@student-voice/style";

export async function GET() {
  try {
    const llm = resolveLlmConfig();
    return NextResponse.json({
      ok: true,
      llmReady: llm.provider !== "mock",
      provider: llm.provider,
      model: llm.model,
      pipelineMode: process.env.PIPELINE_MODE ?? "hybrid",
      hint: llm.provider === "mock"
        ? "Set LLM_API_KEY and LLM_MOCK=false on Vercel, then redeploy."
        : undefined,
    });
  } catch (e) {
    const message = e instanceof Error ? e.message : "LLM not configured";
    return NextResponse.json(
      { ok: false, llmReady: false, error: message },
      { status: 503 },
    );
  }
}
