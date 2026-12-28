// Freezes animations until clicked. content.js switches it on and off with SoftGrayFreeze.set().
// It only uses what the page has already loaded, so it makes no network requests.
const SoftGrayFreeze = (() => {
  // Animated images are recognized by address, so animated WebP and PNG files are not caught.
  const ANIMATED = /\.(gif|apng)([?#]|$)|^data:image\/(gif|apng)/i;
  const CONTROLS = "a[href], button, input, select, textarea, label, summary, [role=button]";

  const frozen = new Map(); // element -> {clickable, sync(), release()}
  const overlays = new WeakMap(); // still-frame canvas -> img
  const allowed = new WeakSet(); // elements the user unfroze
  const watched = new WeakSet(); // shadow roots already listened to
  let on = false;
  let observer = null;
  let timer = null;
  let queued = false;
  let gesture = { at: -Infinity }; // the user's last click or play key

  const skip = (el) => !on || allowed.has(el) || frozen.has(el);

  function setStyle(el, name, value) {
    const previous = [el.style.getPropertyValue(name), el.style.getPropertyPriority(name)];
    el.style.setProperty(name, value, "important");
    return () => (previous[0] ? el.style.setProperty(name, ...previous) : el.style.removeProperty(name));
  }

  function release(el) {
    const entry = frozen.get(el);
    frozen.delete(el);
    entry?.release();
  }

  // A still canvas is laid over the hidden <img>, so page layout is untouched.
  // Drawing an animated image to a canvas yields its first frame.
  function freezeImage(img) {
    const src = img.currentSrc || img.src;
    if (skip(img) || !ANIMATED.test(src) || !img.complete || img.naturalWidth <= 2) return;
    const still = document.createElement("canvas");
    still.width = img.naturalWidth;
    still.height = img.naturalHeight;
    still.getContext("2d").drawImage(img, 0, 0);
    overlays.set(still, img);
    let show = setStyle(img, "visibility", "hidden");
    let applied = "";

    function sync() {
      if ((img.currentSrc || img.src) !== src) {
        // The page swapped the picture: start over.
        release(img);
        return freezeImage(img);
      }
      // Write only when something changed: content.js rescans the page on style changes.
      if (img.style.visibility !== "hidden") show = setStyle(img, "visibility", "hidden");
      if (still.previousSibling !== img) img.after(still);
      const style = getComputedStyle(img);
      const css = ["border-radius", "object-fit", "object-position", "z-index", "transform", "opacity"]
        .map((p) => `${p}:${style.getPropertyValue(p)}!important;`).join("") +
        "position:absolute!important;visibility:visible!important;filter:grayscale(1)!important;" +
        "margin:0!important;padding:0!important;box-sizing:border-box!important;" +
        "min-width:0!important;min-height:0!important;max-width:none!important;max-height:none!important;" +
        `width:${img.offsetWidth}px!important;height:${img.offsetHeight}px!important;`;
      const want = img.getBoundingClientRect();
      const got = still.getBoundingClientRect();
      const left = (parseFloat(still.style.left) || 0) + want.left - got.left;
      const top = (parseFloat(still.style.top) || 0) + want.top - got.top;
      const next = `${css}left:${left}px;top:${top}px;`;
      if (next !== applied) {
        still.style.cssText = applied = next;
        // The first write can move the canvas, so measure once more.
        sync();
      }
    }

    const resize = new ResizeObserver(() => frozen.has(img) && sync());
    frozen.set(img, {
      clickable: true,
      sync,
      release() {
        resize.disconnect();
        still.remove();
        show();
      },
    });
    still.style.cssText = "position:absolute;left:0;top:0";
    sync();
    resize.observe(img);
  }

  // Muted videos that play by themselves are today's GIFs. Ones with sound, and live
  // camera or call streams, are left alone.
  function freezeVideo(video) {
    if (!on || allowed.has(video) || video.paused || !video.muted) return;
    if (video.srcObject instanceof MediaStream && !video.loop) return;
    video.pause();
    if (frozen.has(video)) return;
    const restore = setStyle(video, "filter", "grayscale(1)");
    frozen.set(video, {
      clickable: true,
      release() {
        restore();
        video.play().catch(() => {});
      },
    });
  }

  // Only endless animations: pausing one-off transitions would leave content half shown.
  function pauseAnimations(scope) {
    for (const animation of scope.getAnimations()) {
      const el = animation.effect?.target;
      if (!el || animation.playState !== "running" || allowed.has(el)) continue;
      if (animation.effect.getComputedTiming().endTime !== Infinity) continue;
      animation.pause();
      // Keyed by the animation, so one element can have several.
      frozen.set(animation, { release: () => animation.playState === "paused" && animation.play() });
    }
  }

  function scan(scope = document) {
    pauseAnimations(scope);
    for (const el of scope.querySelectorAll("*")) {
      if (el.shadowRoot) {
        // Media events do not leave a shadow root.
        if (!watched.has(el.shadowRoot)) {
          watched.add(el.shadowRoot);
          el.shadowRoot.addEventListener("play", onPlay, true);
          el.shadowRoot.addEventListener("playing", (e) => freezeVideo(e.target), true);
        }
        scan(el.shadowRoot);
      }
      if (el.localName === "img") freezeImage(el);
      else if (el.localName === "video") freezeVideo(el);
      else if (el.localName === "svg" && !skip(el) && el.querySelector("animate, animateTransform, animateMotion, set")) {
        el.pauseAnimations();
        frozen.set(el, { release: () => el.unpauseAnimations() });
      } else if (el.localName === "marquee" && !skip(el)) {
        el.stop();
        frozen.set(el, { release: () => el.start() });
      }
    }
  }

  function tick() {
    queued = false;
    if (!on) return;
    for (const [key, entry] of frozen) {
      if (key instanceof Element && !key.isConnected) release(key);
      else entry.sync?.();
    }
    scan();
  }

  function queueScan() {
    if (queued || !on) return;
    queued = true;
    setTimeout(tick, 200);
  }

  function set(value) {
    if (value === on) return;
    on = value;
    if (!on) {
      observer.disconnect();
      clearInterval(timer);
      for (const key of [...frozen.keys()]) release(key);
      return;
    }
    observer = new MutationObserver(queueScan);
    observer.observe(document, { subtree: true, childList: true, attributes: true, attributeFilter: ["src", "srcset"] });
    // Catches what no event announces, such as animations started by a class change.
    timer = setInterval(tick, 1500);
    tick();
  }

  // A video the user starts is left to play.
  function onPlay(event) {
    const video = event.target;
    if (!on || video.localName !== "video" || performance.now() - gesture.at > 1000) return;
    const box = video.getBoundingClientRect();
    const near = 60; // control bars often sit just outside the picture
    if (gesture.x < box.left - near || gesture.x > box.right + near ||
        gesture.y < box.top - near || gesture.y > box.bottom + near) return;
    allowed.add(video);
    release(video);
  }

  // The frozen image or video under the pointer, if a click there should play it.
  function frozenAt(event) {
    const target = event.composedPath()[0];
    if (!(target instanceof Element) || target.closest("button, input, select, textarea, summary, [role=button]")) return null;
    for (const hit of [target, ...document.elementsFromPoint(event.clientX, event.clientY)]) {
      const el = overlays.get(hit) || hit;
      if (frozen.get(el)?.clickable) {
        return el.offsetWidth >= 24 && el.offsetHeight >= 24 ? el : null;
      }
      // Look through see-through layers only.
      const style = getComputedStyle(hit);
      if (hit.matches(CONTROLS) || style.backgroundColor !== "rgba(0, 0, 0, 0)" || style.backgroundImage !== "none") break;
    }
    return null;
  }

  for (const type of ["pointerdown", "mousedown", "pointerup", "mouseup", "click"]) {
    addEventListener(type, (event) => {
      if (!on || !event.isTrusted) return;
      // Modified, middle and right clicks keep their usual meaning.
      if (event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      const el = frozenAt(event);
      if (!el) {
        gesture = { at: performance.now(), x: event.clientX, y: event.clientY };
        return;
      }
      event.preventDefault();
      event.stopImmediatePropagation();
      if (type !== "click") return;
      allowed.add(el);
      release(el);
    }, true);
  }
  addEventListener("keydown", (e) => {
    const focused = e.composedPath()[0];
    if (!e.isTrusted || ![" ", "Enter", "k"].includes(e.key) || !(focused instanceof Element) || focused === document.body) return;
    const box = focused.getBoundingClientRect();
    gesture = { at: performance.now(), x: box.left + box.width / 2, y: box.top + box.height / 2 };
  }, true);
  addEventListener("play", onPlay, true);
  addEventListener("playing", (e) => freezeVideo(e.target), true);
  addEventListener("load", (e) => e.target.localName === "img" && freezeImage(e.target), true);
  addEventListener("animationstart", () => on && pauseAnimations(document), true);
  addEventListener("resize", queueScan);

  return { set };
})();
