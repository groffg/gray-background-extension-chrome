// Runs in the page's own world, in frames only: banner ads usually animate from script, and
// only here can their timers be held. freeze.js marks a banner frame with data-sgb-hold;
// while the mark is there callbacks wait, and they run when it is removed.
(() => {
  if (window === top) return;
  const MARK = "data-sgb-hold";
  // Read afresh each time: document.open() replaces the root element.
  const held = () => !!document.documentElement?.hasAttribute(MARK);
  const { requestAnimationFrame: raf, cancelAnimationFrame: caf, setTimeout: later,
    setInterval: every, clearTimeout: stopTimeout, clearInterval: stopInterval } = window;
  const frames = new Map(); // animation frame id -> callback waiting to run
  const timers = new Map(); // timer id -> callback waiting to run

  const names = ["requestAnimationFrame", "cancelAnimationFrame", "setTimeout", "setInterval", "clearTimeout", "clearInterval"];
  const originals = names.map((name) => window[name]);

  window.requestAnimationFrame = function (callback) {
    if (typeof callback !== "function") return raf.call(window, callback);
    const id = raf.call(window, (time) => (held() ? frames.set(id, callback) : callback(time)));
    return id;
  };
  window.cancelAnimationFrame = function (id) {
    frames.delete(id);
    caf.call(window, id);
  };
  window.setTimeout = function (callback, delay, ...args) {
    if (typeof callback !== "function") return later.call(window, callback, delay, ...args);
    const run = () => callback.apply(window, args);
    const id = later.call(window, () => (held() ? timers.set(id, run) : run()), delay);
    return id;
  };
  window.setInterval = function (callback, delay, ...args) {
    if (typeof callback !== "function") return every.call(window, callback, delay, ...args);
    return every.call(window, () => held() || callback.apply(window, args), delay);
  };
  // Timeouts and intervals share their ids, so either call may cancel either kind.
  window.clearTimeout = function (id) {
    timers.delete(id);
    stopTimeout.call(window, id);
  };
  window.clearInterval = function (id) {
    timers.delete(id);
    stopInterval.call(window, id);
  };

  // Only ad-sized frames stay patched. A frame from another site has no size yet when this
  // starts, so look again once its document has been read. The sizes match freeze.js.
  const SIZES = [[300, 250], [336, 280], [250, 250], [728, 90], [970, 90], [970, 250], [468, 60],
    [160, 600], [120, 600], [300, 600], [320, 50], [320, 100], [300, 50]];
  const patches = names.map((name) => window[name]);
  const putBack = () => {
    if (!innerWidth || held() || SIZES.some(([w, h]) => Math.abs(innerWidth - w) <= 4 && Math.abs(innerHeight - h) <= 4)) return;
    // Leave alone anything the page has since replaced itself.
    names.forEach((name, i) => window[name] === patches[i] && (window[name] = originals[i]));
  };
  addEventListener("DOMContentLoaded", putBack);
  addEventListener("load", putBack);
  addEventListener("resize", putBack);

  new MutationObserver(() => {
    if (held()) return;
    for (const [id, callback] of frames) {
      frames.delete(id);
      raf.call(window, callback);
    }
    for (const [id, run] of timers) {
      timers.delete(id);
      later.call(window, run, 0);
    }
  }).observe(document, { subtree: true, attributes: true, attributeFilter: [MARK] });
})();
