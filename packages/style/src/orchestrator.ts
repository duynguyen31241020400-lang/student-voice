import {
  aiPhraseScoreLocale,
  checkBands,
  computeMetrics,
  countAiPhrasesLocale,
  overallInBand,
} from "@student-voice/metrics";
import { buildRubricForRequest } from "./rubric.js";
import { resolveLocale } from "./locale.js";
import {
  pass1StructureGenerate,
  pass1StructureHumanize,
  pass2Voice,
  pass3Noise,
  passCriticDeAi,
  passQaGenerate,
  passQaHumanize,
} from "./prompts.js";
import {
  getPassDecoding,
  tierFromNoise,
  type PassKind,
} from "./decoding.js";
import {
  chatCompletion,
  resolveLlmConfig,
  type ChatOptions,
  type LlmConfig,
} from "./llm.js";
import { surfaceHumanize } from "./surface-humanize.js";
import type {
  GenerateInput,
  HumanizeInput,
  PipelineResult,
} from "./types.js";

const AI_CRITIC_THRESHOLD = 0.12;

export type PipelineMode = "hybrid" | "llm_only";

export function resolvePipelineMode(
  env: NodeJS.ProcessEnv = process.env,
): PipelineMode {
  return env.PIPELINE_MODE === "llm_only" ? "llm_only" : "hybrid";
}

async function runPass(
  name: PassKind,
  prompt: string,
  llm: LlmConfig | undefined,
  passes: { name: string; output: string }[],
  noiseLevel: number,
  chatOpts?: ChatOptions,
): Promise<string> {
  const decoded = chatOpts ?? getPassDecoding(name, noiseLevel);
  const output = await chatCompletion(prompt, llm, decoded);
  passes.push({ name, output });
  return output;
}

function applyHybridSurface(
  text: string,
  rubric: ReturnType<typeof buildRubricForRequest>,
  noiseLevel: number,
  passes: { name: string; output: string }[],
): string {
  const surfaced = surfaceHumanize(text, rubric, noiseLevel);
  passes.push({ name: "surface", output: surfaced });
  return surfaced;
}

async function maybeCriticPass(
  draft: string,
  rubric: ReturnType<typeof buildRubricForRequest>,
  options: HumanizeInput["options"],
  llm: LlmConfig | undefined,
  passes: { name: string; output: string }[],
  mode: PipelineMode,
  noiseLevel: number,
): Promise<string> {
  let current = draft;
  const loc = resolveLocale(options.locale ?? rubric.locale);
  const score = aiPhraseScoreLocale(current, loc);
  if (score <= AI_CRITIC_THRESHOLD) return current;

  if (mode === "hybrid") {
    current = applyHybridSurface(current, rubric, noiseLevel, passes);
    if (aiPhraseScoreLocale(current, loc) <= AI_CRITIC_THRESHOLD) return current;
  }

  const hits = countAiPhrasesLocale(current, loc);
  current = await runPass(
    "critic",
    passCriticDeAi(current, rubric, options, hits),
    llm,
    passes,
    noiseLevel,
  );

  if (mode === "hybrid") {
    current = applyHybridSurface(current, rubric, noiseLevel, passes);
  }

  return current;
}

/** Mock: xử lý thẳng essay input, không chạy 4 pass (tránh mất text) */
function mockPipeline(
  sourceText: string,
  rubric: ReturnType<typeof buildRubricForRequest>,
  noise: number,
  mode: PipelineMode,
  loc: ReturnType<typeof resolveLocale>,
): PipelineResult {
  const passes: { name: string; output: string }[] = [
    { name: "mock_direct", output: sourceText },
  ];
  let text = sourceText;
  if (mode === "hybrid") {
    text = surfaceHumanize(text, rubric, noise);
    passes.push({ name: "surface", output: text });
  }
  const metrics = computeMetrics(text, loc);
  const bandChecks = checkBands(metrics, loc);
  return {
    text,
    passes,
    metrics,
    bandChecks,
    inBand: overallInBand(bandChecks),
  };
}

export async function humanize(
  input: HumanizeInput,
  llm?: LlmConfig,
  mode: PipelineMode = resolvePipelineMode(),
): Promise<PipelineResult> {
  const cfg = llm ?? resolveLlmConfig();
  const loc = resolveLocale(input.options.locale);
  const rubric = buildRubricForRequest(
    input.options.field,
    input.options.noiseLevel,
    loc,
    input.options.formality,
  );
  const noise = input.options.noiseLevel;

  if (cfg.provider === "mock") {
    return mockPipeline(input.text, rubric, noise, mode, loc);
  }

  const passes: { name: string; output: string }[] = [];

  const p1 = await runPass(
    "structure",
    pass1StructureHumanize(input.text, rubric, input.options),
    cfg,
    passes,
    noise,
  );
  const p2 = await runPass(
    "voice",
    pass2Voice(p1, rubric, input.options),
    cfg,
    passes,
    noise,
  );
  let p3 = await runPass(
    "noise",
    pass3Noise(p2, rubric, input.options),
    cfg,
    passes,
    noise,
  );

  if (mode === "hybrid") {
    p3 = applyHybridSurface(p3, rubric, noise, passes);
  }

  let final = await runPass(
    "qa",
    passQaHumanize(input.text, p3, rubric, input.options),
    cfg,
    passes,
    noise,
  );

  final = await maybeCriticPass(
    final,
    rubric,
    input.options,
    cfg,
    passes,
    mode,
    noise,
  );

  const metrics = computeMetrics(final, loc);
  const bandChecks = checkBands(metrics, loc);
  return {
    text: final,
    passes,
    metrics,
    bandChecks,
    inBand: overallInBand(bandChecks),
    styleTier: tierFromNoise(noise),
  };
}

export async function generate(
  input: GenerateInput,
  llm?: LlmConfig,
  mode: PipelineMode = resolvePipelineMode(),
): Promise<PipelineResult> {
  const cfg = llm ?? resolveLlmConfig();
  const loc = resolveLocale(input.options.locale);
  const rubric = buildRubricForRequest(
    input.options.field,
    input.options.noiseLevel,
    loc,
    input.options.formality,
  );
  const noise = input.options.noiseLevel;

  if (cfg.provider === "mock") {
    const stub = `${input.topic}\n\n${input.bullets.join("\n")}`;
    return mockPipeline(stub, rubric, noise, mode, loc);
  }

  const passes: { name: string; output: string }[] = [];

  const p1 = await runPass(
    "structure",
    pass1StructureGenerate(input, rubric),
    cfg,
    passes,
    noise,
  );
  const p2 = await runPass(
    "voice",
    pass2Voice(p1, rubric, input.options),
    cfg,
    passes,
    noise,
  );
  let p3 = await runPass(
    "noise",
    pass3Noise(p2, rubric, input.options),
    cfg,
    passes,
    noise,
  );

  if (mode === "hybrid") {
    p3 = applyHybridSurface(p3, rubric, noise, passes);
  }

  let final = await runPass(
    "qa",
    passQaGenerate(input.bullets, p3, rubric, input.options),
    cfg,
    passes,
    noise,
  );

  final = await maybeCriticPass(
    final,
    rubric,
    input.options,
    cfg,
    passes,
    mode,
    noise,
  );

  const metrics = computeMetrics(final, loc);
  const bandChecks = checkBands(metrics, loc);
  return {
    text: final,
    passes,
    metrics,
    bandChecks,
    inBand: overallInBand(bandChecks),
    styleTier: tierFromNoise(noise),
  };
}
