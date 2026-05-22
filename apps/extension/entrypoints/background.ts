import { isGoogleDocsUrl, parseDocIdFromUrl } from "../utils/doc";
import type { BgMessage, BgResponse } from "../utils/messages";
import { MENU } from "../utils/messages";
import { STORAGE, type TabContext } from "../utils/storage-keys";

async function setPendingText(text: string) {
  await chrome.storage.session.set({ [STORAGE.pendingText]: text });
}

async function getPendingText(): Promise<string> {
  const data = await chrome.storage.session.get(STORAGE.pendingText);
  return String(data[STORAGE.pendingText] ?? "");
}

async function setTabContext(ctx: TabContext | null) {
  if (!ctx) {
    await chrome.storage.session.remove(STORAGE.tabContext);
    return;
  }
  await chrome.storage.session.set({ [STORAGE.tabContext]: ctx });
}

async function getTabContext(): Promise<TabContext | null> {
  const data = await chrome.storage.session.get(STORAGE.tabContext);
  return (data[STORAGE.tabContext] as TabContext | undefined) ?? null;
}

async function contextFromTab(tab: chrome.tabs.Tab): Promise<TabContext | null> {
  const tabId = tab.id;
  const url = tab.url ?? "";
  if (!tabId || !url || url.startsWith("chrome")) return null;
  return {
    tabId,
    url,
    title: tab.title ?? "",
    isDocs: isGoogleDocsUrl(url),
    docId: parseDocIdFromUrl(url),
    updatedAt: Date.now(),
  };
}

async function syncActiveTab() {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (!tab) return;
  await setTabContext(await contextFromTab(tab));
}

async function openSidePanel(tabId: number) {
  try {
    await chrome.sidePanel.open({ tabId });
  } catch {
    /* Chrome < 114 or restricted context */
  }
}

async function captureSelectionInTab(
  tabId: number,
): Promise<string> {
  try {
    const [{ result }] = await chrome.scripting.executeScript({
      target: { tabId },
      func: () => window.getSelection()?.toString()?.trim() ?? "",
    });
    return typeof result === "string" ? result : "";
  } catch {
    return "";
  }
}

function registerContextMenus() {
  chrome.contextMenus.removeAll(() => {
    chrome.contextMenus.create({
      id: MENU.humanize,
      title: "Humanize with Student Voice",
      contexts: ["selection"],
    });
    chrome.contextMenus.create({
      id: MENU.openPanel,
      title: "Open Student Voice panel",
      contexts: ["all"],
    });
  });
}

export default defineBackground(() => {
  chrome.sidePanel
    .setPanelBehavior({ openPanelOnActionClick: true })
    .catch(() => undefined);

  chrome.runtime.onInstalled.addListener(() => {
    registerContextMenus();
    void syncActiveTab();
  });

  chrome.contextMenus.onClicked.addListener(async (info, tab) => {
    const tabId = tab?.id;
    if (!tabId) return;

    if (info.menuItemId === MENU.humanize) {
      const text = info.selectionText?.trim() ?? "";
      if (text) await setPendingText(text);
      if (tab) await setTabContext(await contextFromTab(tab));
      await openSidePanel(tabId);
      return;
    }

    if (info.menuItemId === MENU.openPanel) {
      if (tab) await setTabContext(await contextFromTab(tab));
      await openSidePanel(tabId);
    }
  });

  chrome.tabs.onActivated.addListener(() => {
    void syncActiveTab();
  });

  chrome.tabs.onUpdated.addListener((_id, changeInfo, tab) => {
    if (changeInfo.status === "complete" || changeInfo.url) {
      void (async () => {
        const [active] = await chrome.tabs.query({
          active: true,
          currentWindow: true,
        });
        if (active?.id === tab.id) {
          await setTabContext(await contextFromTab(tab));
        }
      })();
    }
  });

  chrome.runtime.onMessage.addListener((raw, sender, sendResponse) => {
    const msg = raw as BgMessage;

    if (msg?.type === "SV_SELECTION") {
      void (async () => {
        const text = msg.text?.trim() ?? "";
        if (!text) return;
        await setPendingText(text);
        const tabId = sender.tab?.id;
        if (sender.tab) {
          await setTabContext(await contextFromTab(sender.tab));
        } else if (tabId) {
          const tab = await chrome.tabs.get(tabId);
          await setTabContext(await contextFromTab(tab));
        }
      })();
      return false;
    }

    void (async () => {
      let response: BgResponse = { ok: false, error: "unknown" };

      try {
        if (msg?.type === "SV_GET_CONTEXT") {
          response = {
            ok: true,
            pendingText: await getPendingText(),
            tabContext: await getTabContext(),
          };
        } else if (msg?.type === "SV_CLEAR_PENDING") {
          await chrome.storage.session.remove(STORAGE.pendingText);
          response = {
            ok: true,
            pendingText: "",
            tabContext: await getTabContext(),
          };
        } else if (msg?.type === "SV_OPEN_PANEL") {
          const ctx = await getTabContext();
          const tabId = ctx?.tabId;
          if (tabId) await openSidePanel(tabId);
          else {
            const [tab] = await chrome.tabs.query({
              active: true,
              currentWindow: true,
            });
            if (tab?.id) await openSidePanel(tab.id);
          }
          response = {
            ok: true,
            pendingText: await getPendingText(),
            tabContext: await getTabContext(),
          };
        } else if (msg?.type === "SV_CAPTURE_SELECTION") {
          const [tab] = await chrome.tabs.query({
            active: true,
            currentWindow: true,
          });
          let captured = "";
          if (tab?.id) {
            try {
              const res = await chrome.tabs.sendMessage(tab.id, {
                type: "SV_CAPTURE_SELECTION",
              });
              captured = res?.captured ?? "";
            } catch {
              captured = await captureSelectionInTab(tab.id);
            }
          }
          if (captured) await setPendingText(captured);
          response = { ok: true, captured };
        }
      } catch (e) {
        response = {
          ok: false,
          error: e instanceof Error ? e.message : "background error",
        };
      }

      sendResponse(response);
    })();

    return true;
  });
});
