/** Gửi đoạn đang bôi đen lên background (Docs + trang thường). */
function pushSelection() {
  const text = window.getSelection()?.toString()?.trim() ?? "";
  if (!text) return;
  void chrome.runtime.sendMessage({
    type: "SV_SELECTION",
    text,
    url: location.href,
    tabId: -1,
  });
}

export default defineContentScript({
  matches: ["https://docs.google.com/*", "http://*/*", "https://*/*"],
  excludeMatches: [
    "chrome://*/*",
    "chrome-extension://*/*",
    "edge://*/*",
    "about:*",
  ],
  runAt: "document_idle",
  main() {
    let timer: ReturnType<typeof setTimeout> | undefined;

    const schedule = () => {
      clearTimeout(timer);
      timer = setTimeout(pushSelection, 120);
    };

    document.addEventListener("mouseup", schedule);
    document.addEventListener("keyup", schedule);

    chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
      if (msg?.type === "SV_CAPTURE_SELECTION") {
        const text = window.getSelection()?.toString()?.trim() ?? "";
        sendResponse({ ok: true, captured: text });
        return true;
      }
      return false;
    });
  },
});
