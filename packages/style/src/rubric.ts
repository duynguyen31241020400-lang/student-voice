import rubricVi from "./data/rubric.json" with { type: "json" };
import rubricEn from "./data/rubric-en.json" with { type: "json" };
import rubricEnAcademic from "./data/rubric-en-academic.json" with { type: "json" };
import corpusMarketing from "./data/corpus-user-marketing.json" with { type: "json" };
import type { FieldType, Formality, Locale, PipelineOptions, StyleRubric } from "./types.js";
import { resolveFormality, resolveLocale } from "./locale.js";

export function getDefaultRubric(
  locale: Locale = "en",
  formality?: Formality,
): StyleRubric {
  const loc = resolveLocale(locale);
  const form = resolveFormality(formality, loc);
  if (loc === "en" && form === "academic") {
    return { ...(rubricEnAcademic as StyleRubric), locale: loc, formality: form };
  }
  const base = (loc === "en" ? rubricEn : rubricVi) as StyleRubric;
  return { ...base, locale: loc, formality: form };
}

export function applyNoiseToBudget(
  rubric: StyleRubric,
  noiseLevel: number,
): StyleRubric["error_budget"] {
  const scale = Math.max(0, Math.min(1, noiseLevel));
  const base = rubric.error_budget;
  return {
    typos: base.typos * scale * 1.2,
    comma: base.comma * scale * 1.2,
    redundancy: base.redundancy * scale * 1.2,
  };
}

export function buildRubricForRequest(
  field: FieldType,
  noiseLevel: number,
  locale?: Locale,
  formality?: Formality,
): StyleRubric {
  const loc = resolveLocale(locale);
  const form = resolveFormality(formality, loc);
  const rubric = { ...getDefaultRubric(loc, form), field, locale: loc, formality: form };
  return { ...rubric, noise_level: noiseLevel };
}

export function corpusStyleBlock(locale: Locale, formality: Formality): string {
  if (locale !== "en" || formality !== "academic") return "";
  const c = corpusMarketing as {
    styleNotes: string;
    excerptSamples: string[];
  };
  return `Reference style (user's marketing materials):\n${c.styleNotes}\nSample lines:\n${c.excerptSamples.map((s) => `- ${s}`).join("\n")}`;
}

export function rubricToPromptBlock(
  rubric: StyleRubric,
  opts: PipelineOptions,
): string {
  const budget = applyNoiseToBudget(rubric, opts.noiseLevel);
  const loc = resolveLocale(opts.locale ?? rubric.locale);
  const form = resolveFormality(opts.formality ?? rubric.formality, loc);
  const corpus = corpusStyleBlock(loc, form);

  if (loc === "en" && form === "academic") {
    const informalBan = rubric.avoid_informal?.join("; ") ?? "";
    return `Persona: ${rubric.persona} — undergraduate marketing assignment (English)
Register: ${rubric.register} — NOT casual blog/social tone
Assignment type: ${opts.field}
Preferred connectors: ${rubric.connectors.join(", ")}
BANNED (AI hype): ${rubric.avoid_phrases.join("; ")}
BANNED (too informal): ${informalBan}
Do NOT use: "I think", "kind of", "basically", "like," as filler
Prefer: clear definitions, structured paragraphs, third person or "This paper/report"
Light error budget: typos ${(budget.typos * 100).toFixed(1)}%, commas ${(budget.comma * 100).toFixed(1)}%
Sentence length: ${rubric.sentence_length.min}–${rubric.sentence_length.max} words
Keep discipline terms: ${opts.preserveTerms ? "YES" : "optional"}
${opts.targetWords ? `Target ~${opts.targetWords} words.` : ""}
${corpus ? `\n${corpus}` : ""}`;
  }

  if (loc === "en") {
    return `Persona: ${rubric.persona} (2nd-year undergrad, English, conversational)
Register: ${rubric.register}
Assignment type: ${opts.field}
Connectors: ${rubric.connectors.join(", ")}
BANNED phrases: ${rubric.avoid_phrases.join("; ")}
Light error budget max: typos ${(budget.typos * 100).toFixed(1)}%, commas ${(budget.comma * 100).toFixed(1)}%, redundancy ${(budget.redundancy * 100).toFixed(1)}%
Sentence length: ${rubric.sentence_length.min}–${rubric.sentence_length.max} words
Keep discipline terms: ${opts.preserveTerms ? "YES" : "optional"}
${opts.targetWords ? `Target ~${opts.targetWords} words.` : ""}
Write in English only.`;
  }

  return `Persona: ${rubric.persona} (sinh viên năm 2 Việt Nam)
Register: ${rubric.register}
Loại bài: ${opts.field}
Câu nối gợi ý: ${rubric.connectors.join(", ")}
TRÁNH cụm: ${rubric.avoid_phrases.join("; ")}
Ngân sách lỗi nhẹ (tỷ lệ tối đa): chính tả ${(budget.typos * 100).toFixed(1)}%, dấu phẩy ${(budget.comma * 100).toFixed(1)}%, lặp ý ${(budget.redundancy * 100).toFixed(1)}%
Độ dài câu: ${rubric.sentence_length.min}–${rubric.sentence_length.max} từ
Giữ thuật ngữ chuyên ngành: ${opts.preserveTerms ? "CÓ" : "không bắt buộc"}
${opts.targetWords ? `Mục tiêu ~${opts.targetWords} từ.` : ""}`;
}
