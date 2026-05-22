export interface HistoryItem {
  id: string;
  mode: "generate" | "humanize";
  preview: string;
  output: string;
  at: number;
}

const KEY = "sv_history";

export async function loadHistory(): Promise<HistoryItem[]> {
  const { [KEY]: items } = await chrome.storage.session.get(KEY);
  return (items as HistoryItem[]) ?? [];
}

export async function pushHistory(item: Omit<HistoryItem, "id" | "at">) {
  const list = await loadHistory();
  const entry: HistoryItem = {
    ...item,
    id: `h_${Date.now()}`,
    at: Date.now(),
  };
  await chrome.storage.session.set({ [KEY]: [entry, ...list].slice(0, 10) });
}
