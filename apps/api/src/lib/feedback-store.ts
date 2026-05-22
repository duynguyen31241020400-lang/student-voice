export interface FeedbackEntry {
  id: string;
  rating: "up" | "down";
  mode: "generate" | "humanize";
  field: string;
  noiseLevel: number;
  snippet: string;
  createdAt: string;
}

/** In-memory store (Vercel serverless không ghi file được) */
const globalStore = globalThis as unknown as {
  __svFeedback?: FeedbackEntry[];
};

function getStore(): FeedbackEntry[] {
  if (!globalStore.__svFeedback) globalStore.__svFeedback = [];
  return globalStore.__svFeedback;
}

export function addFeedback(
  entry: Omit<FeedbackEntry, "id" | "createdAt">,
): FeedbackEntry {
  const entries = getStore();
  const full: FeedbackEntry = {
    ...entry,
    id: `fb_${Date.now()}`,
    createdAt: new Date().toISOString(),
  };
  entries.push(full);
  if (entries.length > 500) entries.splice(0, entries.length - 500);
  return full;
}

export function getFeedbackStats(): {
  up: number;
  down: number;
  byField: Record<string, { up: number; down: number }>;
} {
  const entries = getStore();
  const stats = {
    up: 0,
    down: 0,
    byField: {} as Record<string, { up: number; down: number }>,
  };
  for (const e of entries) {
    if (e.rating === "up") stats.up++;
    else stats.down++;
    if (!stats.byField[e.field]) stats.byField[e.field] = { up: 0, down: 0 };
    stats.byField[e.field][e.rating]++;
  }
  return stats;
}

export function suggestNoiseAdjustment(field: string): number | null {
  const entries = getStore().filter((e) => e.field === field);
  if (entries.length < 3) return null;
  const downs = entries.filter((e) => e.rating === "down").length;
  const ratio = downs / entries.length;
  if (ratio > 0.5) return 0.25;
  if (ratio < 0.2) return 0.45;
  return null;
}
