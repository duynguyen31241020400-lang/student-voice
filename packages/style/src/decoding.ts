import calibrated from "./data/decoding-isb-calibrated.json" with { type: "json" };
import type { ChatOptions } from "./llm.js";
import type { Formality, StyleTier } from "./types.js";

export type PassKind = "structure" | "voice" | "noise" | "qa" | "critic";

const CFG = calibrated as {
  noiseToTier: { safeBelow: number; balancedBelow: number };
  tiers: Record<StyleTier, { label: string } & ChatOptions>;
  passes: Record<PassKind, Record<StyleTier, ChatOptions>>;
  bannedGenericEn: string[];
};

export function tierFromNoise(noiseLevel: number): StyleTier {
  if (noiseLevel < CFG.noiseToTier.safeBelow) return "safe";
  if (noiseLevel < CFG.noiseToTier.balancedBelow) return "balanced";
  return "bolder";
}

export function tierLabel(tier: StyleTier): string {
  return CFG.tiers[tier]?.label ?? tier;
}

export function getPassDecoding(
  pass: PassKind,
  noiseLevel: number,
): ChatOptions {
  const styleTier = tierFromNoise(noiseLevel);
  return CFG.passes[pass]?.[styleTier] ?? CFG.tiers[styleTier];
}

export function decodingPromptBlock(locale: string, _formality?: Formality): string {
  if (locale !== "en") return "";
  const banned = CFG.bannedGenericEn.join('", "');
  return `Sampling style (ISB-calibrated, controlled variation):
- Prefer specific verbs and concrete phrasing over safest corporate wording.
- Avoid overused AI/business words: "${banned}".
- Vary sentence rhythm slightly; do not repeat the same sentence opener.
- Keep meaning precise and presentation-ready — not poetic, not slang, not risky.
- Write like a smart marketing student presenting, not a generic report bot.`;
}

export function decodingSummary(noiseLevel: number): {
  styleTier: StyleTier;
  label: string;
  tierDefaults: ChatOptions;
} {
  const styleTier = tierFromNoise(noiseLevel);
  return {
    styleTier,
    label: tierLabel(styleTier),
    tierDefaults: { ...CFG.tiers[styleTier] },
  };
}
