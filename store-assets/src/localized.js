// Regenerates the localized store screenshots: node store-assets/src/localized.js
// A translated sample page, recolored gray, beside the extension's real popup.
const fs = require('fs'), path = require('path'), os = require('os'), { execFileSync } = require('child_process');
const root = path.join(__dirname, '..', '..');
const read = (f) => fs.readFileSync(path.join(root, f), 'utf8');

// title, meta, paragraph 1, quote label, quote, paragraph 2, table rows (header first)
const L = {
  es: ['Una lectura tranquila', 'Artículo largo · 6 min', 'Las pantallas muy blancas pueden resultar agresivas, sobre todo en una sala muy iluminada o al final del día. Un fondo más suave reduce el brillo y el texto se sigue leyendo con nitidez.', 'Cita.', 'Pequeños cambios de contraste hacen mucho más cómodas las lecturas largas.', 'Las tablas, paneles y tarjetas blancos también cambian de color, así no quedan manchas brillantes.', [['Tarea', 'Estado', 'Responsable'], ['Borrador', 'Hecho', 'Ana'], ['Revisión', 'En curso', 'Luis'], ['Publicación', 'Pendiente', 'Eva']]],
  fr: ['Une lecture au calme', 'Article long · 6 min', 'Les écrans d’un blanc éclatant peuvent fatiguer, surtout dans une pièce très éclairée ou en fin de journée. Un fond plus doux réduit l’éblouissement et le texte reste bien net.', 'Citation.', 'De petits changements de contraste rendent les longues lectures bien plus confortables.', 'Les tableaux, panneaux et cartes blancs sont aussi recolorés : plus de zones éblouissantes.', [['Tâche', 'État', 'Responsable'], ['Brouillon', 'Terminé', 'Léa'], ['Relecture', 'En cours', 'Hugo'], ['Publication', 'À faire', 'Inès']]],
  de: ['Eine ruhige Lektüre', 'Langer Artikel · 6 Min.', 'Grellweiße Bildschirme können anstrengend sein, besonders in hellen Räumen oder spät am Tag. Ein weicherer Hintergrund verringert die Blendung, und der Text bleibt gut lesbar.', 'Zitat.', 'Kleine Änderungen am Kontrast machen langes Lesen deutlich angenehmer.', 'Auch weiße Tabellen, Flächen und Karten werden umgefärbt, sodass keine hellen Flecken bleiben.', [['Aufgabe', 'Status', 'Zuständig'], ['Entwurf', 'Fertig', 'Mia'], ['Prüfung', 'Läuft', 'Jonas'], ['Veröffentlichung', 'Offen', 'Lena']]],
  pt_BR: ['Uma leitura tranquila', 'Artigo longo · 6 min', 'Telas muito brancas podem cansar, principalmente em ambientes claros ou no fim do dia. Um fundo mais suave reduz o brilho e o texto continua nítido.', 'Destaque.', 'Pequenas mudanças de contraste deixam leituras longas bem mais confortáveis.', 'Tabelas, painéis e cartões brancos também mudam de cor, sem manchas claras sobrando.', [['Tarefa', 'Status', 'Responsável'], ['Rascunho', 'Pronto', 'Ana'], ['Revisão', 'Em andamento', 'Bruno'], ['Publicação', 'Pendente', 'Carla']]],
  pt_PT: ['Uma leitura tranquila', 'Artigo longo · 6 min', 'Os ecrãs muito brancos podem cansar, sobretudo em salas muito iluminadas ou ao fim do dia. Um fundo mais suave reduz o brilho e o texto mantém-se nítido.', 'Destaque.', 'Pequenas mudanças de contraste tornam as leituras longas muito mais confortáveis.', 'As tabelas, os painéis e os cartões brancos também mudam de cor, sem zonas claras a sobrar.', [['Tarefa', 'Estado', 'Responsável'], ['Rascunho', 'Concluído', 'Ana'], ['Revisão', 'Em curso', 'Rui'], ['Publicação', 'Pendente', 'Inês']]],
  vi: ['Buổi đọc yên tĩnh', 'Bài dài · 6 phút đọc', 'Màn hình trắng chói có thể gây khó chịu, nhất là trong phòng nhiều ánh sáng hoặc vào cuối ngày. Nền dịu hơn giúp giảm chói mà chữ vẫn rõ nét.', 'Trích dẫn.', 'Thay đổi nhỏ về độ tương phản giúp việc đọc lâu dễ chịu hơn nhiều.', 'Bảng, khung và thẻ màu trắng cũng được đổi màu, không còn những mảng sáng chói.', [['Công việc', 'Trạng thái', 'Phụ trách'], ['Bản nháp', 'Xong', 'An'], ['Duyệt', 'Đang làm', 'Bình'], ['Xuất bản', 'Chờ', 'Chi']]],
  ja: ['静かな朝の読書', '長文記事・6分で読めます', '真っ白な画面は、明るい部屋や一日の終わりにはまぶしく感じることがあります。背景をやわらかくすると、文字のくっきりさはそのままに、まぶしさが和らぎます。', '引用', 'コントラストを少し変えるだけで、長時間の読書がぐっと快適になります。', '白い表やパネル、カードの色も変わるので、まぶしい部分が残りません。', [['作業', '状況', '担当'], ['下書き', '完了', '佐藤'], ['確認', '進行中', '鈴木'], ['公開', '未着手', '田中']]],
  ko: ['조용한 아침 읽을거리', '긴 글 · 6분 분량', '새하얀 화면은 밝은 방이나 늦은 시간에 눈부시게 느껴질 수 있습니다. 배경을 부드럽게 하면 글자는 선명한 채로 눈부심이 줄어듭니다.', '인용.', '대비를 조금만 바꿔도 긴 글을 훨씬 편안하게 읽을 수 있습니다.', '흰색 표와 패널, 카드도 함께 바뀌어 눈부신 부분이 남지 않습니다.', [['작업', '상태', '담당'], ['초안', '완료', '지민'], ['검토', '진행 중', '서준'], ['게시', '대기', '하윤']]],
  zh_CN: ['清晨慢读', '长文 · 阅读约 6 分钟', '刺眼的白色屏幕容易让人不适，尤其是在明亮的房间里或一天将尽的时候。更柔和的背景能减轻眩光，文字依然清晰。', '摘录：', '对比度的小小改变，能让长时间阅读舒服很多。', '白色的表格、面板和卡片也会一并变色，不会留下刺眼的亮块。', [['事项', '状态', '负责人'], ['草稿', '已完成', '小王'], ['审阅', '进行中', '小李'], ['发布', '待处理', '小张']]],
  zh_TW: ['清晨慢讀', '長文 · 閱讀約 6 分鐘', '刺眼的白色螢幕容易讓人不舒服，尤其是在明亮的房間裡或一天將盡的時候。柔和一點的背景能減少眩光，文字依然清晰。', '摘錄：', '對比度的小小改變，就能讓長時間閱讀舒適許多。', '白色的表格、面板和卡片也會一併變色，不會留下刺眼的亮塊。', [['事項', '狀態', '負責人'], ['草稿', '已完成', '小王'], ['審閱', '進行中', '小李'], ['發布', '待處理', '小張']]],
};

