const DEFAULTS = { enabled: true, color: "#e5e7eb", threshold: 245 };
const $ = (id) => document.getElementById(id);
// Chrome picks the _locales/ folder matching the browser's language, falling back to English.
// The text in popup.html is only a fallback if a message is missing.
document.documentElement.lang = chrome.i18n.getMessage("langCode") || "en";
for (const el of document.querySelectorAll("[data-i18n]")) {
  el.textContent = chrome.i18n.getMessage(el.dataset.i18n) || el.textContent;
}
// background.js does the writing so that rate limiting survives the popup closing.
const save = (patch) => chrome.runtime.sendMessage({ save: patch });
function show(s) {
  $("enabled").checked = s.enabled;
  $("color").value = s.color; $("hex").textContent = s.color;
  $("threshold").value = s.threshold; $("tval").textContent = s.threshold;
}
chrome.storage.sync.get(DEFAULTS).then(show);
$("enabled").onchange = (e) => save({ enabled: e.target.checked });
$("color").oninput = (e) => { $("hex").textContent = e.target.value; save({ color: e.target.value }); };
$("threshold").oninput = (e) => { $("tval").textContent = e.target.value; save({ threshold: +e.target.value }); };
$("reset").onclick = () => { show(DEFAULTS); save(DEFAULTS); };
