// Badge shows ON/off; settings live in chrome.storage.sync (edited via popup.html).
async function paintBadge() {
  const { enabled = true } = await chrome.storage.sync.get("enabled");
  chrome.action.setBadgeText({ text: enabled ? "ON" : "" });
  chrome.action.setBadgeBackgroundColor({ color: "#6b7280" });
}
chrome.runtime.onInstalled.addListener(paintBadge);
chrome.runtime.onStartup.addListener(paintBadge);
chrome.storage.onChanged.addListener((ch) => ch.enabled && paintBadge());

// chrome.storage.sync allows 120 writes per minute, and dragging the color picker or
// slider fires far more events than that. Write at most once per interval, and always
// finish with the latest values.
const WRITE_INTERVAL_MS = 1000;
let pending = {};
let cooling = false;

function flush() {
  if (!Object.keys(pending).length) {
    cooling = false;
    return;
  }
  const patch = pending;
  pending = {};
  cooling = true;
  chrome.storage.sync.set(patch).catch((e) => console.warn("Could not save settings:", e.message));
  setTimeout(flush, WRITE_INTERVAL_MS);
}

const SETTING_KEYS = ["enabled", "color", "threshold"];

chrome.runtime.onMessage.addListener((msg, sender) => {
  // Only our own popup may save; content scripts share our id but not this URL.
  if (sender.id !== chrome.runtime.id || sender.url !== chrome.runtime.getURL("popup.html")) return;
  if (!msg?.save) return;
  for (const key of SETTING_KEYS) {
    if (Object.hasOwn(msg.save, key)) pending[key] = msg.save[key];
  }
  if (!cooling) flush();
});
