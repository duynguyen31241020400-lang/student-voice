import samplesVi from "./data/few-shot.json" with { type: "json" };
import samplesEn from "./data/few-shot-en.json" with { type: "json" };
import samplesEnAcademic from "./data/few-shot-en-academic.json" with { type: "json" };
import type { FieldType, FewShotSample, Formality, Locale } from "./types.js";
import { resolveFormality, resolveLocale } from "./locale.js";

function getPool(locale: Locale, formality: Formality): FewShotSample[] {
  if (locale === "en" && formality === "academic") {
    return samplesEnAcademic as FewShotSample[];
  }
  return (locale === "en" ? samplesEn : samplesVi) as FewShotSample[];
}

export function getFewShots(
  field: FieldType,
  locale: Locale = "en",
  formality: Formality = "academic",
  limit = 3,
): FewShotSample[] {
  const ALL = getPool(locale, formality);
  const matched = ALL.filter((s) => s.field === field);
  const pool = matched.length > 0 ? matched : ALL;
  return pool.slice(0, limit);
}

export function fewShotsToPromptBlock(
  field: FieldType,
  custom?: FewShotSample[],
  locale: Locale = "en",
  formality?: Formality,
): string {
  const loc = resolveLocale(locale);
  const form = resolveFormality(formality, loc);
  const userShots = (custom ?? []).filter(
    (s) => s.input?.trim() && s.output?.trim(),
  );
  const shots =
    userShots.length > 0
      ? [...userShots.slice(0, 5), ...getFewShots(field, loc, form, 2)].slice(0, 5)
      : getFewShots(field, loc, form, 3);
  return shots
    .map(
      (s, i) =>
        `### Example ${i + 1}\nINPUT:\n${s.input}\n\nOUTPUT:\n${s.output}`,
    )
    .join("\n\n");
}
