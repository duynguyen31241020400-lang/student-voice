import { countAiPhrases, aiPhraseScore } from "./ai-phrases.js";
import { countAiPhrasesEn, aiPhraseScoreEn } from "./ai-phrases-en.js";
import type { Locale } from "./locale.js";

export function countAiPhrasesLocale(text: string, locale: Locale): number {
  return locale === "en" ? countAiPhrasesEn(text) : countAiPhrases(text);
}

export function aiPhraseScoreLocale(
  text: string,
  locale: Locale,
  wordCount?: number,
): number {
  return locale === "en"
    ? aiPhraseScoreEn(text, wordCount)
    : aiPhraseScore(text, wordCount);
}
