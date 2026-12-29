// Regenerates screenshots 2 and 3 and the promo tile with the real popup: node store-assets/src/shots.js
const fs = require('fs'), path = require('path'), os = require('os'), { execFileSync } = require('child_process');
const root = path.join(__dirname, '..', '..');
const read = (f) => fs.readFileSync(path.join(root, f), 'utf8');
const attr = (s) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;');

function popup(settings) {
  const messages = read('_locales/en/messages.json');
  const stub = `<script>window.chrome={i18n:{getMessage:(k,s)=>((${messages}[k]||{}).message||'').replace('$1',s)},tabs:{query:async()=>[]},storage:{sync:{get:async()=>(${JSON.stringify(settings)})}},runtime:{sendMessage(){},getManifest:()=>(${read('manifest.json')})}};</script>`;
  const html = read('popup.html').replace('<script src="site.js"></script>', '')
    .replace('<script src="popup.js"></script>', () => stub + '<script>' + read('popup.js') + '</script>');
  return `<iframe class="real" srcdoc="${attr(html)}" onload="this.style.height=this.contentDocument.documentElement.getBoundingClientRect().height+14+'px'"></iframe>`;
}

function shoot(html, out, width, height) {
  const tmp = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'shot-')), 'page.html');
  fs.writeFileSync(tmp, html);
  execFileSync('/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', ['--headless=new', '--use-mock-keychain', '--hide-scrollbars',
    '--force-device-scale-factor=1', `--window-size=${width},${height}`, '--virtual-time-budget=3000', '--screenshot=' + path.join(root, 'store-assets', out), 'file://' + tmp], { stdio: 'ignore' });
  console.log(out);
}

const frame = 'iframe.real{position:absolute;width:284px;border:0;border-radius:10px;background:#fff;box-shadow:0 8px 30px rgba(0,0,0,.28);transform-origin:top right}';
// shot1.html's "after" half holds the sample article.
const article = read('store-assets/src/shot1.html').split('<div style="padding-top:36px">')[2].replace(/<\/div><\/div>\s*$/, '');
const page = (bg, extra) => `<!doctype html><meta charset="utf-8"><style>${read('store-assets/src/common.css')}${frame}</style>
<body class="gray" style="width:1280px;height:800px;background:${bg};position:relative;overflow:hidden">
<style>.gray .card,.gray td,.gray th{background:${bg}}</style>
<div style="width:540px;padding-top:30px;zoom:1.25">${article}</div>${extra}`;
const place = (html) => `<div style="position:absolute;right:60px;top:44px;width:284px;transform:scale(1.35);transform-origin:top right">${html}</div>`;

shoot(page('#e5e7eb', place(popup({ freeze: true }))), 'screenshot-2-settings-popup.png', 1280, 800);
shoot(page('#dfe9d8', place(popup({ color: '#dfe9d8' })) + '<div class="tag" style="left:40px;top:740px;font-size:20px">Pick any color you like</div>'), 'screenshot-3-custom-color.png', 1280, 800);
shoot(`<!doctype html><meta charset="utf-8"><style>${read('store-assets/src/common.css')}${frame}</style>
<body style="width:440px;height:280px;background:linear-gradient(135deg,#f3f4f6,#cfd3da);position:relative;overflow:hidden">
<div style="position:absolute;left:22px;top:30px;width:180px"><img src="file://${root}/icon128.png" alt="" style="width:64px;height:64px;margin:0 0 10px -4px;display:block"><div style="font-size:30px;font-weight:700;line-height:1.15">Soft Gray</div><div style="margin-top:6px;font-size:17px;font-weight:600;line-height:1.3;color:#374151">Reduce Glare and Animations</div><div style="margin-top:12px;font-size:13px;line-height:1.4;color:#374151">Softer pages. Calmer motion.</div></div>
<div style="position:absolute;left:214px;top:22px;width:284px;transform:scale(.72);transform-origin:top left">${popup({ freeze: true })}</div>`, 'promo-tile-440x280.png', 440, 280);
