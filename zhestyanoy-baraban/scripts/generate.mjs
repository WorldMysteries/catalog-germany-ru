/*
  Генератор страниц издания «Жестяной барабан».
  Запуск: node scripts/generate.mjs
  Результат: public/glava-NN.html, справочные страницы, public/js/chapters.js и index.html.
*/
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { book1 } from './content/book1.mjs';
import { book2 } from './content/book2.mjs';
import { book3 } from './content/book3.mjs';
import { pages } from './content/pages.mjs';

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(__dirname, '..');
const PUB = resolve(ROOT, 'public');
mkdirSync(resolve(PUB, 'js'), { recursive: true });

export const BOOKS = [
  { id: 1, title: 'Книга первая', years: '1899–1938', img: 'img/book1.jpg',
    blurb: 'Кашубское поле, Данциг между двумя войнами, рождение Оскара, барабан, отказ расти, голос, режущий стекло. Детство в Лангфуре — и смерть матери.' },
  { id: 2, title: 'Книга вторая', years: '1939–1945', img: 'img/book2.jpg',
    blurb: 'Польская почта, война, Мария и шипучий порошок, фронтовой театр Бебры, Чистильщики, погреб на Лабесвеге и партийный значок. Оскар начинает расти.' },
  { id: 3, title: 'Книга третья', years: '1946–1954', img: 'img/book3.jpg',
    blurb: 'Дюссельдорф: надгробия, Академия художеств, Луковый погребок, безымянный палец, последний трамвай — и лечебница, из которой Оскар ведёт рассказ.' },
];

const chapters = [...book1, ...book2, ...book3].map((c, i) => ({
  ...c,
  n: i + 1,
  slug: 'glava-' + String(i + 1).padStart(2, '0'),
}));
if (chapters.length !== 46) throw new Error('Ожидалось 46 глав, получено ' + chapters.length);

const NAV = [
  ['index.html#oglavlenie', 'Оглавление'],
  ['o-romane.html', 'О романе'],
  ['ob-avtore.html', 'Об авторе'],
  ['personazhi.html', 'Персонажи'],
  ['temy.html', 'Темы и символы'],
  ['kontekst.html', 'Данциг и эпоха'],
  ['slovar.html', 'Словарь'],
];

const FAVICON = "data:image/svg+xml," + encodeURIComponent(
  "<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'><circle cx='32' cy='32' r='30' fill='#9f2f28'/><circle cx='32' cy='32' r='21' fill='#f4eee3'/><circle cx='32' cy='32' r='9' fill='#9f2f28'/></svg>"
);

const EARLY = "<script>(function(){try{var d=document.documentElement,g=function(k){var v=localStorage.getItem(k);return v===null?null:JSON.parse(v)};var t=g('tb.theme');if(t)d.setAttribute('data-theme',t);var f=g('tb.font');if(f)d.setAttribute('data-font',f);var w=g('tb.width');if(w)d.setAttribute('data-width',w);var s=g('tb.size');if(s)d.style.setProperty('--fs',s+'px')}catch(e){}})();</script>";

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const strip = (s) => String(s).replace(/<[^>]+>/g, '');
const words = (s) => strip(s).split(/\s+/).filter(Boolean).length;
const minutes = (n) => Math.max(1, Math.round(n / 150));

