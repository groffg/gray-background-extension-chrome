const DEFAULTS = { enabled: true, color: "#e5e7eb", threshold: 245 };
const $ = (id) => document.getElementById(id);
function show(s) {
  $("enabled").checked = s.enabled;
  $("color").value = s.color; $("hex").textContent = s.color;
  $("threshold").value = s.threshold; $("tval").textContent = s.threshold;
}
chrome.storage.sync.get(DEFAULTS).then(show);
$("enabled").onchange = (e) => chrome.storage.sync.set({ enabled: e.target.checked });
$("color").oninput = (e) => { $("hex").textContent = e.target.value; chrome.storage.sync.set({ color: e.target.value }); };
$("threshold").oninput = (e) => { $("tval").textContent = e.target.value; chrome.storage.sync.set({ threshold: +e.target.value }); };
$("reset").onclick = () => chrome.storage.sync.set(DEFAULTS).then(() => show(DEFAULTS));
