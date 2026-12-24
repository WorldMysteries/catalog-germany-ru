// Генератор статических страниц «Гипериона».
// Читает content/de.json (оригинал) и content/ru/*.txt (перевод),
// пишет index.html (корень) и public/*.html + public/assets/toc.js
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const pub = path.join(root, 'public');
const de = JSON.parse(fs.readFileSync(path.join(root, 'content/de.json'), 'utf8'));

// ---------- русский текст ----------
const ru = {};
const ruDir = path.join(root, 'content/ru');
for (const f of fs.readdirSync(ruDir).filter((f) => f.endsWith('.txt')).sort()) {
  const src = fs.readFileSync(path.join(ruDir, f), 'utf8').replace(/\r/g, '');
  const parts = src.split(/^=== (\d+\+?)\s*$/m);
  for (let i = 1; i < parts.length; i += 2) { const k = Number(parts[i].replace("+", "")); const t = parts[i + 1].trim(); ru[k] = parts[i].endsWith("+") ? (ru[k] || "") + "\n\n" + t : t; }
}

const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const inline = (s) => esc(s).replace(/\*([^*]+)\*/g, '<em>$1</em>');

function ruToHtml(txt) {
  return txt
    .split(/\n\s*\n/)
    .map((b) => b.trim())
    .filter(Boolean)
    .map((b) => {
      if (b === '***') return '<p class="sep" aria-hidden="true">✦</p>';
      if (b.startsWith('> ')) {
        const lines = b.split('\n').map((l) => inline(l.replace(/^>\s?/, '')));
        return `<p class="verse">${lines.join('<br>')}</p>`;
      }
      if (b.startsWith('@ ')) return `<p class="epigraph">${inline(b.slice(2))}</p>`;
      return `<p>${inline(b).replace(/\n/g, ' ')}</p>`;
    })
    .join('\n');
}

