export const STORAGE = {
  pendingText: "sv_pending_text",
  tabContext: "sv_tab_context",
} as const;

export interface TabContext {
  tabId: number;
  url: string;
  title: string;
  isDocs: boolean;
  docId: string | null;
  updatedAt: number;
}
