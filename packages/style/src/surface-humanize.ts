import { AI_PHRASES_VI, AI_PHRASES_EN } from "@student-voice/metrics";
import type { Formality, Locale, StyleRubric } from "./types.js";
import { applyNoiseToBudget } from "./rubric.js";
import { resolveFormality, resolveLocale } from "./locale.js";

const AI_REPLACEMENTS_VI: [RegExp, string][] = [
  [/Tóm lại,?\s*/gi, "Cuối phần này "],
  [/Không những\s+/gi, "Không chỉ "],
  [/mà còn\s+/gi, "mà "],
  [/trong bối cảnh hiện đại/gi, "hiện nay"],
  [/đóng vai trò quan trọng/gi, "ảnh hưởng khá nhiều"],
  [/toàn diện/gi, "đủ phần nào"],
  [/có thể thấy rằng/gi, "em thấy"],
  [/hơn nữa,?\s*/gi, "Ngoài ra "],
];

const AI_REPLACEMENTS_EN: [RegExp, string][] = [
  [/In conclusion,?\s*/gi, "So "],
  [/In summary,?\s*/gi, ""],
  [/Furthermore,?\s*/gi, "Also "],
  [/Moreover,?\s*/gi, "And "],
  [/Additionally,?\s*/gi, ""],
  [/It is important to note that\s*/gi, ""],
  [/plays a crucial role/gi, "matters a lot"],
  [/plays a vital role/gi, "matters"],
  [/in today's world/gi, "now"],
  [/holistic/gi, "overall"],
  [/leverage/gi, "use"],
  [/delve into/gi, "look at"],
  [/utilize/gi, "use"],
  [/landscape of/gi, "field of"],
  [/robust/gi, "solid"],
  [/facilitate/gi, "help"],
];

const AI_REPLACEMENTS_EN_ACADEMIC: [RegExp, string][] = [
  [/In conclusion,?\s*/gi, "In summary, "],
  [/It is important to note that\s*/gi, ""],
  [/plays a crucial role/gi, "is significant"],
  [/plays a vital role/gi, "is significant"],
  [/in today's world/gi, "in the contemporary environment"],
  [/holistic/gi, "integrated"],
  [/leverage/gi, "employ"],
  [/delve into/gi, "examine"],
  [/utilize/gi, "use"],
  [/landscape of/gi, "context of"],
  [/robust/gi, "strong"],
  [/facilitate/gi, "support"],
  [/\bkind of\b/gi, ""],
  [/\bbasically\b/gi, ""],
  [/\bI think\b/gi, ""],
  [/\bso,\s*/gi, ""],
];

const CONNECTORS_VI = ["actually ", "I mean ", "kind of ", "so ", "like "];
const CONNECTORS_EN = [
  "I think ",
  "actually ",
  "kind of ",
  "so ",
  "basically ",
];

const INFORMAL_SCRUB_EN: [RegExp, string][] = [
  [/\bI think\b/gi, ""],
  [/\bkind of\b/gi, ""],
  [/\bbasically\b/gi, ""],
  [/\blike,\s*/gi, ""],
  [/\bso,\s*/gi, ""],
  [/\bpretty\s+/gi, ""],
  [/\ba lot of\b/gi, "many"],
  [/\bstuff\b/gi, "material"],
];

function splitSentences(text: string): string[] {
  return text
    .split(/(?<=[.!?…])\s+/)
    .map((s) => s.trim())
    .filter(Boolean);
}

function joinSentences(parts: string[]): string {
  return parts.join(" ");
}

function splitLongSentence(s: string, maxWords: number): string[] {
  const words = s.split(/\s+/);
  if (words.length <= maxWords) return [s];
  const chunks: string[] = [];
  for (let i = 0; i < words.length; i += maxWords) {
    let chunk = words.slice(i, i + maxWords).join(" ");
    if (!/[.!?]$/.test(chunk)) chunk += ".";
    chunks.push(chunk);
  }
  return chunks;
}

function mergeShortPair(a: string, b: string): string {
  const trimA = a.replace(/[.!?]$/, "");
  const trimB = b.charAt(0).toLowerCase() + b.slice(1);
  return `${trimA}, ${trimB}`;
}

function scrubAiPhrases(
  text: string,
  locale: Locale,
  formality: Formality,
): string {
  const replacements =
    locale === "en" && formality === "academic"
      ? AI_REPLACEMENTS_EN_ACADEMIC
      : locale === "en"
        ? AI_REPLACEMENTS_EN
        : AI_REPLACEMENTS_VI;
  const phraseList = locale === "en" ? AI_PHRASES_EN : AI_PHRASES_VI;
  let out = text;
  for (const [re, rep] of replacements) {
    out = out.replace(re, rep);
  }
  if (locale === "en" && formality === "academic") {
    for (const [re, rep] of INFORMAL_SCRUB_EN) {
      out = out.replace(re, rep);
    }
  }
  for (const phrase of phraseList) {
    if (phrase.length < 5) continue;
    if (
      locale === "en" &&
      formality === "academic" &&
      /^(furthermore|moreover|however)$/i.test(phrase)
    ) {
      continue;
    }
    const re = new RegExp(phrase.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "gi");
    out = out.replace(re, "");
  }
  return out.replace(/\s{2,}/g, " ").trim();
}

function injectBurstiness(
  text: string,
  noiseLevel: number,
  connectors: string[],
  formality: Formality,
): string {
  if (noiseLevel < 0.15) return text;
  const maxLen =
    formality === "academic"
      ? noiseLevel > 0.5
        ? 32
        : 38
      : noiseLevel > 0.5
        ? 22
        : 28;
  const minLen = 6;
  let sentences = splitSentences(text);
  const expanded: string[] = [];
  for (const s of sentences) {
    expanded.push(...splitLongSentence(s, maxLen));
  }
  sentences = expanded;
  const merged: string[] = [];
  let i = 0;
  while (i < sentences.length) {
    const cur = sentences[i];
    const curLen = cur.split(/\s+/).length;
    const next = sentences[i + 1];
    const nextLen = next?.split(/\s+/).length ?? 99;
    if (
      next &&
      curLen < minLen + 4 &&
      nextLen < minLen + 6 &&
      Math.random() < 0.35 * noiseLevel
    ) {
      merged.push(mergeShortPair(cur, next));
      i += 2;
    } else {
      merged.push(cur);
      i += 1;
    }
  }
  sentences = merged;
  if (
    formality !== "academic" &&
    noiseLevel > 0.25 &&
    sentences.length > 1
  ) {
    const idx = 1 + Math.floor(Math.random() * Math.min(2, sentences.length - 1));
    const conn = connectors[Math.floor(Math.random() * connectors.length)];
    const s = sentences[idx];
    if (!/^(I think|actually|kind of|theo em)/i.test(s)) {
      sentences[idx] = conn + s.charAt(0).toLowerCase() + s.slice(1);
    }
  }
  return joinSentences(sentences);
}

function ensureStudentVoice(
  text: string,
  locale: Locale,
  formality: Formality,
): string {
  if (formality === "academic") return text;
  if (locale === "en") {
    if (!/\b(I|I'm|we|our)\b/i.test(text) && text.length > 40) {
      const parts = splitSentences(text);
      if (parts.length > 0) {
        parts[0] = `I think ${parts[0].charAt(0).toLowerCase()}${parts[0].slice(1)}`;
        return joinSentences(parts);
      }
    }
    return text;
  }
  if (!/\b(em|tôi|mình)\b/i.test(text) && text.length > 40) {
    const parts = splitSentences(text);
    if (parts.length > 0) {
      parts[0] = `Theo em, ${parts[0].charAt(0).toLowerCase()}${parts[0].slice(1)}`;
      return joinSentences(parts);
    }
  }
  return text;
}

export function surfaceHumanize(
  text: string,
  rubric: StyleRubric,
  noiseLevel: number,
): string {
  const locale = resolveLocale(rubric.locale);
  const formality = resolveFormality(rubric.formality, locale);
  const connectors =
    formality === "academic" ? [] : locale === "en" ? CONNECTORS_EN : CONNECTORS_VI;
  applyNoiseToBudget(rubric, noiseLevel);

  let out = scrubAiPhrases(text, locale, formality);
  out = ensureStudentVoice(out, locale, formality);
  out = injectBurstiness(out, noiseLevel, connectors, formality);
  return out.trim();
}
