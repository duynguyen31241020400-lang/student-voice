import { aiPhraseScore, countAiPhrases } from "./ai-phrases.js";
import { aiPhraseScoreEn, countAiPhrasesEn } from "./ai-phrases-en.js";
import type { Locale } from "./locale.js";

export interface StyleMetrics {
  wordCount: number;
  sentenceCount: number;
  burstiness: number;
  typeTokenRatio: number;
  aiPhraseCount: number;
  aiPhraseScore: number;
  avgSentenceLength: number;
}

export function splitSentences(text: string): string[] {
  return text
    .split(/(?<=[.!?…])\s+/)
    .map((s) => s.trim())
    .filter((s) => s.length > 0);
}

export function splitWords(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]/gu, " ")
    .split(/\s+/)
    .filter((w) => w.length > 0);
}

export function computeBurstiness(text: string): number {
  const sentences = splitSentences(text);
  if (sentences.length < 2) return 0;
  const lengths = sentences.map((s) => splitWords(s).length);
  const mean = lengths.reduce((a, b) => a + b, 0) / lengths.length;
  const variance =
    lengths.reduce((sum, len) => sum + (len - mean) ** 2, 0) / lengths.length;
  return Math.sqrt(variance);
}

export function computeTypeTokenRatio(text: string): number {
  const words = splitWords(text);
  if (words.length === 0) return 0;
  return new Set(words).size / words.length;
}

function countAiForLocale(text: string, locale: Locale): number {
  return locale === "en" ? countAiPhrasesEn(text) : countAiPhrases(text);
}

function aiScoreForLocale(
  text: string,
  locale: Locale,
  wordCount: number,
): number {
  return locale === "en"
    ? aiPhraseScoreEn(text, wordCount)
    : aiPhraseScore(text, wordCount);
}

export function computeMetrics(text: string, locale: Locale = "en"): StyleMetrics {
  const sentences = splitSentences(text);
  const words = splitWords(text);
  const burstiness = computeBurstiness(text);
  const sentenceLengths = sentences.map((s) => splitWords(s).length);
  const avgSentenceLength =
    sentenceLengths.length > 0
      ? sentenceLengths.reduce((a, b) => a + b, 0) / sentenceLengths.length
      : 0;

  return {
    wordCount: words.length,
    sentenceCount: sentences.length,
    burstiness,
    typeTokenRatio: computeTypeTokenRatio(text),
    aiPhraseCount: countAiForLocale(text, locale),
    aiPhraseScore: aiScoreForLocale(text, locale, words.length),
    avgSentenceLength,
  };
}
