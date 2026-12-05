(() => {
  let GRAY = "#e5e7eb";   // replacement color (user-configurable)
  let WHITE_MIN = 245;    // min R,G,B value (0-255) counted as "white enough" (user-configurable)
  const MARK = "data-sgb-orig"; // stores original inline bg so we can restore
  let enabled = false;
  let timer = null;

  function parse(c) {
    // rgb()/rgba(), including space-separated and percent-free forms
    let m = c.match(/rgba?\(([^)]+)\)/);
    if (m) {
      const p = m[1].split(/[ ,\/]+/).filter(Boolean).map(parseFloat);
      return { r: p[0], g: p[1], b: p[2], a: p.length > 3 ? p[3] : 1 };
    }
    // color(srgb r g b / a) with 0-1 channels (newer Chrome serialization)
    m = c.match(/color\(srgb ([^)]+)\)/);
    if (m) {
      const p = m[1].split(/[ \/]+/).filter(Boolean).map(parseFloat);
      return { r: p[0] * 255, g: p[1] * 255, b: p[2] * 255, a: p.length > 3 ? p[3] : 1 };
    }
    return null;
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

  const load = (s) => {
    if (typeof s.color === "string") GRAY = s.color;
    if (typeof s.threshold === "number") WHITE_MIN = s.threshold;
  };
  chrome.storage.sync.get(["enabled", "color", "threshold"]).then((s) => {
    load(s);
    if (s.enabled !== false) start();
  });
  chrome.storage.onChanged.addListener((ch) => {
    load(Object.fromEntries(Object.entries(ch).map(([k, v]) => [k, v.newValue])));
    if (ch.enabled) ch.enabled.newValue === false ? stop() : start();
    else if (enabled && (ch.color || ch.threshold)) apply();
  });
})();
