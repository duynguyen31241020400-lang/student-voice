export function parseDocIdFromUrl(url: string): string | null {
  const m = url.match(/\/document\/d\/([a-zA-Z0-9_-]+)/);
  return m?.[1] ?? null;
}

export function isGoogleDocsUrl(url: string | undefined): boolean {
  return Boolean(url?.includes("docs.google.com/document"));
}
