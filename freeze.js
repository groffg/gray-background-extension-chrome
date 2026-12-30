// Freezes animations and grays them out until the user chooses otherwise from a click menu.
// content.js switches it on and off with SoftGrayFreeze.set(). The only thing it requests is a
// WebP picture the page already shows, to see whether it moves (usually answered from cache).
const SoftGrayFreeze = (() => {
  // GIF and APNG are recognized by address. A WebP may or may not move, so its header is read.
  // Animated PNG files named .png are not caught.
  const ANIMATED = /\.(gif|apng)([?#]|$)|^data:image\/(gif|apng)/i;
  const CONTROLS = "a[href], button, input, select, textarea, label, summary, [role=button], [contenteditable]";
  // The standard banner ad sizes (width x height).
  const AD_SIZES = [[300, 250], [336, 280], [250, 250], [728, 90], [970, 90], [970, 250], [468, 60],
    [160, 600], [120, 600], [300, 600], [320, 50], [320, 100], [300, 50]];
  const BANNER_DELAY_MS = 1500; // lets an ad draw itself before it is stopped
  const HOLD = "data-sgb-hold"; // tells hold.js to stop this frame's timers

  const frozen = new Map(); // element -> {kind, sync(), release(byUser)}
  const overlays = new WeakMap(); // still-frame canvas -> img
  const allowed = new WeakSet(); // elements the user unfroze
  const watched = new WeakSet(); // shadow roots already listened to
  const paused = new WeakMap(); // element -> Set of its paused animations
  let on = false;
  let wanted; // the freeze setting for this site
  let pageAllowed = false; // "unfreeze this page until reload"
  let topHost = "";
  let asked = false;
  let bannerTimer = null;
  let menu = null;
  const newId = () => [...crypto.getRandomValues(new Uint32Array(3))].join("-");
  const token = newId(); // names this frame
  let chosen = null; // the element a menu drawn by another frame is about
  let observer = null;
  const listeners = [];
  const listen = (...args) => {
    listeners.push(args);
    addEventListener(...args);
  };
  let timer = null;
  let queued = false;
  let gesture = { at: -Infinity }; // the user's last click or play key

  const skip = (el) => !on || allowed.has(el) || frozen.has(el);
  // Like skip(), but a picture or video held only for its CSS animation still needs freezing.
  const skipMedia = (el) => !on || allowed.has(el) || (frozen.has(el) && frozen.get(el).kind !== "css");

  function setStyle(el, name, value) {
    const previous = [el.style.getPropertyValue(name), el.style.getPropertyPriority(name)];
    el.style.setProperty(name, value, "important");
    return () => (previous[0] ? el.style.setProperty(name, ...previous) : el.style.removeProperty(name));
  }

  function release(el, byUser) {
    const entry = frozen.get(el);
    frozen.delete(el);
    entry?.release(byUser);
    resume(el);
  }

  // Grays an element, keeping any filter of its own, and returns a function that undoes it.
  function gray(el) {
    const own = getComputedStyle(el).filter;
    return setStyle(el, "filter", own === "none" ? "grayscale(1)" : `${own} grayscale(1)`);
  }

  const isAdSize = (width, height) => AD_SIZES.some(([w, h]) => Math.abs(width - w) <= 4 && Math.abs(height - h) <= 4);
  const otherSite = (host) => siteDomain(host) !== siteDomain(topHost);

  // A frame this site's scripts wrote into, as ad servers do: it has no web address of its own.
  // A relative src such as "signup.html" is a real page.
  const scriptWritten = () => !!frameElement &&
    /^(|about:.*|javascript:.*)$/i.test(frameElement.getAttribute("src") || "");

  // Editors, sign-in boxes and payment fields come in ad sizes too.
  const FIELDS = "textarea, input[type=password], input[type=email], input[type=tel], input[autocomplete^=cc-], input[inputmode=numeric]";
  const isWorkspace = () => document.designMode === "on" || !!document.body?.isContentEditable || !!document.querySelector(FIELDS);

  // A frame the size of a banner ad, from another site or written by script.
  const isBannerFrame = () => window !== top && isAdSize(innerWidth, innerHeight) &&
    (!/^https?:$/.test(location.protocol) || otherSite(location.hostname) || scriptWritten()) && !isWorkspace();

  // A banner-sized picture linking to another site is treated as an ad, animated or not.
  function isAdImage(img) {
    const link = img.closest("a[href]");
    return !!link && /^https?:$/.test(link.protocol) && otherSite(link.hostname) &&
      isAdSize(img.offsetWidth, img.offsetHeight);
  }

  const webp = new Map(); // address -> whether it moves (false until known)

  // Reads just the start of the file. Fails quietly for images another site does not share
  // with this page, which are then left alone.
  async function readsAsAnimated(src) {
    const reader = (await fetch(src, { cache: "force-cache" })).body.getReader();
    const head = [];
    while (head.length < 21) {
      const { done, value } = await reader.read();
      if (done) break;
      head.push(...value.subarray(0, 21));
    }
    reader.cancel().catch(() => {});
    const text = String.fromCharCode(...head.slice(0, 16));
    return text.startsWith("RIFF") && text.slice(8) === "WEBPVP8X" && (head[20] & 2) !== 0;
  }

  function movingWebp(src) {
    if (!/\.webp([?#]|$)|^data:image\/webp/i.test(src)) return false;
    if (!webp.has(src)) {
      if (webp.size > 2000) webp.clear();
      webp.set(src, false);
      readsAsAnimated(src).then((moves) => {
        webp.set(src, moves);
        if (moves) queueScan();
      }, () => {});
    }
    return webp.get(src);
  }

  // A still canvas is laid over the hidden <img>, so page layout is untouched.
  // Drawing an animated image to a canvas yields its first frame.
  function freezeImage(img) {
    const src = img.currentSrc || img.src;
    if (skipMedia(img) || !img.complete || img.naturalWidth <= 2) return;
    // Ad servers often send GIFs from addresses with no extension, so inside a banner frame
    // every picture is held still.
    if (!ANIMATED.test(src) && !movingWebp(src) && !isBannerFrame() && !isAdImage(img)) return;
    release(img);
    const still = document.createElement("canvas");
    still.width = img.naturalWidth;
    still.height = img.naturalHeight;
    still.getContext("2d").drawImage(img, 0, 0);
    overlays.set(still, img);
    let show = setStyle(img, "visibility", "hidden");
    let applied = "";

    function sync(corrected) {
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
        "position:absolute!important;filter:grayscale(1)!important;" +
        "margin:0!important;padding:0!important;box-sizing:border-box!important;" +
        "min-width:0!important;min-height:0!important;max-width:none!important;max-height:none!important;" +
        `width:${img.offsetWidth}px!important;height:${img.offsetHeight}px!important;`;
      const want = img.getBoundingClientRect();
      const got = still.getBoundingClientRect();
      // Screen distances are larger than CSS ones inside a scaled container.
      const scale = got.width / still.offsetWidth || 1;
      const left = (parseFloat(still.style.left) || 0) + (want.left - got.left) / scale;
      const top = (parseFloat(still.style.top) || 0) + (want.top - got.top) / scale;
      const next = `${css}left:${left}px;top:${top}px;`;
      if (next !== applied) {
        still.style.cssText = applied = next;
        // The first write can move the canvas, so measure once more, and only once.
        if (!corrected) sync(true);
      }
    }

    const resize = new ResizeObserver(() => frozen.get(img)?.sync?.());
    frozen.set(img, {
      kind: "image",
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
    // Some players resume as soon as they are paused. Pausing again would go round forever,
    // so a video that is already frozen only has its speed held at zero.
    if (frozen.get(video)?.kind === "video") return holdStill(video);
    release(video);
    const rate = video.playbackRate || 1;
    const restore = gray(video);
    video.pause();
    holdStill(video);
    frozen.set(video, {
      kind: "video",
      release() {
        restore();
        video.playbackRate = rate;
        video.play().catch(() => {});
      },
    });
  }

  // At speed zero the picture stays put even while the video counts as playing.
  function holdStill(video) {
    if (video.playbackRate !== 0) video.playbackRate = 0;
  }

  // The page changed a frozen video's speed.
  function onRate(event) {
    if (frozen.get(event.target)?.kind === "video") holdStill(event.target);
  }

  // Grays a frozen element, unless it is so big that the whole page would turn gray.
  function hold(el, kind, release) {
    const box = el.getBoundingClientRect();
    const small = box.width * box.height <= innerWidth * innerHeight * 0.6;
    const restore = small && el !== document.body && el !== document.documentElement ? gray(el) : null;
    frozen.set(el, {
      kind,
      release() {
        restore?.();
        release();
      },
    });
  }

  // Outside banner frames only endless animations are paused: stopping one-off transitions
  // would leave content half shown. A banner's one-off animations jump to their last frame.
  function pauseAnimations(scope) {
    const banner = frozen.has(document.documentElement) && frozen.get(document.documentElement).kind === "banner";
    for (const animation of scope.getAnimations()) {
      const el = animation.effect?.target;
      if (!el || animation.playState !== "running" || allowed.has(el)) continue;
      if (animation.effect.getComputedTiming().endTime !== Infinity) {
        if (banner) animation.finish();
        continue;
      }
      animation.pause();
      if (!paused.has(el)) paused.set(el, new Set());
      paused.get(el).add(animation);
      if (!frozen.has(el)) hold(el, "css", () => resume(el));
    }
  }

  function resume(el) {
    paused.get(el)?.forEach((a) => a.playState === "paused" && a.play());
    paused.delete(el);
  }

  function freezeBanner() {
    bannerTimer = null;
    const root = document.documentElement;
    if (!on || skip(root) || !isBannerFrame()) return;
    root.setAttribute(HOLD, "");
    const restore = gray(root);
    frozen.set(root, {
      kind: "banner",
      release() {
        root.removeAttribute(HOLD);
        restore();
      },
    });
    scan();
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
          el.shadowRoot.addEventListener("ratechange", onRate, true);
        }
        scan(el.shadowRoot);
      }
      if (el.localName === "img") freezeImage(el);
      else if (el.localName === "video") freezeVideo(el);
      else if (el.localName === "svg" && !skip(el) && el.querySelector("animate, animateTransform, animateMotion, set")) {
        el.pauseAnimations();
        hold(el, "svg", () => el.unpauseAnimations());
      } else if (el.localName === "marquee" && !skip(el)) {
        el.stop();
        hold(el, "marquee", () => el.start());
      }
    }
  }

  function tick() {
    queued = false;
    if (!on) return;
    // Adding a listener that is still there does nothing.
    for (const args of listeners) addEventListener(...args);
    for (const [el, entry] of frozen) {
      if (!el.isConnected || (entry.kind === "css" && ![...(paused.get(el) || [])].some((a) => a.playState !== "idle"))) release(el);
      else entry.sync?.();
    }
    if (!bannerTimer && !skip(document.documentElement) && isBannerFrame() && document.readyState !== "loading") {
      bannerTimer = setTimeout(freezeBanner, BANNER_DELAY_MS);
    }
    scan();
  }

  function queueScan() {
    if (queued || !on) return;
    queued = true;
    setTimeout(tick, 200);
  }

  function set(value, host) {
    topHost = host;
    // Changing the setting cancels "unfreeze this page".
    if (wanted !== undefined && value !== wanted) pageAllowed = false;
    wanted = value;
    apply();
  }

  function apply() {
    const value = !!wanted && !pageAllowed;
    if (value === on) return;
    on = value;
    if (!on) {
      observer.disconnect();
      clearInterval(timer);
      clearTimeout(bannerTimer);
      bannerTimer = null;
      for (const el of [...frozen.keys()]) release(el);
      closeMenu();
      return;
    }
    // A frame added after "unfreeze this page" follows it.
    if (window !== top && !asked) {
      asked = true;
      tell({ type: "pageAllowed" }).then((allow) => allow === true && allowPage());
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

  function allowPage() {
    pageAllowed = true;
    apply();
  }

  function unfreeze(el) {
    if (frozen.get(el)?.kind === "banner") {
      // Ads nest frames of the same size, and a grayed outer frame would hide the change.
      if (window !== top) {
        const id = newId();
        tell({ type: "offer", id }).then(() => parent.postMessage({ softGrayUnfreeze: id }, "*"));
      }
      return allowPage();
    }
    allowed.add(el);
    release(el, true);
  }

  // ---- What was clicked ---------------------------------------------------

  const parentOf = (node) => node.parentElement || node.getRootNode().host || null;

  // Whether `top` is the media itself or part of the same player or picture box,
  // as opposed to something unrelated lying over it (a dialog, a sticky header).
  function partOf(top, media) {
    const size = media.getBoundingClientRect();
    for (let box = media; box && box !== document.body && box !== document.documentElement; box = parentOf(box)) {
      const around = box.getBoundingClientRect();
      if (around.width * around.height > size.width * size.height * 2) return false;
      for (let node = top; node; node = parentOf(node)) if (node === box) return true;
    }
    return false;
  }

  function clickable(el, target, rightClick) {
    const { kind } = frozen.get(el);
    const box = el.getBoundingClientRect();
    if (box.width < 24 || box.height < 24) return false;
    // Always the menu for video: a player's own buttons would otherwise start it at once.
    if (kind === "video") return true;
    // Animated decorations must not swallow clicks meant for the page.
    if (kind !== "image" && kind !== "banner" && box.width * box.height > innerWidth * innerHeight * 0.6) return false;
    if (rightClick) return true;
    // A button keeps its left click. Right-click still offers the menu.
    if (target.closest("button, input, select, textarea, summary, [role=button]")) return false;
    if (kind === "image" || kind === "banner") return true;
    const control = target.closest(CONTROLS);
    return !(control && el.contains(control)) && getComputedStyle(el).cursor !== "pointer";
  }

  // The frozen thing under the pointer, if a click there should open the menu.
  function frozenAt(event) {
    const rightClick = event.type === "contextmenu" || event.button === 2;
    const target = event.composedPath()[0];
    if (!(target instanceof Element)) return null;
    // A frozen banner is one thing: any click in it is about the whole ad.
    const root = document.documentElement;
    if (frozen.get(root)?.kind === "banner") return clickable(root, target, rightClick) ? root : null;
    const top = overlays.get(target) || target;
    for (const [el, entry] of frozen) {
      if (entry.kind !== "image" && entry.kind !== "video") continue;
      const box = el.getBoundingClientRect();
      if (event.clientX < box.left || event.clientX > box.right ||
          event.clientY < box.top || event.clientY > box.bottom) continue;
      if (partOf(top, el)) return clickable(el, target, rightClick) ? el : null;
    }
    for (const hit of [target, ...document.elementsFromPoint(event.clientX, event.clientY)]) {
      const el = overlays.get(hit) || hit;
      for (let node = el; node; node = node.parentElement) {
        if (frozen.has(node)) return clickable(node, target, rightClick) ? node : null;
      }
      // Look through see-through layers only.
      const style = getComputedStyle(hit);
      if (hit.matches(CONTROLS + ", img, video, canvas, iframe") ||
          style.backgroundColor !== "rgba(0, 0, 0, 0)" || style.backgroundImage !== "none") break;
    }
    return null;
  }

  // ---- Click menu ---------------------------------------------------------

  const tell = (message) => {
    // Throws if the extension was reloaded or removed while this page stayed open.
    try { return chrome.runtime.sendMessage(message).catch(() => {}); } catch { return Promise.resolve(); }
  };

  function closeMenu() {
    menu?.remove();
    menu = null;
  }

  function drawMenu(x, y, link, unfreezeOne) {
    closeMenu();
    const t = (key, sub) => chrome.i18n.getMessage(key, sub);
    menu = document.createElement("div");
    menu.style.cssText = "all:initial;position:fixed;z-index:2147483647;left:0;top:0;";
    const shadow = menu.attachShadow({ mode: "closed" });
    const style = document.createElement("style");
    style.textContent =
      "div{font:13px system-ui,sans-serif;background:#fff;color:#1d1d1f;border:1px solid #c8c8cc;border-radius:8px;" +
      "box-shadow:0 6px 24px rgba(0,0,0,.2);padding:4px;width:max-content;min-width:200px;max-width:300px}" +
      "button{display:block;width:100%;text-align:left;font:inherit;color:inherit;background:none;border:0;" +
      "border-radius:5px;padding:7px 10px;cursor:pointer}" +
      "button:hover,button:focus-visible{background:#e5e7eb}" +
      "p{margin:4px 10px;font-size:11px;color:#6e6e73}" +
      "@media(prefers-color-scheme:dark){div{background:#2b2b2e;color:#f2f2f4;border-color:#48484c}" +
      "button:hover,button:focus-visible{background:#45454a}p{color:#a1a1a6}}";
    const panel = document.createElement("div");
    panel.setAttribute("role", "menu");
    const item = (label, action) => {
      const button = document.createElement("button");
      button.setAttribute("role", "menuitem");
      button.textContent = label;
      button.addEventListener("click", (e) => {
        if (!e.isTrusted) return;
        closeMenu();
        action();
      });
      panel.append(button);
    };
    item("▶ " + t("menuUnfreeze"), unfreezeOne);
    item(t("menuPage"), () => tell({ type: "allowPage" }));
    if (topHost) item(t("menuSite", siteDomain(topHost)), () => tell({ type: "allowSite" }));
    if (link) item(t("menuLink"), () => window.open(link, "_blank", "noopener"));
    const hint = document.createElement("p");
    hint.textContent = t("menuHint");
    panel.append(hint);
    shadow.append(style, panel);
    (document.fullscreenElement || document.documentElement).append(menu);
    const box = panel.getBoundingClientRect();
    menu.style.left = Math.max(4, Math.min(x, innerWidth - box.width - 4)) + "px";
    menu.style.top = Math.max(4, Math.min(y, innerHeight - box.height - 4)) + "px";
    panel.querySelector("button").focus({ preventScroll: true });
  }

  // A menu does not fit in a small frame such as a banner, so the parent page draws it.
  const cramped = () => window !== top && (innerWidth < 320 || innerHeight < 220);

  function openMenu(el, x, y) {
    let node = el === document.documentElement ? null : el;
    while (node && !node.matches("a[href]")) node = parentOf(node);
    const link = node && /^https?:/i.test(node.href) ? node.href : "";
    if (!cramped()) return drawMenu(x, y, link, () => unfreeze(el));
    chosen = el;
    const id = newId();
    // Only the position goes through the page; the link goes through background.js.
    tell({ type: "offer", id, link, token }).then(() => parent.postMessage({ softGrayMenu: { x, y, id } }, "*"));
  }

  // The <iframe> in this document that a message came from.
  function frameOf(source, scope = document) {
    for (const el of scope.querySelectorAll("*")) {
      if (el.contentWindow === source) return el;
      const inner = el.shadowRoot && frameOf(source, el.shadowRoot);
      if (inner) return inner;
    }
    return null;
  }

  listen("message", (event) => {
    const data = event.data;
    if (!on || !data || typeof data !== "object" || (!data.softGrayMenu && !data.softGrayUnfreeze)) return;
    const frame = frameOf(event.source);
    if (!frame) return;
    if (data.softGrayUnfreeze) {
      tell({ type: "claim", id: String(data.softGrayUnfreeze) }).then((offer) => {
        if (offer && frozen.get(document.documentElement)?.kind === "banner") unfreeze(document.documentElement);
      });
      return;
    }
    const { x, y, id } = data.softGrayMenu;
    const box = frame.getBoundingClientRect();
    const at = { x: box.left + frame.clientLeft + Number(x), y: box.top + frame.clientTop + Number(y) };
    if (!Number.isFinite(at.x + at.y)) return;
    if (cramped()) return parent.postMessage({ softGrayMenu: { ...at, id } }, "*");
    tell({ type: "claim", id: String(id) }).then((offer) => {
      if (!offer?.token) return;
      drawMenu(at.x, at.y, offer.link, () => tell({ type: "unfreezeOne", token: offer.token }));
    });
  });

  for (const type of ["pointerdown", "mousedown", "pointerup", "mouseup", "click", "contextmenu"]) {
    listen(type, (event) => {
      if (!event.isTrusted || (menu && event.target === menu)) return;
      if (type === "pointerdown" || type === "contextmenu") closeMenu();
      if (!on) return;
      // Modified and middle clicks keep their usual meaning.
      if (event.metaKey || (event.ctrlKey && type !== "contextmenu") || event.shiftKey || event.altKey || event.button === 1) return;
      const el = frozenAt(event);
      if (!el) {
        if (event.button === 0) gesture = { at: performance.now(), x: event.clientX, y: event.clientY };
        return;
      }
      event.preventDefault();
      event.stopImmediatePropagation();
      if (type === "click" || type === "contextmenu") openMenu(el, event.clientX, event.clientY);
    }, true);
  }
  listen("keydown", (e) => e.key === "Escape" && closeMenu(), true);
  listen("scroll", closeMenu, { capture: true, passive: true });

  chrome.runtime.onMessage.addListener((message, sender, reply) => {
    if (message?.type === "allowPage") allowPage();
    // background.js asks the top page on behalf of a frame added later.
    if (message?.type === "isPageAllowed") reply(pageAllowed);
    if (message?.type === "unfreezeOne" && message.token === token && chosen) unfreeze(chosen);
  });
  listen("keydown", (e) => {
    const focused = e.composedPath()[0];
    if (!e.isTrusted || ![" ", "Enter", "k"].includes(e.key) || !(focused instanceof Element) || focused === document.body) return;
    const box = focused.getBoundingClientRect();
    gesture = { at: performance.now(), x: box.left + box.width / 2, y: box.top + box.height / 2 };
  }, true);
  listen("play", onPlay, true);
  listen("playing", (e) => freezeVideo(e.target), true);
  listen("ratechange", onRate, true);
  listen("load", (e) => e.target.localName === "img" && freezeImage(e.target), true);
  listen("animationstart", () => on && pauseAnimations(document), true);
  listen("resize", queueScan);

  return { set };
})();