function deClean(h) {
  return h
    .replace(/<h[12]>.*?<\/h[12]>/g, '')
    .replace(/<span class="em">(.*?)<\/span>/g, '<em>$1</em>')
    .replace(/ class="(initial|center|centerbig|right)"/g, (m, c) => (c === 'initial' ? '' : ` class="${c}"`))
    .replace(/<p class="centerbig">/g, '<p class="epigraph">');
}
const plain = (h) => h.replace(/<br\s*\/?>/g, ' ').replace(/<[^>]+>/g, '').replace(/&#39;/g, '’').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();

// ---------- структура ----------
const books = [
  { id: 'pre', vol: 'Том первый', book: 'Предисловие', from: 2, to: 2 },
  { id: 'v1b1', vol: 'Том первый', book: 'Книга первая', from: 3, to: 14 },
  { id: 'v1b2', vol: 'Том первый', book: 'Книга вторая', from: 15, to: 34 },
  { id: 'v2b1', vol: 'Том второй', book: 'Книга первая', from: 35, to: 56 },
  { id: 'v2b2', vol: 'Том второй', book: 'Книга вторая', from: 57, to: 68 },
];
const roman = (n) => {
  const m = [[10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I']];
  let r = '';
  for (const [v, s] of m) while (n >= v) { r += s; n -= v; }
  // 20+ → XX, XXI...
  return r;
};
const romanBig = (n) => (n >= 20 ? 'XX' + roman(n - 20) : roman(n));

const ruTitle = (t) => {
  if (/Diotima an Hyperion/.test(t)) return 'Диотима — Гипериону';
  if (/Hyperion an Diotima/.test(t)) return 'Гиперион — Диотиме';
  if (/Fortsetzung/.test(t)) return 'Продолжение';
  return 'Гиперион — Беллармину';
};

const chapters = [];
for (const b of books) {
  let k = 0;
  for (let n = b.from; n <= b.to; n++) {
    const c = de.find((x) => x.n === n);
    k++;
    const isPre = b.id === 'pre';
    const idx = n - 2;
    const slug = isPre ? 'predislovie' : `letter-${String(idx).padStart(2, '0')}`;
    const hasRu = !!ru[n];
    const firstP = (h) => h.replace(/<p>/, '<p class="first">');
    const deHtml = firstP(deClean(c.html));
    const ruHtml = hasRu ? firstP(ruToHtml(ru[n])) : null;
    const textLen = plain(hasRu ? ruHtml : deHtml).length;
    const snippetSrc = plain(hasRu ? ruHtml : deHtml.replace(/<p class="(epigraph|center|right)">.*?<\/p>/g, ''));
    let snippet = snippetSrc.slice(0, 130);
    if (snippetSrc.length > 130) snippet = snippet.replace(/\s+\S*$/, '') + '…';
    chapters.push({
      n, slug, file: `${slug}.html`, book: b, isPre,
      num: isPre ? null : k,
      numLabel: isPre ? 'Предисловие' : `Письмо ${romanBig(k)}`,
      title: isPre ? 'Предисловие' : ruTitle(c.title),
      lang: hasRu ? 'ru' : 'de',
      mins: Math.max(1, Math.round(textLen / (hasRu ? 1100 : 1300))),
      snippet, deHtml, ruHtml,
    });
  }
}
const total = chapters.length;
const translated = chapters.filter((c) => c.lang === 'ru').length;
const translatedChars = chapters.filter((c) => c.lang === 'ru').length;

// ---------- общие куски ----------
const FONTS = `<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin><link href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,500;0,600;0,700;1,500&family=Literata:ital,opsz,wght@0,7..72,400;0,7..72,500;1,7..72,400&family=Inter:wght@400;500;600&display=swap" rel="stylesheet">`;
const EARLY = `<script>(function(){try{var s=JSON.parse(localStorage.getItem('hyp:settings')||'{}');var d=document.documentElement;d.dataset.theme=s.theme||(matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light');d.style.setProperty('--fs',(s.size||20)+'px');d.style.setProperty('--lh',s.lh||1.7);d.style.setProperty('--measure',(s.width||680)+'px');d.dataset.font=s.font||'serif';}catch(e){}})();</script>`;
const ICON = {
  menu: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M4 7h16M4 12h16M4 17h10"/></svg>',
  aa: '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 18 8 6l5 12M5 14h6"/><path d="M15 18l3.2-8L21 18M16 15.5h4.4"/></svg>',
  home: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 11 12 4l8 7"/><path d="M6 10v10h12V10"/></svg>',
};
const meander = `<svg class="meander" viewBox="0 0 240 16" preserveAspectRatio="none" aria-hidden="true"><defs><pattern id="mp" width="32" height="16" patternUnits="userSpaceOnUse"><path d="M0 15V1h14v10H6V5h4v2" fill="none" stroke="currentColor" stroke-width="1.5"/><path d="M16 15h16" fill="none" stroke="currentColor" stroke-width="1.5"/></pattern></defs><rect width="240" height="16" fill="url(#mp)"/></svg>`;

const topbar = (title, withTools = true) => `
<header class="bar" id="bar">
  <div class="bar-in">
    <button class="icon-btn" id="btn-toc" aria-label="Оглавление" title="Оглавление (T)">${ICON.menu}</button>
    <a class="brand" href="index.html"><span>Гиперион</span><small>Ф. Гёльдерлин</small></a>
    <div class="bar-title" id="bar-title">${esc(title || '')}</div>
    <div class="bar-tools">
      ${withTools ? `<button class="icon-btn" id="btn-settings" aria-label="Настройки чтения" title="Настройки чтения">${ICON.aa}</button>` : ''}
    </div>
  </div>
  <div class="progress" id="progress"><i></i></div>
</header>
<div class="scrim" id="scrim"></div>
<aside class="drawer" id="toc" aria-label="Оглавление" aria-hidden="true">
  <div class="drawer-head"><strong>Оглавление</strong><button class="icon-btn" id="toc-close" aria-label="Закрыть">✕</button></div>
  <div class="drawer-body" id="toc-body"></div>
  <div class="drawer-foot"><a href="index.html">На главную</a> · <a href="contents.html">Полное оглавление</a> · <a href="about-novel.html">О романе</a> · <a href="about-author.html">Об авторе</a></div>
</aside>
<div class="panel" id="settings" hidden>
  <div class="row"><span>Тема</span>
    <div class="seg" data-key="theme">
      <button data-v="light" aria-label="Светлая">Светлая</button><button data-v="sepia">Сепия</button><button data-v="dark">Тёмная</button>
    </div></div>
  <div class="row"><span>Размер текста</span>
    <div class="stepper"><button data-act="size-" aria-label="Меньше">А−</button><output id="o-size"></output><button data-act="size+" aria-label="Больше">А+</button></div></div>
  <div class="row"><span>Шрифт</span>
    <div class="seg" data-key="font"><button data-v="serif">С засечками</button><button data-v="sans">Без засечек</button></div></div>
  <div class="row"><span>Межстрочный интервал</span>
    <div class="seg" data-key="lh"><button data-v="1.5">Плотный</button><button data-v="1.7">Обычный</button><button data-v="1.95">Свободный</button></div></div>
  <div class="row"><span>Ширина колонки</span>
    <div class="seg" data-key="width"><button data-v="560">Узкая</button><button data-v="680">Средняя</button><button data-v="820">Широкая</button></div></div>
</div>
<div class="toast" id="toast" role="status" hidden></div>`;

const footer = `
<footer class="foot">
  ${meander}
  <p><a href="index.html">Гиперион, или Отшельник в Греции</a> · Фридрих Гёльдерлин</p>
  <p class="muted"><a href="contents.html">Оглавление</a> · <a href="about-novel.html">О романе</a> · <a href="about-author.html">Об авторе</a> · <a href="about-edition.html">Об этом издании</a></p>
</footer>`;

const head = (title, desc, extra = '') => `<!doctype html>
<html lang="ru" data-theme="light">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
<meta name="theme-color" content="#f7f3ea">
${EARLY}
${FONTS}
<link rel="stylesheet" href="assets/style.css">
${extra}
</head>`;

// ---------- страницы глав ----------
function chapterPage(c, i) {
  const prev = chapters[i - 1];
  const next = chapters[i + 1];
  const eyebrow = `${c.book.vol} · ${c.book.book}`;
  const hasRu = c.lang === 'ru';
  const epiLat = c.isPre
    ? `<p class="epigraph lat">Non coerceri maximo, contineri minimo, divinum est.</p>`
    : '';
  const firstOfBook = !c.isPre && c.num === 1;
  const volOpener = c.n === 35 ? `<p class="epigraph greek">μὴ φῦναι τὸν ἅπαντα νικᾷ λόγον· τὸ δ’, ἐπεὶ φανῇ,<br>βῆναι κεῖθεν ὅθεν περ ἥκει πολὺ δεύτερον ὡς τάχιστα.<br><small>Софокл</small></p>` : '';
  const body = hasRu
    ? `<div class="text" id="text-ru" lang="ru">${c.isPre ? epiLat : ''}${c.ruHtml}</div>
       <div class="text de" id="text-de" lang="de" hidden>${c.deHtml}</div>`
    : `<div class="note" role="note"><strong>Перевод этого письма ещё готовится.</strong> Пока здесь — немецкий оригинал (издание 1797–1799 гг.). Загляните в <a href="contents.html">оглавление</a>: в нём отмечены письма, уже доступные на русском.</div>
       <div class="text de" id="text-de" lang="de">${c.deHtml}</div>`;
  const langSwitch = hasRu
    ? `<div class="seg lang" id="lang-switch" role="group" aria-label="Язык текста"><button data-v="ru" class="on">Перевод</button><button data-v="de">Оригинал</button></div>`
    : `<span class="chip">Оригинал · нем.</span>`;
  return `${head(`${c.numLabel}. ${c.title} — Гиперион, Гёльдерлин`, c.snippet)}
<body data-slug="${c.slug}" data-title="${esc(c.numLabel + (c.isPre ? '' : ' · ' + c.title))}" data-lang="${c.lang}">
${topbar(c.isPre ? 'Предисловие' : `${c.numLabel} · ${c.title}`)}
<main class="reader">
  <header class="ch-head">
    <p class="eyebrow">${eyebrow}</p>
    <h1>${c.isPre ? 'Предисловие' : c.numLabel}</h1>
    ${c.isPre ? '' : `<p class="sub">${c.title}</p>`}
    <div class="meta"><span>≈ ${c.mins} мин чтения</span>${langSwitch}</div>
  </header>
  ${firstOfBook ? `<p class="book-opener">${c.book.vol}. ${c.book.book}</p>` : ''}
  ${volOpener}
  <article class="prose" id="prose">
  ${body}
  </article>
  <div class="end-mark">${meander}</div>
  <nav class="pager" aria-label="Навигация по главам">
    ${prev ? `<a class="prev" href="${prev.file}" rel="prev"><small>← Назад</small><span>${prev.numLabel}${prev.isPre ? '' : ' · ' + prev.title}</span></a>` : '<a class="prev" href="index.html"><small>← Назад</small><span>На главную</span></a>'}
    ${next ? `<a class="next" href="${next.file}" rel="next"><small>Далее →</small><span>${next.numLabel} · ${next.title}</span></a>` : '<a class="next" href="contents.html"><small>Конец</small><span>К оглавлению</span></a>'}
  </nav>
</main>
${footer}
<script src="assets/toc.js"></script>
<script src="assets/reader.js"></script>
</body>
</html>
`;
}

// ---------- оглавление ----------
function contentsBlock() {
  let out = '';
  let curVol = '';
  for (const b of books) {
    const list = chapters.filter((c) => c.book === b);
    if (b.vol !== curVol && b.id !== 'pre') { curVol = b.vol; out += `<h2 class="vol">${b.vol}</h2>`; }
    if (b.id === 'pre') out += `<h2 class="vol">Начало</h2>`;
    out += `<section class="book"><h3>${b.id === 'pre' ? 'Предисловие автора' : b.book}</h3><ol class="toc-list">`;
    for (const c of list) {
      out += `<li data-slug="${c.slug}"><a href="${c.file}"><span class="n">${c.isPre ? '❦' : romanBig(c.num)}</span><span class="t"><b>${c.isPre ? 'Предисловие' : c.title}</b><em>${esc(c.snippet)}</em></span><span class="s"><i class="badge ${c.lang}">${c.lang === 'ru' ? 'рус.' : 'нем.'}</i><i class="read" aria-hidden="true">✓</i></span></a></li>`;
    }
    out += `</ol></section>`;
  }
  return out;
}

function contentsPage() {
  return `${head('Оглавление — Гиперион, Гёльдерлин', 'Оглавление романа «Гиперион, или Отшельник в Греции»')}
<body data-slug="contents" data-page="plain">
${topbar('Оглавление', true)}
<main class="page">
  <header class="page-head"><p class="eyebrow">Фридрих Гёльдерлин</p><h1>Оглавление</h1>
  <p class="lead">Роман состоит из двух томов, каждый из которых делится на две книги. Рядом с письмом отмечено, на каком языке доступен текст: <i class="badge ru">рус.</i> — перевод, <i class="badge de">нем.</i> — пока только оригинал. Прочитанные письма отмечаются галочкой.</p>
  <p class="stat">Переведено писем: <b>${translated}</b> из ${total}</p></header>
  ${contentsBlock()}
</main>
${footer}
<script src="assets/toc.js"></script>
<script src="assets/reader.js"></script>
</body></html>
`;
}

// ---------- статические страницы ----------
function plainPage(slug, title, eyebrow, h1, bodyHtml, desc) {
  return `${head(`${title} — Гиперион, Гёльдерлин`, desc)}
<body data-slug="${slug}" data-page="plain">
${topbar(title, true)}
<main class="page">
  <header class="page-head"><p class="eyebrow">${eyebrow}</p><h1>${h1}</h1></header>
  <article class="prose">${bodyHtml}</article>
  <p class="back"><a class="btn" href="index.html">← На главную</a> <a class="btn ghost" href="contents.html">Оглавление</a></p>
</main>
${footer}
<script src="assets/toc.js"></script>
<script src="assets/reader.js"></script>
</body></html>
`;
}

const aboutAuthor = `
<p>Иоганн Христиан Фридрих Гёльдерлин родился 20 марта 1770 года в Лауффене-на-Неккаре, в Швабии. Отец умер, когда мальчику было два года, а вскоре не стало и отчима; мать, мечтавшая видеть сына пастором, определила его в монастырские школы, а затем — в Тюбингенский евангелический стифт (семинарию), где он учился с 1788 по 1793 год. Здесь он подружился с будущими философами Гегелем и Шеллингом, и все трое жили идеями Руссо, Канта и Французской революции.</p>
<p>Священником Гёльдерлин не стал. Он выбрал неверный для того времени заработок — должность домашнего учителя — и поэзию. Первые стихи и «Фрагмент Гипериона» появились в 1793–1794 годах; в Йене он слушал Фихте и встретился с Шиллером, который помогал молодому автору, но остался далёк от его пути.</p>
<h2>Диотима</h2>
<p>В 1796 году Гёльдерлин стал домашним учителем в семье франкфуртского банкира Гонтара. Его встреча с хозяйкой дома, Сюзеттой Гонтар, определила и роман, и всю лирику тех лет: в письмах и стихах она — Диотима. Роман писался в самые счастливые и самые мучительные месяцы этой любви; в 1798 году из-за скандала Гёльдерлин был вынужден покинуть дом Гонтаров. Сюзетта умерла в июне 1802 года, и в это же время начинается стремительное разрушение поэта.</p>
<h2>Что он написал</h2>
<ul>
<li>роман <b>«Гиперион, или Отшельник в Греции»</b> (1797–1799);</li>
<li>неоконченная трагедия <b>«Смерть Эмпедокла»</b>;</li>
<li>оды и элегии — «Хлеб и вино», «Жалоба Менона по Диотиме», «Странник»;</li>
<li>гимны позднего периода — «Патмос», «Рейн», «Единственный»;</li>
<li>переводы Софокла («Эдип», «Антигона») и Пиндара, которые современники сочли причудой, а потомки — одним из самых радикальных опытов в истории перевода.</li>
</ul>
<h2>Последние десятилетия</h2>
<p>В 1806 году душевно больного Гёльдерлина поместили в тюбингенскую клинику. В 1807 году плотник Эрнст Циммер взял его к себе, в башню над Неккаром, где поэт прожил тридцать шесть лет — до своей смерти 7 июня 1843 года. Он играл на клавире, писал странные короткие стихи, подписывался вымышленными именами — «Скарданелли», «Буонаротти».</p>
<p>При жизни Гёльдерлина почти не читали. Заново его открыли в XX веке: Рильке, Георге, Хайдеггер, Бенъямин, Целан. Сегодня он считается одним из величайших немецких поэтов.</p>
<blockquote>«Но что остаётся — основывают поэты».<cite>— «Память»</cite></blockquote>`;

const aboutNovel = `
<p>«Гиперион, или Отшельник в Греции» — роман в письмах, написанный Гёльдерлином в 1792–1799 годах и вышедший в Тюбингене у издателя Котты: первый том — в 1797 году, второй — в 1799-м. Это единственный завершённый роман поэта, и по плотности образов он ближе к поэме в прозе, чем к привычному повествованию.</p>
<h2>О чём книга</h2>
<p>Молодой грек Гиперион живёт отшельником на родной земле — той самой, что давно перестала быть Элладой. В письмах к другу-немцу Беллармину он вспоминает путь, который привёл его сюда: детство и учителя Адамаса, который открыл ему древний мир; пылкую дружбу с Алабандой, мечтающим перестроить мир силой; любовь к Диотиме, «греческой» душе, в которой для него соединились природа и ум; наконец, участие в греческом восстании против турок в 1770 году, поддержанном русским флотом, — и крушение надежд.</p>
<p>Имя героя — не случайно: Гиперион, «шествующий поверху», — титан, отец Гелиоса, бога солнца. У Гёльдерлина это человек, который ищет единства с природой и с самим собой, теряет его и обретает на другой ступени.</p>
<h2>Идеи романа</h2>
<ul>
<li><b>Единство и разлад.</b> Гиперион сначала чувствует себя частью всего живого, потом — одиноким, потом — снова причастным к целому, но уже осознанно. Сам Гёльдерлин называл такой путь «эксцентрической траекторией».</li>
<li><b>Красота как примирение.</b> Красота у Гёльдерлина — не украшение, а «единое в самом себе различающееся», то есть способ, которым противоречия не уничтожаются, а согласуются.</li>
<li><b>Греция как мерило.</b> Античный мир — не музей, а упрёк современности: чего лишились люди, когда разделили жизнь на ремёсла, долг и расчёт.</li>
<li><b>Государство и поэзия.</b> Одна из самых цитируемых мыслей романа: государство хочет сделать из земли рай — и всякий раз делает из неё ад.</li>
</ul>
<h2>Главные лица</h2>
<dl>
<dt>Гиперион</dt><dd>рассказчик, грек, «отшельник» — уже в первом письме он смотрит на родину с Коринфского перешейка.</dd>
<dt>Беллармин</dt><dd>немецкий друг, которому адресованы письма; через него Гёльдерлин говорит с немецким читателем.</dd>
<dt>Алабанда</dt><dd>друг юности, человек действия, участник тайного союза.</dd>
<dt>Диотима</dt><dd>возлюбленная Гипериона; её имя — имя мудрой жрицы из платоновского «Пира».</dd>
<dt>Адамас</dt><dd>наставник, учитель героя, связавший его с античностью.</dd>
</dl>
<h2>Как устроен текст</h2>
<p>Книга делится на два тома, а тома — на две книги каждый. Почти каждая глава — письмо, чаще всего от Гипериона к Беллармину; во втором томе встречаются письма Гипериона к Диотиме и Диотимы к нему.</p>
<p>Гёльдерлин просил читателей не искать в романе «поучения» и не принимать его за забаву. Об этом — в предисловии, с которого стоит начать.</p>
<p><a class="btn" href="predislovie.html">Читать предисловие</a></p>`;

const aboutEdition = `
<h2>Откуда текст</h2>
<p>Оригинал — немецкий текст первого издания (Тюбинген, Котта, 1797 и 1799), в том виде, в каком он публикуется в электронной библиотеке Projekt Gutenberg-DE. Сочинение Гёльдерлина давно находится в общественном достоянии.</p>
<h2>Откуда перевод</h2>
<p>Существующие русские переводы романа (Е. Садовского, 1939/1969, Н. Самойловой, 2014) защищены авторским правом, поэтому здесь они не публикуются. Русский текст на сайте — <b>новый перевод, выполненный специально для этого издания</b> непосредственно с немецкого оригинала. Он стремится к простоте и точности и сохраняет ритм Гёльдерлина — длинные дыхательные периоды, прерываемые короткими восклицаниями.</p>
<p>Сейчас переведено <b>${translated} из ${total}</b> глав: предисловие и весь первый том (обе книги). Письма второго тома пока читаются в оригинале — они помечены в оглавлении значком «нем.». По мере появления перевода страницы обновляются.</p>
<h2>Как пользоваться</h2>
<ul>
<li>Кнопка <b>Аа</b> в верхней панели — тема (светлая, сепия, тёмная), размер и шрифт, интервал, ширина строки.</li>
<li>Клавиши <kbd>←</kbd> и <kbd>→</kbd> — предыдущее и следующее письмо; <kbd>T</kbd> — оглавление.</li>
<li>Сайт запоминает, где вы остановились, и предложит вернуться к этому месту. Прогресс хранится только в вашем браузере.</li>
<li>На страницах с переводом есть переключатель <b>Перевод / Оригинал</b>.</li>
</ul>`;

// ---------- главная ----------
function homePage(css) {
  const firstRu = chapters.find((c) => c.lang === 'ru' && !c.isPre) || chapters[1];
  const bookCards = books
    .filter((b) => b.id !== 'pre')
    .map((b) => {
      const list = chapters.filter((c) => c.book === b);
      const done = list.filter((c) => c.lang === 'ru').length;
      return `<a class="card" href="${list[0].file}"><small>${b.vol}</small><h3>${b.book}</h3><p>${list.length} писем${done ? ` · на русском: ${done}` : ' · пока в оригинале'}</p><span class="bar-mini"><i style="width:${Math.round((done / list.length) * 100)}%"></i></span></a>`;
    })
    .join('');
  return `${head('Гиперион, или Отшельник в Греции — Фридрих Гёльдерлин', 'Роман Фридриха Гёльдерлина «Гиперион, или Отшельник в Греции». Удобное чтение онлайн: перевод, оригинал, оглавление, тёмная тема.')
    .replace('<link rel="stylesheet" href="assets/style.css">', `<style>${css}</style>`)}
<body data-slug="home" data-page="home">
${topbar('', true)}
<main>
  <section class="hero">
    <div class="hero-in">
      <p class="eyebrow">Фридрих Гёльдерлин · 1797–1799</p>
      <h1>Гиперион</h1>
      <p class="hero-sub">или Отшельник в Греции</p>
      ${meander}
      <p class="hero-quote">Не знать меры в великом, но вмещаться в малом — божественно.</p>
      <div class="cta">
        <a class="btn big" id="btn-continue" href="${firstRu.file}" data-default="${firstRu.file}">Начать чтение</a>
        <a class="btn ghost big" href="predislovie.html">Предисловие</a>
      </div>
      <p class="hero-note" id="resume-note" hidden></p>
    </div>
  </section>

  <section class="wrap intro">
    <p class="lead">Роман в письмах о молодом греке, который после крушения надежд на освобождение родины пишет другу-немцу о дружбе, любви, природе и о том, что значит жить в мире, где всё разорвано на части. «Поэма в прозе» — так называли «Гипериона» и современники, и потомки.</p>
  </section>

  <section class="wrap">
    <h2 class="sec">Структура романа</h2>
    <div class="cards">${bookCards}</div>
    <p class="center"><a class="btn ghost" href="contents.html">Полное оглавление</a></p>
  </section>

  <section class="wrap two">
    <a class="tile" href="about-novel.html"><small>Читателю</small><h3>О романе</h3><p>Сюжет, герои, главные идеи.</p></a>
    <a class="tile" href="about-author.html"><small>Об авторе</small><h3>Фридрих Гёльдерлин</h3><p>Жизнь, Диотима, тюбингенская башня.</p></a>
    <a class="tile" href="about-edition.html"><small>Издание</small><h3>Текст и перевод</h3><p>Откуда текст, как читать на сайте.</p></a>
  </section>
</main>
${footer}
<script src="assets/toc.js"></script>
<script src="assets/reader.js"></script>
</body></html>
`;
}

// ---------- запись ----------
const css = fs.readFileSync(path.join(pub, 'assets/style.css'), 'utf8');
chapters.forEach((c, i) => fs.writeFileSync(path.join(pub, c.file), chapterPage(c, i)));
fs.writeFileSync(path.join(pub, 'contents.html'), contentsPage());
fs.writeFileSync(path.join(pub, 'about-author.html'), plainPage('about-author', 'Фридрих Гёльдерлин', 'Об авторе', 'Фридрих Гёльдерлин', aboutAuthor, 'Биография Фридриха Гёльдерлина'));
fs.writeFileSync(path.join(pub, 'about-novel.html'), plainPage('about-novel', 'О романе', 'Читателю', 'О «Гиперионе»', aboutNovel, 'О романе «Гиперион, или Отшельник в Греции»: сюжет, герои, идеи'));
fs.writeFileSync(path.join(pub, 'about-edition.html'), plainPage('about-edition', 'Об этом издании', 'Издание', 'Текст и перевод', aboutEdition, 'Об источнике текста и переводе'));
fs.writeFileSync(path.join(root, 'index.html'), homePage(css));

const toc = chapters.map((c) => ({
  s: c.slug, f: c.file, n: c.numLabel, t: c.title, l: c.lang, m: c.mins,
  v: c.book.vol, b: c.book.book, bid: c.book.id, pre: c.isPre ? 1 : 0,
}));
fs.writeFileSync(path.join(pub, 'assets/toc.js'), `window.HYPERION_TOC=${JSON.stringify(toc)};`);
console.log(`pages: ${chapters.length + 5}, translated: ${translated}/${total}`);
