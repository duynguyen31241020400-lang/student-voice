import type { StyleMetrics } from "./compute.js";
import type { Locale } from "./locale.js";

/** Calibrated bands for sv_nam2_vn persona (MVP heuristics) */
export const SV_NAM2_BANDS = {
  burstiness: { min: 3, max: 12, ideal: 6 },
  typeTokenRatio: { min: 0.45, max: 0.75, ideal: 0.58 },
  aiPhraseScore: { max: 0.25 },
  avgSentenceLength: { min: 12, max: 28 },
};

export interface BandCheck {
  metric: string;
  value: number;
  inBand: boolean;
  message?: string;
}

export function checkBands(metrics: StyleMetrics, _locale: Locale = "en"): BandCheck[] {
  const checks: BandCheck[] = [];

  const b = SV_NAM2_BANDS.burstiness;
  checks.push({
    metric: "burstiness",
    value: metrics.burstiness,
    inBand: metrics.burstiness >= b.min && metrics.burstiness <= b.max,
    message:
      metrics.burstiness < b.min
        ? "Câu hơi đều — thiếu biến thiên"
        : metrics.burstiness > b.max
          ? "Câu quá lộn xộn"
          : undefined,
  });

  const t = SV_NAM2_BANDS.typeTokenRatio;
  checks.push({
    metric: "typeTokenRatio",
    value: metrics.typeTokenRatio,
    inBand:
      metrics.typeTokenRatio >= t.min && metrics.typeTokenRatio <= t.max,
  });

  checks.push({
    metric: "aiPhraseScore",
    value: metrics.aiPhraseScore,
    inBand: metrics.aiPhraseScore <= SV_NAM2_BANDS.aiPhraseScore.max,
    message:
      metrics.aiPhraseScore > SV_NAM2_BANDS.aiPhraseScore.max
        ? "Nhiều cụm nghe giống AI"
        : undefined,
  });

  const a = SV_NAM2_BANDS.avgSentenceLength;
  checks.push({
    metric: "avgSentenceLength",
    value: metrics.avgSentenceLength,
    inBand:
      metrics.avgSentenceLength >= a.min &&
      metrics.avgSentenceLength <= a.max,
  });

  return checks;
}

export function overallInBand(checks: BandCheck[]): boolean {
  return checks.every((c) => c.inBand);
}
