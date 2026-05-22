export type Locale = "vi" | "en";

export function normalizeLocale(raw?: string): Locale {
  return raw === "vi" ? "vi" : "en";
}
