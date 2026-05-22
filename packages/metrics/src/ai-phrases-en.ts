export const AI_PHRASES_EN = [
  "In conclusion,",
  "In summary,",
  "Furthermore,",
  "Moreover,",
  "Additionally,",
  "It is important to note",
  "It is worth noting",
  "plays a crucial role",
  "plays a vital role",
  "in today's world",
  "in the modern era",
  "holistic",
  "leverage",
  "delve into",
  "tapestry",
  "landscape of",
  "robust framework",
  "utilize",
  "facilitate",
  "underscore",
  "myriad",
  "plethora",
  "paramount",
  "ever-evolving",
  "at the end of the day",
  "It is evident that",
  "This highlights the",
  "serves as a testament",
  "fostering",
  "nuanced",
  "multifaceted",
];

export function countAiPhrasesEn(text: string): number {
  const lower = text.toLowerCase();
  let count = 0;
  for (const phrase of AI_PHRASES_EN) {
    const p = phrase.toLowerCase();
    let idx = 0;
    while ((idx = lower.indexOf(p, idx)) !== -1) {
      count++;
      idx += p.length;
    }
  }
  return count;
}

export function aiPhraseScoreEn(text: string, wordCount?: number): number {
  const words =
    wordCount ??
    text.split(/\s+/).filter((w) => w.length > 0).length;
  if (words === 0) return 0;
  const hits = countAiPhrasesEn(text);
  return Math.min(1, hits / Math.max(1, words / 80));
}
