const API_URL = import.meta.env.VITE_API_URL ?? "http://localhost:3001";

export type Locale = "en" | "vi";
export type Formality = "academic" | "casual";

export type FieldType =
  | "bao_cao_mon_hoc"
  | "luận_văn_ngắn"
  | "email"
  | "tu_luan"
  | "reflection";

export interface StyleMetrics {
  wordCount: number;
  sentenceCount: number;
  burstiness: number;
  typeTokenRatio: number;
  aiPhraseCount: number;
  aiPhraseScore: number;
  avgSentenceLength: number;
}

export interface BandCheck {
  metric: string;
  value: number;
  inBand: boolean;
  message?: string;
}

export interface PipelineResponse {
  text: string;
  metrics: StyleMetrics;
  bandChecks: BandCheck[];
  inBand: boolean;
  provider?: string;
  model?: string;
}

async function apiFetch<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${API_URL}${path}`, {
    ...init,
    credentials: "include",
    headers: {
      "Content-Type": "application/json",
      ...init?.headers,
    },
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error ?? res.statusText);
  return data as T;
}

export function getApiUrl() {
  return API_URL;
}

export async function authStatus() {
  return apiFetch<{ authenticated: boolean; email: string | null }>(
    "/api/auth/status",
  );
}

export function googleAuthUrl() {
  const returnTo = `${API_URL}/auth/success`;
  return `${API_URL}/api/auth/google?return=${encodeURIComponent(returnTo)}`;
}

export async function humanize(body: {
  text: string;
  field: FieldType;
  noiseLevel: number;
  preserveTerms: boolean;
  targetWords?: number;
  locale?: Locale;
}) {
  return apiFetch<PipelineResponse>("/api/humanize", {
    method: "POST",
    body: JSON.stringify(body),
  });
}

export async function generate(body: {
  topic: string;
  bullets: string[];
  field: FieldType;
  noiseLevel: number;
  preserveTerms: boolean;
  targetWords?: number;
  locale?: Locale;
  formality?: Formality;
}) {
  return apiFetch<PipelineResponse>("/api/generate", {
    method: "POST",
    body: JSON.stringify(body),
  });
}

export async function fetchDocSelection(
  documentId: string,
  selection?: { startIndex: number; endIndex: number },
) {
  return apiFetch<{
    text: string;
    startIndex: number;
    endIndex: number;
  }>("/api/docs/selection", {
    method: "POST",
    body: JSON.stringify({ documentId, selection }),
  });
}

export async function applyDocRange(body: {
  documentId: string;
  startIndex: number;
  endIndex: number;
  text: string;
}) {
  return apiFetch<{ ok: boolean }>("/api/docs/apply", {
    method: "POST",
    body: JSON.stringify(body),
  });
}

export async function sendFeedback(body: {
  rating: "up" | "down";
  mode: "generate" | "humanize";
  field: string;
  noiseLevel: number;
  snippet: string;
}) {
  return apiFetch<{ ok: boolean; suggestedNoise: number | null }>(
    "/api/feedback",
    { method: "POST", body: JSON.stringify(body) },
  );
}

export function parseDocIdFromUrl(url: string): string | null {
  const m = url.match(/\/document\/d\/([a-zA-Z0-9_-]+)/);
  return m?.[1] ?? null;
}
