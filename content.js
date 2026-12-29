(() => {
  let GRAY = "#e5e7eb";   // replacement color (user-configurable)
  let WHITE_MIN = 245;    // min R,G,B value (0-255) counted as "white enough" (user-configurable)
  const MARK = "data-sgb-orig"; // stores original inline bg so we can restore
  let enabled = false;
  let timer = null;

  // Computed colors can be rgb(), lab(), oklch(), color() and more. Rather than parse
  // each format, let the browser convert: draw one pixel and read it back as RGBA.
  const ctx = Object.assign(document.createElement("canvas"), { width: 1, height: 1 })
    .getContext("2d", { willReadFrequently: true });
  const cache = new Map();

  function parse(c) {
    let color = cache.get(c);
    if (!color) {
      ctx.clearRect(0, 0, 1, 1);
      ctx.fillStyle = c;
      ctx.fillRect(0, 0, 1, 1);
      const [r, g, b, a] = ctx.getImageData(0, 0, 1, 1).data;
      color = { r, g, b, a: a / 255 };
      if (cache.size > 500) cache.clear();
      cache.set(c, color);
    }
    return color;
  }
  const isWhite = (c) => c && c.a > 0.9 && c.r >= WHITE_MIN && c.g >= WHITE_MIN && c.b >= WHITE_MIN;
  const isTransparent = (c) => !c || c.a < 0.05;

  function paint(el) {
    if (el.hasAttribute(MARK)) return;
    el.setAttribute(MARK, el.style.getPropertyValue("background-color") + "|" + el.style.getPropertyPriority("background-color"));
    el.style.setProperty("background-color", GRAY, "important");
  }
  function restore(el) {
    const [val, pri] = el.getAttribute(MARK).split("|");
    el.removeAttribute(MARK);
    if (val) el.style.setProperty("background-color", val, pri); else el.style.removeProperty("background-color");
  }

  const SKIP = new Set(["IMG","SVG","VIDEO","CANVAS","SCRIPT","STYLE","PICTURE","IFRAME","HEAD","META","LINK","NOSCRIPT","PATH"]);

  function apply() {
    const html = document.documentElement, body = document.body;
    if (!html) return;
    obs.disconnect(); // don't react to our own style writes

    // Undo our earlier overrides so we judge the page's *own* colors; elements
    // that are no longer white (e.g. after a theme change) stay untouched.
    document.querySelectorAll("[" + MARK + "]").forEach(restore);

    // Root canvas: white when html/body are both white or transparent (unless dark scheme).
    const hc = parse(getComputedStyle(html).backgroundColor);
    const bc = body ? parse(getComputedStyle(body).backgroundColor) : null;
    const dark = getComputedStyle(html).colorScheme.includes("dark");
    if ((isWhite(hc) || (isTransparent(hc) && !dark)) && (isWhite(bc) || isTransparent(bc))) {
      paint(html);
      if (body) paint(body);
    }
    // Every other element (divs, table cells, rows, etc.) with a bright white background.
    if (body) {
      for (const el of body.querySelectorAll("*")) {
        if (SKIP.has(el.tagName.toUpperCase()) || el.hasAttribute(MARK)) continue;
        if (isWhite(parse(getComputedStyle(el).backgroundColor))) paint(el);
      }
    }
    observe();
  }

  function observe() {
    obs.observe(document, { subtree: true, childList: true, attributes: true, attributeFilter: ["class", "style"] });
  }

  function schedule() {
    clearTimeout(timer);
    timer = setTimeout(() => enabled && apply(), 250);
  }

  const obs = new MutationObserver(schedule);
  function start() {
    if (enabled) return;
    enabled = true;
    apply();
    document.addEventListener("DOMContentLoaded", schedule);
    addEventListener("load", schedule);
  }
  function stop() {
    enabled = false;
    obs.disconnect();
    document.querySelectorAll("[" + MARK + "]").forEach(restore);
  }

  // Site settings follow the page in the tab, so frames use the top page's host.
  function siteHost() {
    let origin = self.origin;
    if (window !== top) origin = location.ancestorOrigins[location.ancestorOrigins.length - 1];
    else if (location.hostname) origin = location.href;
    try { return new URL(origin).hostname.replace(/\.$/, ""); } catch { return ""; }
  }

  // An override saved for example.com also covers a.b.example.com: look up the host
  // and each parent domain, most specific first.
  const labels = siteHost().split(".").filter(Boolean);
  const hosts = labels.map((_, i) => labels.slice(i).join("."));
  const DEFAULTS = { enabled: true, color: GRAY, threshold: WHITE_MIN, freeze: false };
  const NAMES = Object.keys(DEFAULTS);
  const KEYS = [...NAMES, ...hosts.flatMap((h) => NAMES.map((n) => `site/${h}/${n}`))];
  let stored = {};

  function effective(name) {
    const host = hosts.find((h) => stored[`site/${h}/${name}`] !== undefined);
    return (host ? stored[`site/${host}/${name}`] : stored[name]) ?? DEFAULTS[name];
  }

  function reportBadge() {
    if (window !== top) return;
    // Throws if the extension was reloaded or removed while this page stayed open.
    try { chrome.runtime.sendMessage({ badge: effective("enabled") || effective("freeze") }).catch(() => {}); } catch {}
  }

  function update() {
    const color = effective("color"), threshold = effective("threshold");
    const changed = color !== GRAY || threshold !== WHITE_MIN;
    GRAY = color;
    WHITE_MIN = threshold;
    if (effective("enabled") === false) stop();
    else if (!enabled) start();
    else if (changed) apply();
    SoftGrayFreeze.set(effective("freeze"), labels.join("."));
    reportBadge();
  }

  chrome.storage.sync.get(KEYS).then((s) => {
    stored = s;
    update();
  });
  chrome.storage.onChanged.addListener((changes, area) => {
    const ours = KEYS.filter((k) => area === "sync" && changes[k]);
    if (!ours.length) return; // another site's settings
    for (const k of ours) stored[k] = changes[k].newValue;
    update();
  });
  // Chrome clears a tab's badge on navigation; restore it for pages shown from cache.
  addEventListener("pageshow", (e) => e.persisted && reportBadge());
  document.addEventListener("prerenderingchange", reportBadge);
})();