function shell({ title, description, page, slug = '', content, ogType = 'article' }) {
  const nav = NAV.map(([href, label]) => `<a href="${href}">${label}</a>`).join('');
  return `<!DOCTYPE html>
<html lang="ru" data-theme="paper" data-font="serif" data-width="normal">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
<meta name="theme-color" content="#f4eee3">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(description)}">
<meta property="og:type" content="${ogType}">
<link rel="icon" href="${FAVICON}">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Literata:ital,opsz,wght@0,7..72,400;0,7..72,600;0,7..72,700;1,7..72,400&family=Playfair+Display:ital,wght@0,600;0,700;1,600&display=swap">
<link rel="stylesheet" href="css/style.css">
${EARLY}
</head>
<body data-page="${page}" data-slug="${slug}">
<a class="skip-link" href="#main">К содержимому</a>
<div class="progress" aria-hidden="true"><span id="progressBar"></span></div>
<header class="site-header">
  <div class="wrap">
    <a class="brand" href="index.html"><span class="brand-author">Гюнтер Грасс</span><span class="brand-title">Жестяной барабан</span></a>
    <nav class="site-nav" aria-label="Разделы издания">${nav}</nav>
    <div class="tools">
      <button type="button" class="tool-btn" id="tocBtn" aria-controls="drawer"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 6h16M4 12h16M4 18h10"/></svg><span class="lbl">Оглавление</span></button>
      <button type="button" class="tool-btn" id="settingsBtn" aria-controls="settings" aria-label="Настройки чтения"><span style="font-family:var(--font-serif);font-weight:700">Aa</span></button>
    </div>
  </div>
</header>
${content}
<footer class="site-footer">
  <div class="wrap">
    <div>«Жестяной барабан» (Die Blechtrommel) — Гюнтер Грасс, 1959. Издание-путеводитель: пересказ по главам, комментарии, справочные разделы.<br>Названия глав — по русскому переводу Софьи Фридлянд. Настройки, закладки и место остановки хранятся в вашем браузере.</div>
    <nav aria-label="Разделы"><a href="index.html">Главная</a><a href="glava-01.html">Начать чтение</a><a href="personazhi.html">Персонажи</a><a href="slovar.html">Словарь</a><a href="kontekst.html">Хронология</a></nav>
  </div>
</footer>
<script src="js/chapters.js"></script>
<script src="js/app.js"></script>
</body>
</html>
`;
}

/* ---------- страницы глав ---------- */
function castItem(s) {
  const m = s.match(/^(.+?)\s+—\s+(.+)$/s);
  return m ? `<li><b>${m[1]}</b> — ${m[2]}</li>` : `<li>${s}</li>`;
}

function chapterPage(c, i) {
  const book = BOOKS.find((b) => b.id === c.book);
  const prev = chapters[i - 1];
  const next = chapters[i + 1];
  const wc = words(c.text.join(' ')) + words(c.scene) + words(c.note.join(' ')) + words(c.cast.join(' '));
  const prevLink = prev
    ? `<a class="prev" href="${prev.slug}.html" rel="prev"><small>← Глава ${prev.n}</small><strong>${prev.title}</strong></a>`
    : `<a class="prev" href="index.html#oglavlenie"><small>← К оглавлению</small><strong>Главная страница</strong></a>`;
  const nextLink = next
    ? `<a class="next" href="${next.slug}.html" rel="next"><small>Глава ${next.n} →</small><strong>${next.title}</strong></a>`
    : `<a class="next" href="o-romane.html"><small>Послесловие →</small><strong>О романе: история, приём, наследие</strong></a>`;

  const content = `
<main class="reader" id="main">
  <ol class="crumbs" aria-label="Вы здесь">
    <li><a href="index.html">Главная</a></li><li aria-hidden="true">›</li>
    <li><a href="index.html#kniga-${c.book}">${book.title}</a></li><li aria-hidden="true">›</li>
    <li aria-current="page">Глава ${c.n}</li>
  </ol>
  <header class="chapter-head">
    <p class="kicker">${book.title} · Глава ${c.n} из ${chapters.length}</p>
    <h1>${c.title}</h1>
    <p class="de-title">${c.de}</p>
    <p class="lead">${c.lead}</p>
    <div class="meta"><span>≈ ${minutes(wc)} мин чтения</span><span>${c.when}</span></div>
    <div class="chapter-tools">
      <button type="button" class="chip" id="bookmarkBtn" aria-pressed="false">☆ <span>Закладка</span></button>
      <a class="chip" href="personazhi.html">Кто есть кто</a>
      <a class="chip" href="slovar.html">Словарь имён и мест</a>
    </div>
  </header>
  <section class="prose" aria-label="Пересказ главы">
${c.text.map((p) => `    <p>${p}</p>`).join('\n')}
  </section>
  <aside class="aside scene"><h2>Ключевая сцена</h2><p>${c.scene}</p></aside>
  <aside class="aside cast"><h2>Действующие лица</h2><ul>
${c.cast.map((s) => '    ' + castItem(s)).join('\n')}
  </ul></aside>
  <aside class="aside note"><h2>Комментарий</h2>
${c.note.map((p) => `    <p>${p}</p>`).join('\n')}
  </aside>
  <nav class="pager" aria-label="Соседние главы">${prevLink}${nextLink}</nav>
</main>`;

  return shell({
    title: `${c.n}. ${c.title} — ${book.title} — Жестяной барабан`,
    description: strip(c.lead),
    page: 'chapter',
    slug: c.slug,
    content,
  });
}