const chromeStub = (messages) => `<script>window.chrome={i18n:{getMessage:(k,s)=>((${JSON.stringify(messages)}[k]||{}).message||'').replace('$1',s)},tabs:{query:async()=>[]},storage:{sync:{get:async()=>({})},onChanged:{addListener(){}}},runtime:{sendMessage(){},getManifest:()=>(${read('manifest.json')})}};</script>`;
for (const [locale, [title, meta, p1, label, quote, p2, rows]] of Object.entries(L)) {
  const messages = JSON.parse(read(`_locales/${locale}/messages.json`));
  const popup = read('popup.html').replace('<script src="site.js"></script>', '').replace('<script src="popup.js"></script>', () => chromeStub(messages) + '<script>' + read('popup.js') + '</script>');
  const lang = messages.langCode.message;
  const html = `<!doctype html><html lang="${lang}"><meta charset="utf-8"><style>
*{box-sizing:border-box}body{margin:0;width:1280px;height:800px;overflow:hidden;position:relative;background:#e5e7eb;color:#1f2328;font-family:-apple-system,system-ui,sans-serif}
article{width:680px;padding:56px 0 0 60px;line-height:1.6;font-size:18px}h1{font-size:38px;line-height:1.25;margin:0 0 6px}.meta{color:#666;font-size:15px}
.card{border:1px solid #c5cad1;border-radius:8px;padding:14px 16px}table{border-collapse:collapse;width:100%;font-size:16px}td,th{border:1px solid #c5cad1;padding:8px 12px;text-align:left}
iframe{position:absolute;right:60px;top:56px;width:284px;height:420px;border:0;border-radius:10px;background:#fff;box-shadow:0 8px 30px rgba(0,0,0,.28);zoom:1.5}:lang(ko){word-break:keep-all}</style>
<article><h1>${title}</h1><div class="meta">${meta}</div><p>${p1}</p><p class="card"><b>${label}</b> ${quote}</p><p>${p2}</p>
<table>${rows.map((r, i) => '<tr>' + r.map((c) => (i ? `<td>${c}</td>` : `<th>${c}</th>`)).join('') + '</tr>').join('')}</table></article>
<iframe srcdoc="${popup.replace(/&/g, '&amp;').replace(/"/g, '&quot;')}" onload="this.style.height=this.contentDocument.documentElement.getBoundingClientRect().height+14+'px'"></iframe>`;
  const tmp = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'shot-')), 'page.html');
  fs.writeFileSync(tmp, html);
  const dir = path.join(root, 'store-assets', 'localized', locale);
  fs.mkdirSync(dir, { recursive: true });
  execFileSync('/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', ['--headless=new', '--hide-scrollbars', '--force-device-scale-factor=1',
    '--window-size=1280,800', '--virtual-time-budget=3000', '--screenshot=' + path.join(dir, `screenshot-${locale}.png`), 'file://' + tmp], { stdio: 'ignore' });
  console.log(locale);
}
