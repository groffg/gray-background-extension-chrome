importScripts("site.js");

// Badge shows ON/off for each tab; settings live in chrome.storage.sync (edited via popup.html).
// The badge set here without a tab id is the global default, used where no page has reported.
async function paintBadge() {
  const { enabled = true, freeze = false } = await chrome.storage.sync.get(["enabled", "freeze"]);
  chrome.action.setBadgeText({ text: enabled || freeze ? "ON" : "" });
  chrome.action.setBadgeBackgroundColor({ color: "#6b7280" });
}
chrome.runtime.onInstalled.addListener(paintBadge);
chrome.runtime.onStartup.addListener(paintBadge);
chrome.storage.onChanged.addListener((ch) => (ch.enabled || ch.freeze) && paintBadge());

// hold.js changes the timer functions of the frames it runs in, so it is only registered while
// Freeze animations is on somewhere, globally or for any site. Pages that were already open
// pick it up when reloaded.
const HOLD_SCRIPT = {
  id: "hold",
  js: ["hold.js"],
  matches: ["<all_urls>"],
  world: "MAIN",
  runAt: "document_start",
  allFrames: true,
  matchOriginAsFallback: true,
};

async function syncHoldScript() {
  const stored = await chrome.storage.sync.get(null);
  const wanted = Object.entries(stored).some(([k, v]) => v === true && /^(site\/[^/]+\/)?freeze$/.test(k));
  const registered = (await chrome.scripting.getRegisteredContentScripts({ ids: [HOLD_SCRIPT.id] })).length > 0;
  if (wanted && !registered) await chrome.scripting.registerContentScripts([HOLD_SCRIPT]);
  if (!wanted && registered) await chrome.scripting.unregisterContentScripts({ ids: [HOLD_SCRIPT.id] });
}

// One at a time, so two quick changes cannot both try to register it.
let holdQueue = Promise.resolve();
function queueHoldSync() {
  holdQueue = holdQueue.then(syncHoldScript).catch((e) => console.warn("Could not update hold.js:", e.message));
}
// Updating the extension drops registered scripts; onInstalled puts this one back.
chrome.runtime.onInstalled.addListener(queueHoldSync);
chrome.runtime.onStartup.addListener(queueHoldSync);
chrome.storage.onChanged.addListener((ch, area) => {
  if (area === "sync" && Object.keys(ch).some((k) => k.endsWith("freeze"))) queueHoldSync();
});
queueHoldSync();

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
  const set = Object.fromEntries(Object.entries(patch).filter(([, v]) => v !== null));
  const remove = Object.keys(patch).filter((k) => patch[k] === null);
  const failed = (e) => console.warn("Could not save settings:", e.message);
  if (Object.keys(set).length) chrome.storage.sync.set(set).catch(failed);
  if (remove.length) chrome.storage.sync.remove(remove).catch(failed);
  setTimeout(flush, WRITE_INTERVAL_MS);
}

// Global keys, or a per-site override such as "site/example.com/color".
const SETTING_KEY = /^(site\/[^/]+\/)?(enabled|color|threshold|freeze)$/;

// What one frame asks of the frame around it, waiting to be claimed. Only the extension's own
// scripts can add one, so a page cannot forge a request.
const offers = new Map();

// Messages from the click menu and from frames (see freeze.js).
function pageMessage(msg, sender, reply) {
  const tabId = sender.tab.id;
  const toAllFrames = (message) => chrome.tabs.sendMessage(tabId, message).catch(() => {});
  if (msg.type === "offer") {
    if (offers.size > 100) offers.clear();
    const link = /^https?:/i.test(msg.link) ? String(msg.link) : "";
    offers.set(`${tabId}/${msg.id}`, { link, token: msg.token });
    reply(true);
  } else if (msg.type === "claim") {
    reply(offers.get(`${tabId}/${msg.id}`) || null);
    offers.delete(`${tabId}/${msg.id}`);
  } else if (msg.type === "pageAllowed") {
    // "Unfreeze this page until reload" is remembered by the top page itself.
    chrome.tabs.sendMessage(tabId, { type: "isPageAllowed" }, { frameId: 0 }).then(reply, () => reply(false));
    return true; // the reply comes later
  } else if (msg.type === "allowPage") {
    toAllFrames(msg);
  } else if (msg.type === "unfreezeOne") {
    toAllFrames(msg);
  } else if (msg.type === "allowSite") {
    // The site comes from the tab's own address, not from anything the page sends.
    let host = "";
    try { host = new URL(sender.tab.url).hostname.replace(/\.$/, ""); } catch {}
    if (!host) return;
    pending[`site/${siteDomain(host)}/freeze`] = false;
    if (!cooling) flush();
  }
}

chrome.runtime.onMessage.addListener((msg, sender, reply) => {
  if (sender.id !== chrome.runtime.id) return;
  if (typeof msg?.type === "string" && sender.tab) return pageMessage(msg, sender, reply);

  // The top frame of each page reports whether graying is on there, for its tab's badge.
  if (typeof msg?.badge === "boolean" && sender.tab && sender.frameId === 0 && sender.documentLifecycle !== "prerender") {
    chrome.action.setBadgeText({ tabId: sender.tab.id, text: msg.badge ? "ON" : "" });
    return;
  }

  // Only our own popup may save; content scripts share our id but not this URL.
  if (sender.url !== chrome.runtime.getURL("popup.html") || !msg?.save) return;
  for (const [key, value] of Object.entries(msg.save)) {
    if (SETTING_KEY.test(key)) pending[key] = value; // null removes an override
  }
  if (!cooling) flush();
});
