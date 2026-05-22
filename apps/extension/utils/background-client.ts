import type { BgMessage, BgResponse } from "./messages.js";
import type { TabContext } from "./storage-keys.js";

export async function bgGetContext(): Promise<{
  pendingText: string;
  tabContext: TabContext | null;
}> {
  const res = (await chrome.runtime.sendMessage({
    type: "SV_GET_CONTEXT",
  } satisfies BgMessage)) as BgResponse;
  if (!res?.ok || !("pendingText" in res)) {
    return { pendingText: "", tabContext: null };
  }
  return { pendingText: res.pendingText, tabContext: res.tabContext };
}

export async function bgClearPending(): Promise<void> {
  await chrome.runtime.sendMessage({ type: "SV_CLEAR_PENDING" } satisfies BgMessage);
}

export async function bgCaptureSelection(): Promise<string> {
  const res = (await chrome.runtime.sendMessage({
    type: "SV_CAPTURE_SELECTION",
  } satisfies BgMessage)) as BgResponse;
  if (res?.ok && "captured" in res) return res.captured ?? "";
  return "";
}
