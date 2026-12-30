// Regenerates screenshot 5 (the click menu) from the extension itself: node store-assets/src/menu.mjs
// Needs Chrome for Testing, since branded Chrome no longer loads unpacked extensions from the
// command line. Set CHROME to its path.
import { spawn } from "node:child_process";
import { createServer } from "node:http";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { homedir, tmpdir } from "node:os";
import { join } from "node:path";

const root = join(import.meta.dirname, "..", "..");
const chromePath = process.env.CHROME || join(homedir(), ".cache/puppeteer/chrome/mac_arm-158.0.8127.91/chrome-mac-arm64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing");
const PAGE = `<!doctype html><meta charset="utf-8"><style>
body{margin:0;background:#fff;color:#1f2328;font-family:-apple-system,system-ui,sans-serif;width:1280px;height:800px;overflow:hidden;position:relative}
article{width:640px;padding:56px 0 0 60px;line-height:1.6;font-size:18px}h1{font:38px/1.25 Georgia,serif;margin:0 0 12px}
#ad{position:absolute;left:780px;top:120px;width:420px;height:350px;border-radius:12px;overflow:hidden;background:#7c3aed}
.blob{position:absolute;border-radius:50%;animation:spin 3s linear infinite}
@keyframes spin{to{transform:rotate(360deg)}}
.words{position:absolute;left:0;right:0;top:36px;text-align:center;color:#fff;font-size:46px;font-weight:800}</style>
<article><h1>A Quiet Morning Read</h1><p>Bright white screens can feel harsh, and things that keep moving beside the text make it hard to concentrate.</p>
<p>A softer background reduces glare. A frozen animation stays out of the way until you decide you want to see it.</p></article>
<div id="ad"><div class="blob" style="left:40px;top:150px;width:150px;height:150px;background:#f59e0b"></div>
<div class="blob" style="left:250px;top:200px;width:110px;height:110px;background:#10b981"></div><div class="words">FLASH SALE!</div></div>`;

const server = createServer((q, r) => r.writeHead(200, { "Content-Type": "text/html; charset=utf-8" }).end(PAGE)).listen(8793, "127.0.0.1");
const profile = mkdtempSync(join(tmpdir(), "menu-"));
const chrome = spawn(chromePath, ["--headless=new", "--use-mock-keychain", "--no-first-run", "--hide-scrollbars", "--remote-debugging-port=9348",
  `--user-data-dir=${profile}`, `--load-extension=${root}`, `--disable-extensions-except=${root}`, "--lang=en-US",
  "--host-resolver-rules=MAP example.com 127.0.0.1", "--window-size=1280,800", "about:blank"], { stdio: "ignore" });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let ws, id = 0;
const waiting = new Map();
const send = (method, params = {}, sessionId) => new Promise((res, rej) => {
  waiting.set(++id, { res, rej });
  ws.send(JSON.stringify({ id, method, params, sessionId }));
});
const evaluate = async (expression, s) => (await send("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true }, s)).result.value;
const attach = async (targetId) => (await send("Target.attachToTarget", { targetId, flatten: true })).sessionId;

try {
  let info;
  for (let i = 0; i < 50 && !info; i++) {
    await sleep(200);
    info = await fetch("http://127.0.0.1:9348/json/version").then((r) => r.json()).catch(() => null);
  }
  ws = new WebSocket(info.webSocketDebuggerUrl);
  await new Promise((r) => (ws.onopen = r));
  ws.onmessage = (e) => {
    const m = JSON.parse(e.data);
    if (m.id) m.error ? waiting.get(m.id).rej(new Error(m.error.message)) : waiting.get(m.id).res(m.result);
  };
  await sleep(1000);
  const page = await attach((await send("Target.createTarget", { url: "about:blank" })).targetId);
  await send("Emulation.setDeviceMetricsOverride", { width: 1280, height: 800, deviceScaleFactor: 1, mobile: false }, page);
  await send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-color-scheme", value: "light" }] }, page);
  // Turn freezing on through the extension's own service worker.
  let worker;
  for (const t of (await send("Target.getTargets")).targetInfos.filter((t) => t.type === "service_worker")) {
    const s = await attach(t.targetId);
    if (await evaluate("chrome.runtime.getManifest().default_locale === 'en' && !!chrome.storage", s)) worker = s;
  }
  await evaluate("chrome.storage.sync.set({ freeze: true })", worker);
  await send("Page.navigate", { url: "http://example.com:8793/" }, page);
  await sleep(3000);
  for (const type of ["mousePressed", "mouseReleased"]) {
    await send("Input.dispatchMouseEvent", { type, x: 950, y: 330, button: "left", clickCount: 1 }, page);
  }
  await sleep(800);
  writeFileSync(join(root, "store-assets", "screenshot-5-click-menu.png"), Buffer.from((await send("Page.captureScreenshot", {}, page)).data, "base64"));
  console.log("screenshot-5-click-menu.png");
} finally {
  chrome.kill();
  server.close();
  await sleep(500);
  rmSync(profile, { recursive: true, force: true });
  process.exit();
}