/* ---------- главная ---------- */
function homePage() {
  const bookBlocks = BOOKS.map((b) => {
    const list = chapters.filter((c) => c.book === b.id).map((c) =>
      `<li><a href="${c.slug}.html" data-slug="${c.slug}"><span class="num">${c.n}</span><span><span class="ttl">${c.title}</span><span class="lead-sm">${c.short}</span></span></a></li>`
    ).join('\n        ');
    return `
    <section class="book" id="kniga-${b.id}">
      <div class="book-side">
        <img src="${b.img}" alt="" width="640" height="480" loading="lazy">
        <div><p class="years">${b.years}</p><h3>${b.title}</h3><p>${b.blurb}</p></div>
      </div>
      <ol class="chapter-list">
        ${list}
      </ol>
    </section>`;
  }).join('\n');

  const content = `
<main id="main">
  <section class="hero">
    <div class="hero-text">
      <p class="kicker">Гюнтер Грасс · роман · 1959</p>
      <h1>Жестяной барабан</h1>
      <p class="sub">Издание-путеводитель по главному роману немецкой послевоенной литературы: сорок шесть глав в подробном пересказе — от кашубского картофельного поля 1899 года до эскалатора парижского метро и тридцатилетия в лечебнице. К каждой главе — ключевая сцена, действующие лица и комментарий.</p>
      <div class="hero-actions">
        <a class="btn btn-primary" id="startBtn" href="glava-01.html">Начать чтение</a>
        <a class="btn btn-ghost" href="#oglavlenie">Оглавление</a>
        <a class="btn btn-ghost" href="o-romane.html">О романе</a>
      </div>
      <div class="continue-card" id="continueBox" hidden></div>
      <div class="facts">
        <div class="fact"><b>46</b><span>глав в трёх книгах</span></div>
        <div class="fact"><b>1899–1954</b><span>время действия</span></div>
        <div class="fact"><b>94 см</b><span>рост Оскара до 1945 года</span></div>
        <div class="fact"><b>1999</b><span>Нобелевская премия автору</span></div>
      </div>
      <p class="kicker" id="readProgress" hidden style="margin-top:1.2rem"></p>
    </div>
    <figure class="hero-cover">
      <img src="img/cover.jpg" alt="Бело-красный лакированный жестяной барабан с палочками" width="800" height="1000">
      <figcaption>Барабан Оскара — красно-белый, в цветах Польши, «раз в две недели — новый»</figcaption>
    </figure>
  </section>

  <div class="quote-band">
    <blockquote>Признаюсь: я пациент специального лечебного заведения…<cite>Первая фраза романа. Оскар Мацерат начинает рассказ осенью 1952 года, лёжа на белой металлической кровати под надзором санитара Бруно.</cite></blockquote>
  </div>

  <section class="section" id="oglavlenie">
    <div class="section-head">
      <h2>Оглавление</h2>
      <p>Три книги, сорок шесть глав. Прочитанные главы отмечаются галочкой; место остановки запоминается.</p>
    </div>
${bookBlocks}
  </section>

  <section class="section" id="spravka">
    <div class="section-head">
      <h2>Вокруг романа</h2>
      <p>Справочные разделы издания</p>
    </div>
    <div class="cards">
      <a class="card" href="o-romane.html"><div class="ico">📖</div><h3>О романе</h3><p>Как книга писалась в Париже, скандал с Бременской премией, «Данцигская трилогия», фильм Шлёндорфа и Нобелевская премия.</p></a>
      <a class="card" href="ob-avtore.html"><div class="ico">✒️</div><h3>Об авторе</h3><p>Гюнтер Грасс (1927–2015): Данциг, война, каменотёс, скульптор, «Группа 47», политика и поздние признания.</p></a>
      <a class="card" href="personazhi.html"><div class="ico">🎭</div><h3>Персонажи</h3><p>Семья Мацератов и Бронски, соседи с Лабесвега, Бебра и Розвита, Мария, Чистильщики, Клепп и Витлар — кто есть кто.</p></a>
      <a class="card" href="temy.html"><div class="ico">🥁</div><h3>Темы и символы</h3><p>Барабан, голос, четыре юбки, угорь, трибуна, Распутин и Гёте, Иисус и Сатана, вина, Чёрная кухарка.</p></a>
      <a class="card" href="kontekst.html"><div class="ico">🗺️</div><h3>Данциг и эпоха</h3><p>Вольный город, кашубы, 1 сентября 1939-го, падение Данцига, «нулевой год» и экономическое чудо — хронология романа и истории.</p></a>
      <a class="card" href="slovar.html"><div class="ico">🔎</div><h3>Словарь</h3><p>Имена, места и понятия: Лангфур, Заспе, Ярусная башня, скат, СА, Хаймвер, фронтовой театр, программа Т-4, Weck-банка.</p></a>
    </div>
  </section>

  <div class="edition-note">
    <p><strong>О структуре издания.</strong> Роман Гюнтера Грасса охраняется авторским правом, поэтому страницы издания содержат редакционный пересказ по главам, ключевые сцены и комментарии, а не текст оригинала или русского перевода. Деление на главы и их названия соответствуют авторскому и приведены по русскому переводу Софьи Фридлянд (1997). Темы оформления, размер шрифта, закладки и место остановки сохраняются в вашем браузере и работают автономно. Навигация: <a href="glava-01.html">начало чтения</a>, <a href="personazhi.html">персонажи</a>, <a href="slovar.html">словарь</a>, <a href="o-romane.html">о романе</a>.</p>
  </div>
</main>`;

  return shell({
    title: 'Жестяной барабан — Гюнтер Грасс — издание-путеводитель по роману',
    description: 'Роман Гюнтера Грасса «Жестяной барабан» (1959): сорок шесть глав в подробном пересказе, ключевые сцены, действующие лица, комментарии, персонажи, темы, хронология и словарь. Удобное чтение с темами оформления и закладками.',
    page: 'home',
    content,
    ogType: 'website',
  });
}

