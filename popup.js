const DEFAULTS = { enabled: true, color: "#e5e7eb", threshold: 245, freeze: false };
const NAMES = Object.keys(DEFAULTS);
const $ = (id) => document.getElementById(id);
const t = (key, sub) => chrome.i18n.getMessage(key, sub);
// Chrome picks the _locales/ folder matching the browser's language, falling back to English.
// The text in popup.html is only a fallback if a message is missing.
document.documentElement.lang = t("langCode") || "en";
for (const el of document.querySelectorAll("[data-i18n]")) {
  el.textContent = t(el.dataset.i18n) || el.textContent;
}

let global = { ...DEFAULTS };
let own = {}; // this site's overrides; a missing name means "use global"
let domain = ""; // empty on pages that can't have site settings

const siteKey = (name) => `site/${domain}/${name}`;
// background.js does the writing so that rate limiting survives the popup closing.
const save = (patch) => chrome.runtime.sendMessage({ save: patch });

function fill(prefix, s) {
  $(prefix + "enabled").checked = s.enabled;
  $(prefix + "freeze").checked = s.freeze;
  $(prefix + "color").value = s.color;
  $(prefix + "hex").textContent = s.color;
  $(prefix + "threshold").value = s.threshold;
  $(prefix + "tval").textContent = s.threshold;
}

function render() {
  fill("", global);
  $("unavailable").hidden = !!domain;
  $("site-form").hidden = !domain;
  const count = Object.keys(own).length;
  $("overridden").hidden = !count;
  if (!domain) return;
  fill("site-", { ...global, ...own });
  $("overridden").textContent = t("siteOverrides", domain);
  for (const row of document.querySelectorAll(".source")) {
    const isOwn = row.dataset.for in own;
    row.classList.toggle("own", isOwn);
    row.querySelector("span").textContent = t(isOwn ? "setForSite" : "usingGlobal");
    row.querySelector("button").hidden = !isOwn;
  }
  $("clear").hidden = !count;
}

function setGlobal(patch) {
  Object.assign(global, patch);
  save(patch);
  render();
}
// A null value removes the override.
function setSite(patch) {
  for (const [name, value] of Object.entries(patch)) {
    if (value === null) delete own[name]; else own[name] = value;
  }
  save(Object.fromEntries(Object.entries(patch).map(([name, v]) => [siteKey(name), v])));
  render();
}

for (const [prefix, set] of [["", setGlobal], ["site-", setSite]]) {
  $(prefix + "enabled").onchange = (e) => set({ enabled: e.target.checked });
  $(prefix + "freeze").onchange = (e) => set({ freeze: e.target.checked });
  $(prefix + "color").oninput = (e) => set({ color: e.target.value });
  $(prefix + "threshold").oninput = (e) => set({ threshold: +e.target.value });
}
$("reset").onclick = () => setGlobal({ ...DEFAULTS });
$("clear").onclick = () => setSite(Object.fromEntries(NAMES.map((n) => [n, null])));
for (const row of document.querySelectorAll(".source")) {
  row.querySelector("button").onclick = () => setSite({ [row.dataset.for]: null });
}

const tabs = [...document.querySelectorAll("[role=tab]")];
function select(tab) {
  for (const other of tabs) {
    const on = other === tab;
    other.setAttribute("aria-selected", on);
    other.tabIndex = on ? 0 : -1;
    $(other.getAttribute("aria-controls")).hidden = !on;
  }
}
for (const tab of tabs) {
  tab.onclick = () => select(tab);
  tab.onkeydown = (e) => {
    if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
    const step = e.key === "ArrowRight" ? 1 : -1;
    const next = tabs[(tabs.indexOf(tab) + step + tabs.length) % tabs.length];
    select(next);
    next.focus();
  };
}
select($("tab-global"));
$("version").textContent = "v" + chrome.runtime.getManifest().version;

async function currentDomain() {
  // The all-sites host permission lets us read the current tab's address.
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  let url;
  try { url = new URL(tab.url); } catch { return ""; }
  // Chrome doesn't run extensions on its own pages or the Web Store.
  const blocked = url.hostname === "chromewebstore.google.com";
  if (!/^https?:$/.test(url.protocol) || blocked) return "";
  return siteDomain(url.hostname.replace(/\.$/, ""));
}

(async () => {
  domain = await currentDomain().catch(() => "");
  const keys = [...NAMES, ...(domain ? NAMES.map(siteKey) : [])];
  const stored = await chrome.storage.sync.get(keys);
  for (const name of NAMES) {
    if (name in stored) global[name] = stored[name];
    if (domain && siteKey(name) in stored) own[name] = stored[siteKey(name)];
  }
  if (domain) {
    $("domain").textContent = domain;
    $("site-scope").textContent = t("siteScope", domain);
  }
  render();
  // Open on the site tab when that is what's in effect here.
  if (Object.keys(own).length) select($("tab-site"));
})();
