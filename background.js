// Badge shows ON/off; settings live in chrome.storage.sync (edited via popup.html).
async function paintBadge() {
  const { enabled = true } = await chrome.storage.sync.get("enabled");
  chrome.action.setBadgeText({ text: enabled ? "ON" : "" });
  chrome.action.setBadgeBackgroundColor({ color: "#6b7280" });
}
chrome.runtime.onInstalled.addListener(paintBadge);
chrome.runtime.onStartup.addListener(paintBadge);
chrome.storage.onChanged.addListener((ch) => ch.enabled && paintBadge());
