import type { FewShotSample, FieldType, Locale } from "@student-voice/style";

export function parseCustomFewShots(raw: unknown): FewShotSample[] | undefined {
  if (!Array.isArray(raw) || raw.length === 0) return undefined;
  const parsed: FewShotSample[] = [];
  for (let i = 0; i < raw.length && i < 5; i++) {
    const item = raw[i] as Record<string, unknown>;
    const input = String(item.input ?? "").trim();
    const output = String(item.output ?? "").trim();
    if (!input || !output) continue;
    parsed.push({
      id: `user_${i}`,
      field: (item.field as FieldType) ?? "bao_cao_mon_hoc",
      input,
      output,
    });
  }
  return parsed.length > 0 ? parsed : undefined;
}
