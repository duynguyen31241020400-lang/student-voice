import type { Formality, Locale } from "./types.js";

export function resolveLocale(raw?: string): Locale {
  return raw === "vi" ? "vi" : "en";
}

export function resolveFormality(
  raw?: string,
  locale: Locale = "en",
): Formality {
  if (raw === "casual" || raw === "academic") return raw;
  return locale === "en" ? "academic" : "casual";
}

export function defaultLocale(): Locale {
  return resolveLocale(process.env.DEFAULT_LOCALE);
}
