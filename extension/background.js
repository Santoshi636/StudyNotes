// StudyNote extension service worker (Manifest V3).
// Toggles the content panel and injects it only when a page permits scripts.

chrome.action.onClicked.addListener(async (tab) => {
  if (!tab?.id || !tab.url) return;

  const blockedPrefixes = [
    "chrome://", "edge://", "about:", "chrome-extension://",
    "edge-extension://", "devtools://", "view-source:"
  ];
  if (blockedPrefixes.some((prefix) => tab.url.startsWith(prefix))) return;

  try {
    await chrome.tabs.sendMessage(tab.id, { action: "toggle-studynote" });
    return;
  } catch (_) {
    // Content script may not have loaded on this tab yet.
  }

  try {
    await chrome.scripting.insertCSS({ target: { tabId: tab.id }, files: ["content.css"] });
    await chrome.scripting.executeScript({ target: { tabId: tab.id }, files: ["content.js"] });
    await chrome.tabs.sendMessage(tab.id, { action: "toggle-studynote" });
  } catch (error) {
    console.error("StudyNote could not open on this page:", error);
  }
});