/* ---------- справочные страницы ---------- */
function staticPage(p) {
  const content = `
<main class="article" id="main">
  <p class="kicker">${p.kicker}</p>
  <h1>${p.title}</h1>
  ${p.lead ? `<p class="lead">${p.lead}</p>` : ''}
  ${p.html}
</main>`;
  return shell({ title: `${p.title} — Жестяной барабан — Гюнтер Грасс`, description: p.description, page: 'static', slug: p.slug, content });
}

/* ---------- запись ---------- */
let count = 0;
chapters.forEach((c, i) => {
  writeFileSync(resolve(PUB, `${c.slug}.html`), chapterPage(c, i), 'utf8');
  count++;
});
pages.forEach((p) => {
  writeFileSync(resolve(PUB, `${p.slug}.html`), staticPage(p), 'utf8');
  count++;
});
writeFileSync(resolve(ROOT, 'index.html'), homePage(), 'utf8');
count++;

const data = `/* Список глав издания «Жестяной барабан» — используется скриптом читалки. */
window.TB_BOOKS = ${JSON.stringify(BOOKS.map(({ id, title, years }) => ({ id, title, years })), null, 0)};
window.TB_CHAPTERS = ${JSON.stringify(chapters.map(({ n, book, slug, title }) => ({ n, book, slug, title })), null, 0)};
`;
writeFileSync(resolve(PUB, 'js', 'chapters.js'), data, 'utf8');
count++;

console.log(`Готово: записано ${count} файлов (${chapters.length} глав, ${pages.length} справочных страниц, главная, chapters.js).`);
