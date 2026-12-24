// Regenerates the languages screenshot from the popup's real text: node store-assets/src/languages.js
const fs = require('fs'), path = require('path'), os = require('os'), { execFileSync } = require('child_process');
const root = path.join(__dirname, '..', '..');
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');
function shoot(html, out) {
  const tmp = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'shot-')), 'page.html');
  fs.writeFileSync(tmp, html);
  execFileSync('/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', ['--headless=new', '--hide-scrollbars',
    '--force-device-scale-factor=1', '--window-size=1280,800', '--screenshot=' + out, 'file://' + tmp], { stdio: 'ignore' });
  console.log(out);
}
const page = (bg, fg, title, sub, cards, css) => `<!doctype html><meta charset="utf-8"><style>
*{box-sizing:border-box;margin:0;padding:0}body{width:1280px;height:800px;overflow:hidden;background:${bg};color:${fg};font-family:-apple-system,system-ui,sans-serif;text-align:center}
h1{font-size:40px;padding-top:34px}p.sub{font-size:19px;opacity:.75;margin-top:8px}.grid{display:grid;grid-template-columns:repeat(4,288px);gap:20px;justify-content:center;margin-top:30px;text-align:left}
:lang(ko){word-break:keep-all}${css}</style><h1>${title}</h1><p class="sub">${sub}</p><div class="grid">${cards}</div>`;
const SHOWN = [['es', 'Español'], ['de', 'Deutsch'], ['fr', 'Français'], ['pt_BR', 'Português'], ['ja', '日本語'], ['ko', '한국어'], ['zh_CN', '中文'], ['vi', 'Tiếng Việt']];
const cards = SHOWN.map(([key, label]) => {
  const m = JSON.parse(fs.readFileSync(path.join(root, '_locales', key, 'messages.json'), 'utf8'));
  const t = (k) => esc(m[k].message);
  return `<div class="card" lang="${t('langCode')}"><div class="name">${label}</div><label>☑ ${t('enabled')}</label>
<label>${t('replacementColor')}</label><div class="sw"></div><label>${t('thresholdLabel')} 245</label><input type="range" min="180" max="255" value="245">
<small>${t('thresholdHelp')}</small><button>${t('reset')}</button></div>`;
}).join('');
shoot(page('#e5e7eb', '#1f2328', 'Available in your language', 'English plus Spanish, German, French, Portuguese, Japanese, Korean, Chinese and Vietnamese', cards,
  `.card{background:#fff;border-radius:12px;box-shadow:0 8px 24px rgba(0,0,0,.18);padding:16px;height:308px;display:flex;flex-direction:column;gap:8px;font-size:13px}.name{font-size:17px;font-weight:700}
label{font-weight:600}.sw{width:34px;height:22px;flex:none;border:1px solid #bbb;border-radius:4px;background:#e5e7eb}input{width:100%;accent-color:#6b7280}small{color:#666;font-size:11.5px;line-height:1.35}button{margin-top:auto;align-self:flex-start;font-size:13px;padding:3px 10px}`),
  path.join(root, 'store-assets', 'screenshot-4-languages.png'));
