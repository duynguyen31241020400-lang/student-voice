import type { TabContext } from "./storage-keys.js";

export type BgMessage =
  | { type: "SV_GET_CONTEXT" }
  | { type: "SV_CLEAR_PENDING" }
  | { type: "SV_OPEN_PANEL" }
  | { type: "SV_CAPTURE_SELECTION" }
  | { type: "SV_SELECTION"; text: string; url: string; tabId: number };

export type BgResponse =
  | { ok: true; pendingText: string; tabContext: TabContext | null }
  | { ok: true; captured: string }
  | { ok: false; error: string };

export const MENU = {
  humanize: "sv-humanize-selection",
  openPanel: "sv-open-panel",
} as const;
